import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ActivityLog } from '../src/models/ActivityLog.js';
import { Issue } from '../src/models/Issue.js';
import { Project } from '../src/models/Project.js';
import { User } from '../src/models/User.js';
import { startTestDatabase, stopTestDatabase } from './helpers/testDatabase.js';
import { createTestUser } from './helpers/testUsers.js';

let people;
let path;
let issue;

const setRole = (by, target, role) =>
  people[by].patch(`${path}/members/${people[target].id}`, { role });
const roleOf = async (name) =>
  (await people.owner.get(path)).body.data.project.members.find(({ id }) => id === people[name].id)
    ?.role;

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);

beforeEach(async () => {
  await Promise.all([User, Project, Issue, ActivityLog].map((model) => model.deleteMany({})));
  people = {};
  for (const name of ['owner', 'admin', 'admin2', 'member', 'viewer', 'outsider']) {
    people[name] = await createTestUser(name);
  }
  const created = await people.owner.post('/projects', { name: 'E-Commerce Platform' });
  path = `/projects/${created.body.data.project.id}`;
  for (const [name, role] of [
    ['admin', 'admin'],
    ['admin2', 'admin'],
    ['member', undefined],
    ['viewer', 'viewer'],
  ]) {
    const res = await people.owner.post(`${path}/members`, { email: people[name].email, role });
    expect(res.status).toBe(201);
  }
  const reported = await people.owner.post(`${path}/issues`, {
    title: 'Login fails',
    assignee: people.member.id,
  });
  issue = reported.body.data.issue;
});

afterEach(() => vi.restoreAllMocks());

describe('what each role can do', () => {
  it('shows everyone their role', async () => {
    for (const name of ['owner', 'admin', 'member', 'viewer']) {
      expect((await people[name].get(path)).body.data.project.role).toBe(name);
    }
  });

  it('lets viewers read everything and change nothing', async () => {
    const { viewer, member } = people;
    for (const url of [path, `${path}/issues`, `${path}/activity`, `/issues/${issue.id}`, `/issues/${issue.id}/comments`]) {
      expect((await viewer.get(url)).status, url).toBe(200);
    }
    const attempts = [
      viewer.post(`${path}/issues`, { title: 'New issue' }),
      viewer.patch(`/issues/${issue.id}`, { version: 0, title: 'Changed' }),
      viewer.post(`/issues/${issue.id}/transitions`, { version: 0, status: 'TRIAGED' }),
      viewer.post(`/issues/${issue.id}/comments`, { content: 'Hello' }),
      viewer.post(`/issues/${issue.id}/archive`, { version: 0 }),
      viewer.patch(path, { name: 'Changed' }),
      viewer.post(`${path}/archive`),
      viewer.post(`${path}/members`, { email: people.outsider.email }),
      viewer.delete(`${path}/members/${member.id}`),
      viewer.patch(`${path}/members/${viewer.id}`, { role: 'admin' }),
      viewer.get(`${path}/github/issues?repo=a/b`),
    ];
    for (const res of await Promise.all(attempts)) expect(res.status).toBe(403);
  });

  it('lets admins run the project but not archive it', async () => {
    const { admin, outsider } = people;
    expect((await admin.patch(path, { name: 'Renamed' })).status).toBe(200);
    expect((await admin.post(`${path}/members`, { email: outsider.email })).status).toBe(201);
    expect((await admin.delete(`${path}/members/${outsider.id}`)).status).toBe(200);

    let version = 0;
    for (const status of ['TRIAGED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']) {
      const res = await admin.post(`/issues/${issue.id}/transitions`, { version, status });
      expect(res.status).toBe(200);
      version = res.body.data.issue.version;
    }
    expect((await admin.post(`/issues/${issue.id}/archive`, { version })).status).toBe(200);
    expect((await admin.post(`${path}/archive`)).status).toBe(403);
  });
});

describe('changing roles', () => {
  it('lets admins switch people between member and viewer', async () => {
    expect((await setRole('admin', 'member', 'viewer')).status).toBe(200);
    expect(await roleOf('member')).toBe('viewer');
    expect((await setRole('admin', 'viewer', 'member')).status).toBe(200);
    expect(await roleOf('viewer')).toBe('member');
  });

  it('lets only the owner create, change or remove admins', async () => {
    const { admin, admin2, outsider } = people;
    const attempts = [
      await setRole('admin', 'member', 'admin'),
      await setRole('admin', 'admin2', 'member'),
      await setRole('admin', 'admin', 'member'),
      await admin.delete(`${path}/members/${admin2.id}`),
      await admin.post(`${path}/members`, { email: outsider.email, role: 'admin' }),
    ];
    expect(attempts.map((res) => res.status)).toEqual([403, 403, 403, 403, 403]);

    expect((await setRole('owner', 'member', 'admin')).status).toBe(200);
    expect((await setRole('owner', 'admin', 'member')).status).toBe(200);
    expect([await roleOf('member'), await roleOf('admin')]).toEqual(['admin', 'member']);
  });

  it('keeps members, outsiders and unknown roles out', async () => {
    expect((await setRole('member', 'viewer', 'member')).status).toBe(403);
    expect((await setRole('outsider', 'viewer', 'member')).status).toBe(404);
    expect((await setRole('owner', 'outsider', 'member')).status).toBe(404);
    expect((await setRole('owner', 'owner', 'member')).status).toBe(409);
    expect((await setRole('admin', 'owner', 'viewer')).status).toBe(409);
    expect((await setRole('owner', 'member', 'owner')).status).toBe(400);
  });

  it('takes away admin rights at once', async () => {
    await setRole('owner', 'admin', 'member');
    expect((await people.admin.patch(path, { name: 'Too late' })).status).toBe(403);
  });

  it('forgets the old role when someone is removed and added again', async () => {
    await people.owner.delete(`${path}/members/${people.admin.id}`);
    await people.owner.post(`${path}/members`, { email: people.admin.email });
    expect(await roleOf('admin')).toBe('member');
  });

  it('treats projects saved before roles existed as having normal members', async () => {
    await Project.collection.updateMany({}, { $unset: { admins: '', viewers: '' } });
    expect(await roleOf('admin')).toBe('member');
    expect((await setRole('owner', 'admin', 'admin')).status).toBe(200);
    expect(await roleOf('admin')).toBe('admin');
  });
});

describe('viewers and assignments', () => {
  it('unassigns open issues when someone becomes a viewer', async () => {
    await setRole('owner', 'member', 'viewer');
    expect((await people.owner.get(`/issues/${issue.id}`)).body.data.issue.assignee).toBeNull();
  });

  it('refuses to assign an issue to a viewer', async () => {
    const res = await people.owner.patch(`/issues/${issue.id}`, {
      version: 0,
      assignee: people.viewer.id,
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('ASSIGNEE_NOT_MEMBER');
  });

  it('never leaves an issue with someone who became a viewer at the same moment', async () => {
    await people.owner.patch(`/issues/${issue.id}`, { version: 0, assignee: null });
    await Promise.all([
      setRole('owner', 'member', 'viewer'),
      people.admin.patch(`/issues/${issue.id}`, { version: 1, assignee: people.member.id }),
    ]);
    const { assignee } = (await people.owner.get(`/issues/${issue.id}`)).body.data.issue;
    expect((await roleOf('member')) === 'viewer' && assignee !== null).toBe(false);
  });
});

describe('project activity', () => {
  const activity = async (query = '') =>
    (await people.owner.get(`${path}/activity${query}`)).body.data.activity;

  it('records project and member changes with names', async () => {
    await people.owner.patch(path, { name: 'Renamed' });
    await setRole('owner', 'member', 'viewer');
    await people.owner.delete(`${path}/members/${people.viewer.id}`);
    const logs = await activity('?about=project');
    expect(logs.slice(0, 3)).toMatchObject([
      { action: 'MEMBER_REMOVED', changes: { member: { name: 'viewer' } }, issue: null },
      {
        action: 'MEMBER_ROLE_CHANGED',
        actor: { name: 'owner' },
        changes: { member: { name: 'member' }, from: 'member', to: 'viewer' },
      },
      { action: 'PROJECT_UPDATED', changes: { fields: ['name'] } },
    ]);
    expect(logs.at(-1).action).toBe('PROJECT_CREATED');
  });

  it('filters by subject and person, and stays private', async () => {
    const issueLogs = await activity('?about=issues');
    expect(issueLogs).toHaveLength(1);
    expect(issueLogs[0].issue).toEqual({ id: issue.id, title: 'Login fails' });
    expect(await activity(`?actor=${people.admin.id}`)).toEqual([]);
    expect((await people.outsider.get(`${path}/activity`)).status).toBe(404);
    expect((await people.owner.get(`${path}/activity?about=secrets`)).status).toBe(400);
  });

  it('does not change a role when its record cannot be saved', async () => {
    vi.spyOn(ActivityLog, 'create').mockRejectedValueOnce(new Error('disk full'));
    expect((await setRole('owner', 'member', 'viewer')).status).toBe(500);
    expect(await roleOf('member')).toBe('member');
    expect((await people.owner.get(`/issues/${issue.id}`)).body.data.issue.assignee.id).toBe(
      people.member.id,
    );
  });
});
