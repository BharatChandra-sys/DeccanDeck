import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { ActivityLog } from '../src/models/ActivityLog.js';
import { Issue } from '../src/models/Issue.js';
import { Project } from '../src/models/Project.js';
import { User } from '../src/models/User.js';
import { startTestDatabase, stopTestDatabase } from './helpers/testDatabase.js';
import { createTestUser } from './helpers/testUsers.js';

const PATHS = {
  REPORTED: [],
  TRIAGED: ['TRIAGED'],
  IN_PROGRESS: ['TRIAGED', 'IN_PROGRESS'],
  RESOLVED: ['TRIAGED', 'IN_PROGRESS', 'RESOLVED'],
  CLOSED: ['TRIAGED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
};

let owner;
let reporter;
let developer;
let outsider;
let projectId;
let issue;

const report = async (user, fields = {}) => {
  const res = await user.post(`/projects/${projectId}/issues`, { title: 'Login fails', ...fields });
  expect(res.status).toBe(201);
  return res.body.data.issue;
};

const edit = (user, target, changes) =>
  user.patch(`/issues/${target.id}`, { version: target.version, ...changes });

const move = (user, target, status, reason) =>
  user.post(`/issues/${target.id}/transitions`, { version: target.version, status, reason });

const moveThrough = async (target, ...statuses) => {
  let current = target;
  for (const status of statuses) {
    const res = await move(owner, current, status);
    expect(res.status).toBe(200);
    current = res.body.data.issue;
  }
  return current;
};

const activityOf = async (target) =>
  (await owner.get(`/issues/${target.id}/activity`)).body.data.activity;

beforeAll(startTestDatabase);

afterAll(stopTestDatabase);

beforeEach(async () => {
  await Promise.all([User, Project, Issue, ActivityLog].map((model) => model.deleteMany({})));
  owner = await createTestUser('Owner');
  reporter = await createTestUser('Reporter');
  developer = await createTestUser('Developer');
  outsider = await createTestUser('Outsider');

  const project = await owner.post('/projects', { name: 'E-Commerce Platform' });
  projectId = project.body.data.project.id;
  for (const { email } of [reporter, developer]) {
    await owner.post(`/projects/${projectId}/members`, { email });
  }
  issue = await report(reporter, { assignee: developer.id });
});

afterEach(() => vi.restoreAllMocks());

describe('reporting issues', () => {
  it('records the reporter, starting status and creation activity', async () => {
    expect(issue).toMatchObject({
      status: 'REPORTED',
      reporter: { id: reporter.id, name: 'Reporter' },
      assignee: { id: developer.id, name: 'Developer' },
      severity: 'MEDIUM',
      version: 0,
    });
    expect((await activityOf(issue)).map((entry) => entry.action)).toEqual(['ISSUE_CREATED']);
  });

  it.each([
    ['a missing title', { title: undefined }],
    ['a long description', { description: 'x'.repeat(5001) }],
    ['an unknown severity', { severity: 'URGENT' }],
    ['an impossible date', { dueDate: '2026-02-31' }],
    ['a client-supplied reporter', { reporter: '507f1f77bcf86cd799439011' }],
    ['a client-supplied status', { status: 'CLOSED' }],
  ])('rejects %s', async (_, fields) => {
    const body = { title: 'Login fails', ...fields };
    expect((await owner.post(`/projects/${projectId}/issues`, body)).status).toBe(400);
  });

  it('rejects an assignee who is not a member', async () => {
    const body = { title: 'Login fails', assignee: outsider.id };
    const created = await owner.post(`/projects/${projectId}/issues`, body);
    expect(created.body.error.code).toBe('ASSIGNEE_NOT_MEMBER');
    expect((await edit(owner, issue, { assignee: outsider.id })).status).toBe(400);
    expect(await Issue.countDocuments()).toBe(1);
  });
});

describe('access control', () => {
  it('requires authentication', async () => {
    expect((await request(app).get(`/api/issues/${issue.id}`)).status).toBe(401);
  });

  it('hides issues from people outside the project on every route', async () => {
    await outsider.post('/projects', { name: 'Another project' });
    const responses = [
      await outsider.get(`/projects/${projectId}/issues`),
      await outsider.post(`/projects/${projectId}/issues`, { title: 'Intruder' }),
      await outsider.get(`/issues/${issue.id}`),
      await edit(outsider, issue, { title: 'Intruder' }),
      await move(outsider, issue, 'TRIAGED'),
      await outsider.post(`/issues/${issue.id}/archive`, { version: 0 }),
      await outsider.get(`/issues/${issue.id}/activity`),
      await outsider.get(`/dashboard/${projectId}`),
    ];
    expect(responses.map((res) => res.status)).toEqual(Array(8).fill(404));
  });

  it('answers the same way for a hidden issue and a missing one', async () => {
    const hidden = await outsider.get(`/issues/${issue.id}`);
    const missing = await outsider.get('/issues/507f1f77bcf86cd799439011');
    expect(hidden.body.error.message).toBe(missing.body.error.message);
    expect((await owner.get('/issues/bad-id')).status).toBe(400);
  });
});

describe('editing', () => {
  it('records the old and new value of each field that changed', async () => {
    const res = await edit(reporter, issue, {
      title: 'Login fails',
      priority: 'HIGH',
      assignee: reporter.id,
      dueDate: '2026-12-31',
    });
    expect(res.status).toBe(200);
    expect(res.body.data.issue).toMatchObject({ dueDate: '2026-12-31', version: 1 });

    const activity = await activityOf(issue);
    const changesOf = (action) => activity.find((entry) => entry.action === action)?.changes;
    expect(activity).toHaveLength(4);
    expect(changesOf('PRIORITY_CHANGED')).toEqual({ from: 'MEDIUM', to: 'HIGH' });
    expect(changesOf('ASSIGNEE_CHANGED')).toEqual({
      from: { id: developer.id, name: 'Developer' },
      to: { id: reporter.id, name: 'Reporter' },
    });
  });

  it('rejects protected fields and empty edits', async () => {
    for (const fields of [{ status: 'CLOSED' }, { reporter: owner.id }, { project: projectId }, {}]) {
      expect((await edit(owner, issue, fields)).status).toBe(400);
    }
  });

  it('accepts only one of two edits made from the same version', async () => {
    const results = await Promise.all([
      edit(owner, issue, { priority: 'HIGH' }),
      edit(reporter, issue, { priority: 'LOW' }),
    ]);
    expect(results.map((res) => res.status).sort()).toEqual([200, 409]);
    expect(await ActivityLog.countDocuments({ action: 'PRIORITY_CHANGED' })).toBe(1);
  });

  it('does not save a change when its activity record fails', async () => {
    vi.spyOn(ActivityLog, 'create').mockRejectedValue(new Error('log failure'));
    expect((await edit(owner, issue, { priority: 'HIGH' })).status).toBe(500);
    expect((await move(owner, issue, 'TRIAGED')).status).toBe(500);

    const stored = await Issue.findById(issue.id);
    expect([stored.priority, stored.status, stored.version]).toEqual(['MEDIUM', 'REPORTED', 0]);
  });
});

describe('lifecycle', () => {
  it('follows the full path with the right person at each step', async () => {
    const steps = [
      [reporter, 'TRIAGED'],
      [developer, 'IN_PROGRESS'],
      [developer, 'RESOLVED'],
      [reporter, 'IN_PROGRESS', 'Still failing on mobile'],
      [developer, 'RESOLVED'],
      [reporter, 'CLOSED'],
    ];
    let current = issue;
    for (const [user, status, reason] of steps) {
      const res = await move(user, current, status, reason);
      expect(res.status).toBe(200);
      current = res.body.data.issue;
    }
    const reopened = (await activityOf(issue)).find((entry) => entry.action === 'ISSUE_REOPENED');
    expect(reopened.changes).toEqual({
      from: 'RESOLVED',
      to: 'IN_PROGRESS',
      reason: 'Still failing on mobile',
    });
  });

  it.each([
    ['REPORTED', ['REPORTED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']],
    ['TRIAGED', ['REPORTED', 'TRIAGED', 'RESOLVED', 'CLOSED']],
    ['IN_PROGRESS', ['REPORTED', 'TRIAGED', 'IN_PROGRESS', 'CLOSED']],
    ['RESOLVED', ['REPORTED', 'TRIAGED', 'RESOLVED']],
    ['CLOSED', ['REPORTED', 'TRIAGED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']],
  ])('refuses every invalid move from %s', async (from, targets) => {
    const current = await moveThrough(issue, ...PATHS[from]);
    for (const status of targets) {
      const res = await move(owner, current, status, 'Trying anyway');
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('INVALID_TRANSITION');
    }
  });

  it('limits who can start, resolve, close and reopen', async () => {
    const triaged = await moveThrough(issue, 'TRIAGED');
    expect((await move(reporter, triaged, 'IN_PROGRESS')).status).toBe(403);
    const started = await moveThrough(triaged, 'IN_PROGRESS');
    expect((await move(reporter, started, 'RESOLVED')).status).toBe(403);
    const resolved = await moveThrough(started, 'RESOLVED');
    expect((await move(developer, resolved, 'CLOSED')).status).toBe(403);
    expect((await move(developer, resolved, 'IN_PROGRESS', 'Not done')).status).toBe(403);
  });

  it('requires a reason to reopen', async () => {
    const resolved = await moveThrough(issue, ...PATHS.RESOLVED);
    expect((await move(owner, resolved, 'IN_PROGRESS')).body.error.code).toBe('REASON_REQUIRED');
  });

  it('keeps closed and archived issues unchanged', async () => {
    const closed = await moveThrough(issue, ...PATHS.CLOSED);
    expect((await edit(owner, closed, { title: 'New title' })).body.error.code).toBe('ISSUE_CLOSED');

    const body = { version: closed.version };
    expect((await developer.post(`/issues/${issue.id}/archive`, body)).status).toBe(403);
    const archived = await owner.post(`/issues/${issue.id}/archive`, body);
    expect(archived.status).toBe(200);
    const late = await edit(owner, archived.body.data.issue, { title: 'New title' });
    expect(late.body.error.code).toBe('ISSUE_ARCHIVED');
  });
});

describe('project changes', () => {
  it('blocks issue changes in an archived project but keeps them readable', async () => {
    await owner.post(`/projects/${projectId}/archive`);
    const create = await owner.post(`/projects/${projectId}/issues`, { title: 'Too late' });
    expect(create.body.error.code).toBe('PROJECT_ARCHIVED');
    expect((await edit(owner, issue, { title: 'Too late' })).status).toBe(409);
    expect((await move(owner, issue, 'TRIAGED')).status).toBe(409);
    expect((await reporter.get(`/issues/${issue.id}`)).status).toBe(200);
  });

  it('unassigns open issues when a member is removed', async () => {
    const res = await owner.delete(`/projects/${projectId}/members/${developer.id}`);
    expect(res.status).toBe(200);
    const updated = (await owner.get(`/issues/${issue.id}`)).body.data.issue;
    expect(updated).toMatchObject({ assignee: null, version: 1 });
    expect((await activityOf(issue))[0]).toMatchObject({
      action: 'ASSIGNEE_CHANGED',
      actor: { name: 'Owner' },
      changes: { from: { name: 'Developer' }, to: null },
    });
  });

  it('keeps the member when unassigning their issues fails', async () => {
    vi.spyOn(ActivityLog, 'create').mockRejectedValue(new Error('log failure'));
    const res = await owner.delete(`/projects/${projectId}/members/${developer.id}`);
    expect(res.status).toBe(500);
    const stillVisible = await developer.get(`/issues/${issue.id}`);
    expect(stillVisible.body.data.issue.assignee.id).toBe(developer.id);
  });

  it('never leaves an issue assigned to someone removed at the same moment', async () => {
    const unassigned = await report(owner);
    const [assigned, removed] = await Promise.all([
      edit(owner, unassigned, { assignee: developer.id }),
      owner.delete(`/projects/${projectId}/members/${developer.id}`),
    ]);
    expect([200, 400]).toContain(assigned.status);
    expect(removed.status).toBe(200);
    expect(await Issue.countDocuments({ assignee: developer.id })).toBe(0);
  });
});

describe('search, filters and dashboard', () => {
  beforeEach(async () => {
    await report(owner, { title: 'Payment (card) error', priority: 'CRITICAL', severity: 'CRITICAL' });
    await report(owner, { title: 'Typo in footer', priority: 'LOW', severity: 'LOW' });
  });

  const titles = async (query) => {
    const res = await owner.get(`/projects/${projectId}/issues?${query}`);
    expect(res.status).toBe(200);
    return res.body.data.issues.map((item) => item.title);
  };

  it('searches, filters, sorts and pages on the server', async () => {
    expect(await titles('')).toEqual(['Typo in footer', 'Payment (card) error', 'Login fails']);
    expect(await titles('search=PAYMENT%20(')).toEqual(['Payment (card) error']);
    expect(await titles('search=.*')).toEqual([]);
    expect(await titles('priority=LOW')).toEqual(['Typo in footer']);
    expect(await titles(`assignee=${developer.id}`)).toEqual(['Login fails']);
    expect(await titles('assignee=unassigned&severity=CRITICAL')).toEqual(['Payment (card) error']);
    expect(await titles('sort=-priority')).toEqual([
      'Payment (card) error',
      'Login fails',
      'Typo in footer',
    ]);
    expect(await titles('limit=1&page=2')).toEqual(['Payment (card) error']);
  });

  it('separates open issues from finished ones', async () => {
    const paths = {
      TRIAGED: ['TRIAGED'],
      RESOLVED: ['TRIAGED', 'IN_PROGRESS', 'RESOLVED'],
      CLOSED: ['TRIAGED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
    };
    for (const [title, steps] of Object.entries(paths)) {
      await moveThrough(await report(owner, { title }), ...steps);
    }
    expect(await titles('state=open')).toEqual([
      'TRIAGED',
      'Typo in footer',
      'Payment (card) error',
      'Login fails',
    ]);
    expect(await titles('state=finished')).toEqual(['CLOSED', 'RESOLVED']);
    expect(await titles('state=finished&status=CLOSED')).toEqual(['CLOSED']);
    expect(await titles('state=open&status=CLOSED')).toEqual([]);
  });

  it('rejects unknown filters', async () => {
    expect((await owner.get(`/projects/${projectId}/issues?state=all`)).status).toBe(400);
    expect((await owner.get(`/projects/${projectId}/issues?status=DONE`)).status).toBe(400);
    expect((await owner.get(`/projects/${projectId}/issues?title[$ne]=x`)).status).toBe(400);
  });

  it('counts issues for the dashboard and leaves archived ones out', async () => {
    const extra = await report(owner, { severity: 'CRITICAL' });
    await owner.post(`/issues/${extra.id}/archive`, { version: 0 });
    await moveThrough(issue, 'TRIAGED');

    const { dashboard } = (await developer.get(`/dashboard/${projectId}`)).body.data;
    expect(dashboard).toEqual({
      total: 3,
      open: 3,
      openCritical: 1,
      assignedToMe: 1,
      byStatus: { REPORTED: 2, TRIAGED: 1, IN_PROGRESS: 0, RESOLVED: 0, CLOSED: 0 },
      bySeverity: { LOW: 1, MEDIUM: 1, HIGH: 0, CRITICAL: 1 },
    });
  });
});
