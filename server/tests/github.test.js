import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ActivityLog } from '../src/models/ActivityLog.js';
import { GithubRepo } from '../src/models/GithubRepo.js';
import { Issue } from '../src/models/Issue.js';
import { Project } from '../src/models/Project.js';
import { User } from '../src/models/User.js';
import { startTestDatabase, stopTestDatabase } from './helpers/testDatabase.js';
import { createTestUser } from './helpers/testUsers.js';

const REPO = 'acme/shop';
let owner;
let member;
let outsider;
let projectId;
let onGithub;
let calls;

const githubIssue = (number, fields = {}) => ({
  id: 1000 + number,
  number,
  title: `Bug number ${number}`,
  body: 'It breaks.<!-- template help -->',
  state: 'open',
  user: { login: 'octocat' },
  labels: [{ name: 'bug' }],
  comments: 2,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
  repository_url: `https://api.github.com/repos/${REPO}`,
  ...fields,
});

const reply = (status, body, headers = {}) => new Response(JSON.stringify(body), { status, headers });

const fakeGithub = async (input) => {
  const url = new URL(input);
  expect(url.origin).toBe('https://api.github.com');
  calls.push(url);
  if (url.pathname === '/search/issues') {
    if (!url.searchParams.get('q').startsWith(`repo:${REPO} `)) return reply(422, {});
    const items = onGithub.filter((item) => item.state === 'open' && !item.pull_request);
    return reply(200, { total_count: items.length, items });
  }
  if (url.pathname === '/repos/acme/old-shop') return reply(200, { full_name: REPO });
  if (url.pathname === `/repos/${REPO}/issues`) return reply(200, onGithub);
  return reply(404, {});
};

const path = (rest = '') => `/projects/${projectId}/github${rest}`;
const importThem = (numbers, fields = {}, user = owner) =>
  user.post(path('/import'), { repo: REPO, numbers, ...fields });
const issueFor = async (number) =>
  (await owner.get(`/projects/${projectId}/issues`)).body.data.issues.find(
    (issue) => issue.github?.number === number,
  );
const actionsOf = async (issue) =>
  (await owner.get(`/issues/${issue.id}/activity`)).body.data.activity;
const makeDue = () => GithubRepo.updateMany({}, { $set: { attemptedAt: new Date(0) } });
const sync = async (user = owner) => {
  await makeDue();
  return user.post(path('/sync'), {});
};

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);

beforeEach(async () => {
  await Promise.all(
    [User, Project, Issue, ActivityLog, GithubRepo].map((model) => model.deleteMany({})),
  );
  calls = [];
  onGithub = [githubIssue(1), githubIssue(2), githubIssue(3)];
  vi.stubGlobal('fetch', vi.fn(fakeGithub));
  owner = await createTestUser('Owner');
  member = await createTestUser('Member');
  outsider = await createTestUser('Outsider');
  projectId = (await owner.post('/projects', { name: 'Shop' })).body.data.project.id;
  await owner.post(`/projects/${projectId}/members`, { email: member.email });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('access', () => {
  it('lets only the owner search, import and stop following', async () => {
    const id = 'a'.repeat(24);
    const attempts = (user) => [
      user.get(path(`/issues?repo=${REPO}`)),
      importThem([1], {}, user),
      user.delete(path(`/repos/${id}`)),
    ];
    for (const res of await Promise.all(attempts(member))) expect(res.status).toBe(403);
    for (const res of await Promise.all(attempts(outsider))) expect(res.status).toBe(404);
    expect((await outsider.get(path())).status).toBe(404);
    expect((await outsider.post(path('/sync'), {})).status).toBe(404);
    expect((await member.get(path())).status).toBe(200);
    expect(calls).toHaveLength(0);
  });

  it('refuses changes in an archived project', async () => {
    await owner.post(`/projects/${projectId}/archive`);
    expect((await importThem([1])).status).toBe(409);
    expect((await owner.post(path('/sync'), {})).status).toBe(409);
    expect(calls).toHaveLength(0);
  });
});

describe('choosing a repository', () => {
  it('accepts a name or a pasted link', async () => {
    for (const repo of [REPO, `https://github.com/${REPO}`, `github.com/${REPO}/issues?q=1`]) {
      const res = await owner.get(path(`/issues?repo=${encodeURIComponent(repo)}`));
      expect(res.status).toBe(200);
      expect(res.body.data.repo).toBe(REPO);
    }
  });

  it('rejects anything that could reach another address', async () => {
    for (const repo of ['acme', 'acme/..', '../user', 'a b/c', 'evil.com/a/b', 'acme/shop is:pr']) {
      const res = await owner.get(path(`/issues?repo=${encodeURIComponent(repo)}`));
      expect(res.status, repo).toBe(400);
    }
    expect(calls).toHaveLength(0);
  });

  it('removes search syntax from the search text', async () => {
    await owner.get(path(`/issues?repo=${REPO}&search=${encodeURIComponent('Login OR repo:x/y "a"')}`));
    expect(calls[0].searchParams.get('q')).toBe(`repo:${REPO} is:issue is:open login or repo x y  a`);
  });

  it('follows a renamed repository', async () => {
    const res = await owner.get(path('/issues?repo=acme/old-shop'));
    expect(res.status).toBe(200);
    expect(res.body.data.repo).toBe(REPO);
  });

  it('explains missing repositories, limits and outages', async () => {
    const codeFor = async (repo) => {
      const res = await owner.get(path(`/issues?repo=${repo}`));
      return [res.status, res.body.error.code];
    };
    expect(await codeFor('acme/missing')).toEqual([404, 'GITHUB_REPO_NOT_FOUND']);
    fetch.mockResolvedValueOnce(reply(403, {}, { 'x-ratelimit-reset': '0' }));
    expect(await codeFor(REPO)).toEqual([503, 'GITHUB_LIMIT_REACHED']);
    fetch.mockRejectedValueOnce(new TypeError('fetch failed'));
    expect(await codeFor(REPO)).toEqual([502, 'GITHUB_UNAVAILABLE']);
  });
});

describe('importing', () => {
  it('creates normal issues that can be assigned', async () => {
    const res = await importThem([1, 2], { assignee: member.id, priority: 'HIGH' });
    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({ imported: 2, skipped: 0 });

    const issue = await issueFor(1);
    expect(issue).toMatchObject({
      title: 'Bug number 1',
      description: 'It breaks.',
      status: 'REPORTED',
      priority: 'HIGH',
      severity: 'MEDIUM',
      assignee: { id: member.id },
      reporter: { id: owner.id },
      github: { repo: REPO, number: 1, state: 'open', url: `https://github.com/${REPO}/issues/1` },
    });
    expect((await actionsOf(issue))[0].action).toBe('ISSUE_IMPORTED');
    expect(await issueFor(3)).toBeUndefined();
  });

  it('never creates the same issue twice', async () => {
    await importThem([1]);
    expect((await importThem([1, 2])).body.data).toEqual({ imported: 1, skipped: 1 });
    await Promise.all([importThem([3]), importThem([3])]);
    expect(await Issue.countDocuments()).toBe(3);

    const preview = await owner.get(path(`/issues?repo=${REPO}`));
    expect(preview.body.data.issues.every((item) => item.issueId)).toBe(true);
  });

  it('saves nothing when the assignee is not a member or an activity record fails', async () => {
    expect((await importThem([1, 2], { assignee: outsider.id })).status).toBe(400);
    vi.spyOn(ActivityLog, 'create').mockRejectedValueOnce(new Error('disk full'));
    expect((await importThem([1, 2])).status).toBe(500);
    expect(await Issue.countDocuments()).toBe(0);
    expect(await GithubRepo.countDocuments()).toBe(0);
  });

  it('fits long and very short text into our limits', async () => {
    onGithub = [githubIssue(1, { title: 'x'.repeat(250), body: 'y'.repeat(9000) }), githubIssue(2, { title: 'Hi', body: null })];
    expect((await importThem([1, 2])).status).toBe(201);
    const long = await issueFor(1);
    expect(long.title).toHaveLength(120);
    expect(long.description).toHaveLength(5000);
    expect(long.description).toContain('The full text is on GitHub');
    expect(await issueFor(2)).toMatchObject({ title: 'GitHub issue 2', description: '' });
  });

  it('refuses issues that are no longer open, and unknown fields', async () => {
    expect((await importThem([99])).status).toBe(409);
    expect((await importThem([1], { status: 'CLOSED' })).status).toBe(400);
    expect((await importThem([])).status).toBe(400);
  });
});

describe('keeping up with GitHub', () => {
  it('updates untouched text and keeps text the team edited', async () => {
    await importThem([1]);
    const before = await issueFor(1);
    await owner.patch(`/issues/${before.id}`, { version: before.version, title: 'Our own title' });
    onGithub = [githubIssue(1, { title: 'New title on GitHub', body: 'More details.' })];

    const res = await sync(member);
    expect(res.body.data).toMatchObject({ checked: 1, updated: 1 });
    const after = await issueFor(1);
    expect(after).toMatchObject({ title: 'Our own title', description: 'More details.' });
    expect((await actionsOf(after))[0]).toMatchObject({
      action: 'GITHUB_UPDATED',
      actor: null,
      changes: { applied: ['description'], kept: ['title'] },
    });
    expect((await sync()).body.data.updated).toBe(0);
  });

  it('notes a close on GitHub without changing our status', async () => {
    await importThem([1]);
    onGithub = [githubIssue(1, { state: 'closed' })];
    await sync();
    const issue = await issueFor(1);
    expect(issue).toMatchObject({ status: 'REPORTED', github: { state: 'closed' } });
    expect((await actionsOf(issue))[0].action).toBe('GITHUB_CLOSED');
  });

  it('leaves closed and archived issues alone, and does not add new ones', async () => {
    await importThem([1, 2]);
    await Issue.updateOne({ 'github.number': 1 }, { status: 'CLOSED' });
    await Issue.updateOne({ 'github.number': 2 }, { archivedAt: new Date() });
    onGithub = [1, 2, 3].map((number) => githubIssue(number, { title: 'Changed' }));
    expect((await sync()).body.data.updated).toBe(0);
    expect(await Issue.countDocuments()).toBe(2);
  });

  it('checks GitHub once, even with several tabs open', async () => {
    await importThem([1]);
    calls = [];
    expect((await owner.post(path('/sync'), {})).body.data.checked).toBe(0);
    await makeDue();
    await Promise.all([1, 2, 3].map(() => owner.post(path('/sync'), {})));
    expect(calls).toHaveLength(1);
  });

  it('continues from the same point after an outage', async () => {
    await importThem([1]);
    const { cursor, syncedAt } = await GithubRepo.findOne();
    fetch.mockRejectedValueOnce(new TypeError('fetch failed'));
    expect((await sync()).status).toBe(502);
    const repo = await GithubRepo.findOne();
    expect(repo.cursor).toEqual(cursor);
    expect(repo.syncedAt).toEqual(syncedAt);
  });

  it('stops following a repository but keeps its issues', async () => {
    await importThem([1]);
    const [repo] = (await owner.get(path())).body.data.repos;
    expect((await owner.delete(path(`/repos/${repo.id}`))).status).toBe(200);
    expect((await owner.delete(path(`/repos/${repo.id}`))).status).toBe(404);
    calls = [];
    await sync();
    expect(calls).toHaveLength(0);
    expect(await issueFor(1)).toBeDefined();
  });

  it('follows at most five repositories', async () => {
    const now = new Date();
    await GithubRepo.insertMany(
      [1, 2, 3, 4, 5].map((n) => ({ project: projectId, name: `a/${n}`, cursor: now, attemptedAt: now, syncedAt: now })),
    );
    expect((await importThem([1])).body.error.code).toBe('REPO_LIMIT_REACHED');
    expect(await Issue.countDocuments()).toBe(0);
  });
});
