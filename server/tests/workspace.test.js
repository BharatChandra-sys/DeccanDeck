import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { ActivityLog } from '../src/models/ActivityLog.js';
import { Comment } from '../src/models/Comment.js';
import { Issue } from '../src/models/Issue.js';
import { Notification } from '../src/models/Notification.js';
import { Project } from '../src/models/Project.js';
import { User } from '../src/models/User.js';
import { startTestDatabase, stopTestDatabase } from './helpers/testDatabase.js';
import { createTestUser } from './helpers/testUsers.js';

let owner;
let member;
let viewer;
let outsider;
let path;

const report = async (person, input, projectPath = path) =>
  (await person.post(`${projectPath}/issues`, { title: 'Login fails', ...input })).body.data.issue;
const move = async (person, issue, status, reason) =>
  (await person.post(`/issues/${issue.id}/transitions`, { status, version: issue.version, reason }))
    .body.data.issue;
const inbox = async (person, query = '') =>
  (await person.get(`/me/notifications${query}`)).body.data;
const typesFor = async (person) => (await inbox(person)).notifications.map(({ type }) => type);
const addLabel = async (name, color = 'blue') =>
  (await owner.post(`${path}/labels`, { name, color })).body.data.project.labels.find(
    (label) => label.name === name,
  );

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);
afterEach(() => vi.restoreAllMocks());

beforeEach(async () => {
  await Promise.all(
    [User, Project, Issue, Comment, ActivityLog, Notification].map((model) => model.deleteMany({})),
  );
  [owner, member, viewer, outsider] = await Promise.all(
    ['Owner', 'Member', 'Viewer', 'Outsider'].map(createTestUser),
  );
  const created = await owner.post('/projects', { name: 'Web shop' });
  path = `/projects/${created.body.data.project.id}`;
  await owner.post(`${path}/members`, { email: member.email });
  await owner.post(`${path}/members`, { email: viewer.email, role: 'viewer' });
  await Notification.deleteMany({});
});

describe('notifications', () => {
  it('tells the right people, and never the person who did it', async () => {
    const issue = await report(owner, { assignee: member.id });
    expect(await typesFor(member)).toEqual(['ASSIGNED']);
    expect(await typesFor(owner)).toEqual([]);

    await move(member, await move(member, issue, 'TRIAGED'), 'IN_PROGRESS');
    await member.post(`/issues/${issue.id}/comments`, { content: 'On it' });
    expect(await typesFor(owner)).toEqual(['COMMENTED', 'STATUS_CHANGED', 'STATUS_CHANGED']);
    expect(await typesFor(member)).toEqual(['ASSIGNED']);
    expect(await typesFor(viewer)).toEqual([]);
  });

  it('tells someone about being added and about a new role', async () => {
    await owner.post(`${path}/members`, { email: outsider.email });
    await owner.patch(`${path}/members/${outsider.id}`, { role: 'admin' });
    const { notifications } = await inbox(outsider);
    expect(notifications.map(({ type, details }) => [type, details.role])).toEqual([
      ['ROLE_CHANGED', 'admin'],
      ['ADDED_TO_PROJECT', 'member'],
    ]);
  });

  it('marks one or all as read, only for yourself', async () => {
    await report(owner, { assignee: member.id });
    await report(owner, { assignee: member.id });
    const [{ id }] = (await inbox(member)).notifications;
    await outsider.post('/me/notifications/read', { id });
    expect((await inbox(member)).unreadCount).toBe(2);
    await member.post('/me/notifications/read', { id });
    expect((await inbox(member, '?unread=true')).notifications).toHaveLength(1);
    await member.post('/me/notifications/read');
    expect((await inbox(member)).unreadCount).toBe(0);
  });

  it('are hidden once someone is out of the project', async () => {
    await report(owner, { assignee: member.id });
    await owner.delete(`${path}/members/${member.id}`);
    expect((await inbox(member)).notifications).toEqual([]);
  });

  it('are saved together with the comment, or not at all', async () => {
    const issue = await report(member);
    vi.spyOn(Notification, 'insertMany').mockRejectedValueOnce(new Error('disk full'));
    const res = await owner.post(`/issues/${issue.id}/comments`, { content: 'Hello' });
    expect(res.status).toBe(500);
    expect(await Comment.countDocuments()).toBe(0);
  });
});

describe('my work and search', () => {
  it('collects issues from every project, with the project name', async () => {
    const other = await owner.post('/projects', { name: 'Mobile app' });
    const otherPath = `/projects/${other.body.data.project.id}`;
    await owner.post(`${otherPath}/members`, { email: member.email });
    await report(owner, { assignee: member.id, dueDate: '2026-01-05' });
    await report(member, { assignee: member.id, dueDate: '2026-01-12' }, otherPath);
    await report(owner, { assignee: owner.id });

    const { issues } = (await member.get('/me/issues?sort=dueDate')).body.data;
    expect(issues.map(({ projectName }) => projectName)).toEqual(['Web shop', 'Mobile app']);
    expect((await member.get('/me/issues?relation=reporter')).body.data.issues).toHaveLength(1);
    const summary = await member.get('/me/summary?today=2026-01-10');
    expect(summary.body.data.summary).toEqual({ assigned: 2, overdue: 1, dueSoon: 1, reported: 1 });
  });

  it('sorts issues without a due date last', async () => {
    await report(owner, { title: 'No date' });
    await report(owner, { title: 'Later', dueDate: '2026-02-01' });
    await report(owner, { title: 'Sooner', dueDate: '2026-01-01' });
    const { issues } = (await owner.get(`${path}/issues?sort=dueDate`)).body.data;
    expect(issues.map(({ title }) => title)).toEqual(['Sooner', 'Later', 'No date']);
  });

  it('never finds anything from a project you are not in', async () => {
    await report(owner, { title: 'Secret login bug' });
    const found = (await owner.get('/me/search?q=secret')).body.data;
    expect(found.issues).toHaveLength(1);
    expect((await owner.get('/me/search?q=web')).body.data.projects).toHaveLength(1);
    for (const q of ['secret', 'web', '.*']) {
      const { projects, issues } = (await outsider.get(`/me/search?q=${q}`)).body.data;
      expect([...projects, ...issues]).toEqual([]);
    }
  });

  it('needs a login', async () => {
    for (const url of ['issues', 'summary?today=2026-01-10', 'search?q=web', 'notifications']) {
      expect((await request(app).get(`/api/me/${url}`)).status, url).toBe(401);
    }
  });
});

describe('labels', () => {
  it('can be added, put on an issue, filtered and deleted', async () => {
    const [mobile, api] = [await addLabel('mobile'), await addLabel('api', 'red')];
    const issue = await report(member, { labels: [mobile.id] });
    await report(member);
    const filtered = await member.get(`${path}/issues?label=${mobile.id}`);
    expect(filtered.body.data.issues.map(({ id }) => id)).toEqual([issue.id]);

    const changed = await member.patch(`/issues/${issue.id}`, { version: issue.version, labels: [api.id] });
    expect(changed.body.data.issue.labels).toEqual([api.id]);
    const [log] = (await member.get(`/issues/${issue.id}/activity`)).body.data.activity;
    expect(log).toMatchObject({
      action: 'LABELS_CHANGED',
      changes: { added: ['api'], removed: ['mobile'] },
    });

    expect((await owner.delete(`${path}/labels/${api.id}`)).status).toBe(200);
    expect((await member.get(`/issues/${issue.id}`)).body.data.issue.labels).toEqual([]);
  });

  it('are managed by admins, with unique names', async () => {
    const label = await addLabel('mobile');
    await addLabel('api');
    expect((await member.post(`${path}/labels`, { name: 'x', color: 'red' })).status).toBe(403);
    expect((await owner.post(`${path}/labels`, { name: 'Mobile', color: 'red' })).status).toBe(409);
    expect((await owner.post(`${path}/labels`, { name: 'x', color: 'url(x)' })).status).toBe(400);
    expect((await owner.patch(`${path}/labels/${label.id}`, { name: 'API' })).status).toBe(409);
    expect((await owner.patch(`${path}/labels/${label.id}`, { name: 'Mobile' })).status).toBe(200);
  });

  it('from another project are refused', async () => {
    const other = (await owner.post('/projects', { name: 'Other' })).body.data.project;
    const res = await owner.post(`/projects/${other.id}/labels`, { name: 'x', color: 'red' });
    const labels = [res.body.data.project.labels[0].id];
    expect((await owner.post(`${path}/issues`, { title: 'Login fails', labels })).status).toBe(400);
  });
});

describe('comments', () => {
  it('are edited by their author and deleted by the author or an admin', async () => {
    const issue = await report(owner);
    const base = `/issues/${issue.id}/comments`;
    const { comment } = (await member.post(base, { content: 'Frist' })).body.data;
    expect((await owner.patch(`${base}/${comment.id}`, { content: 'Mine now' })).status).toBe(403);
    expect((await outsider.delete(`${base}/${comment.id}`)).status).toBe(404);
    const edited = await member.patch(`${base}/${comment.id}`, { content: 'First' });
    expect(edited.body.data.comment).toMatchObject({ content: 'First' });
    expect(edited.body.data.comment.editedAt).not.toBeNull();

    const mine = (await owner.post(base, { content: 'Owner note' })).body.data.comment;
    expect((await member.delete(`${base}/${mine.id}`)).status).toBe(403);
    expect((await owner.delete(`${base}/${comment.id}`)).status).toBe(200);
    const [log] = (await owner.get(`/issues/${issue.id}/activity`)).body.data.activity;
    expect(log.action).toBe('COMMENT_DELETED');
  });

  it('keep every earlier version, and the history says who edited or deleted them', async () => {
    const issue = await report(owner);
    const base = `/issues/${issue.id}/comments`;
    const { comment } = (await member.post(base, { content: 'One' })).body.data;
    for (const content of ['Two', 'Two', 'Three']) {
      await member.patch(`${base}/${comment.id}`, { content });
    }

    const res = await viewer.get(`${base}/${comment.id}/revisions`);
    expect(res.body.data.revisions.map(({ content }) => content)).toEqual(['Three', 'Two', 'One']);
    expect(res.body.data.revisions.at(-1).writtenAt).toBe(comment.createdAt);
    expect((await outsider.get(`${base}/${comment.id}/revisions`)).status).toBe(404);

    await owner.delete(`${base}/${comment.id}`);
    const { activity } = (await viewer.get(`/issues/${issue.id}/activity`)).body.data;
    expect(activity.map(({ action }) => action).slice(0, 3)).toEqual([
      'COMMENT_DELETED',
      'COMMENT_EDITED',
      'COMMENT_EDITED',
    ]);
    expect(activity[0].changes.author).toMatchObject({ id: member.id });
  });

  it('cannot be reached through a different issue', async () => {
    const [first, second] = [await report(owner), await report(owner)];
    const { comment } = (await owner.post(`/issues/${first.id}/comments`, { content: 'Hi' })).body.data;
    expect((await owner.delete(`/issues/${second.id}/comments/${comment.id}`)).status).toBe(404);
  });
});

describe('restoring and leaving', () => {
  it('lets only the owner restore a project', async () => {
    await owner.post(`${path}/archive`);
    expect((await member.post(`${path}/restore`)).status).toBe(403);
    expect((await owner.post(`${path}/restore`)).status).toBe(200);
    expect((await owner.post(`${path}/restore`)).status).toBe(409);
    expect((await member.post(`${path}/issues`, { title: 'Works again' })).status).toBe(201);
  });

  it('restores an issue, without an assignee who has left', async () => {
    const issue = await report(owner, { assignee: member.id });
    const archived = await owner.post(`/issues/${issue.id}/archive`, { version: issue.version });
    const { version } = archived.body.data.issue;
    expect((await member.post(`/issues/${issue.id}/restore`, { version })).status).toBe(403);
    await owner.delete(`${path}/members/${member.id}`);
    const restored = await owner.post(`/issues/${issue.id}/restore`, { version });
    expect(restored.body.data.issue).toMatchObject({ archivedAt: null, assignee: null });
  });

  it('lets a member leave, but not the owner', async () => {
    const issue = await report(owner, { assignee: member.id });
    expect((await member.post(`${path}/leave`)).status).toBe(200);
    expect((await member.get(path)).status).toBe(404);
    expect((await owner.get(`/issues/${issue.id}`)).body.data.issue.assignee).toBeNull();
    expect((await owner.post(`${path}/leave`)).status).toBe(409);
    expect((await outsider.post(`${path}/leave`)).status).toBe(404);
  });
});

describe('reports', () => {
  it('counts each resolved issue once and skips reopened ones', async () => {
    const finish = async (issue) => {
      let current = issue;
      for (const status of ['TRIAGED', 'IN_PROGRESS', 'RESOLVED']) {
        current = await move(owner, current, status);
      }
      return current;
    };
    await finish(await report(owner));
    await move(owner, await finish(await report(owner)), 'IN_PROGRESS', 'Still broken');
    await report(owner, { assignee: member.id });

    const res = await viewer.get(`/dashboard${path.replace('/projects', '')}/report`);
    const { weeks, medianDaysToResolve, workload, oldestOpen } = res.body.data.report;
    expect(weeks).toHaveLength(8);
    expect(weeks.at(-1)).toMatchObject({ reported: 3, resolved: 1 });
    expect(medianDaysToResolve).toBeLessThan(1);
    expect(workload.reduce((sum, { open }) => sum + open, 0)).toBe(2);
    expect(oldestOpen).toHaveLength(2);
    expect((await outsider.get(`/dashboard${path.replace('/projects', '')}/report`)).status).toBe(404);
  });
});

describe('account', () => {
  const send = (agent, method, url, body) =>
    agent[method](`/api/auth${url}`).set('X-Requested-With', 'DeccanDeck').send(body);

  it('changes the name, but not the email', async () => {
    expect((await member.patch('/auth/me', { name: 'New Name' })).body.data.user.name).toBe('New Name');
    expect((await member.patch('/auth/me', { email: 'x@example.com' })).status).toBe(400);
  });

  it('changes the password and logs out every other device', async () => {
    const login = { email: 'asha@example.com', password: 'first-pass-1' };
    const [here, elsewhere] = [request.agent(app), request.agent(app)];
    await send(here, 'post', '/register', { name: 'Asha', ...login });
    await send(elsewhere, 'post', '/login', login);

    const change = (currentPassword, newPassword) =>
      send(here, 'post', '/password', { currentPassword, newPassword });
    expect((await change('wrong', 'second-pass-2')).body.error.code).toBe('WRONG_PASSWORD');
    expect((await change(login.password, 'short')).status).toBe(400);
    const changed = await change(login.password, 'second-pass-2');
    expect(changed.status).toBe(200);
    expect(JSON.stringify(changed.body)).not.toContain('passwordHash');

    expect((await send(here, 'get', '/me')).status).toBe(200);
    expect((await send(elsewhere, 'get', '/me')).status).toBe(401);
    expect((await send(elsewhere, 'post', '/login', login)).status).toBe(401);
  });
});
