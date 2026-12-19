import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { parseEnv } from '../src/config/env.js';
import { GithubRepo } from '../src/models/GithubRepo.js';
import { Issue } from '../src/models/Issue.js';
import { Project } from '../src/models/Project.js';
import { User } from '../src/models/User.js';
import { AUTH_COOKIE } from '../src/utils/authToken.js';
import { startTestDatabase, stopTestDatabase } from './helpers/testDatabase.js';

const REPO = 'acme/secret-shop';
const PASSWORD = 'test-pass-123';
let account;
let permission;
let calls;
let nextRepoId = 500;

const reply = (status, body) =>
  new Response(body === null ? null : JSON.stringify(body), { status });

const issueOnGithub = {
  id: 9001,
  number: 7,
  title: 'Private bug',
  body: 'It breaks.',
  state: 'open',
  user: { login: 'octocat' },
  labels: [],
  comments: 0,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
  repository_url: `https://api.github.com/repos/${REPO}`,
};

async function fakeGithub(input, { method, headers, body }) {
  const { pathname, searchParams } = new URL(input);
  const auth = headers.Authorization;
  calls.push({ method, pathname, auth, body: body && JSON.parse(body) });
  if (pathname === '/login/oauth/access_token') {
    return reply(200, JSON.parse(body).code === 'good' ? { access_token: 'user-token' } : { error: 'bad' });
  }
  if (method === 'DELETE' && pathname.startsWith('/applications/')) return reply(204, null);
  if (pathname.endsWith('/access_tokens')) {
    if (permission === 'uninstalled') return reply(404, {});
    return reply(201, { token: 'repo-token', expires_at: new Date(Date.now() + 3.6e6).toISOString() });
  }
  if (auth === 'Bearer user-token') {
    if (pathname === '/user') return reply(200, { id: account.id, login: account.login, name: account.name });
    if (pathname === '/user/emails') {
      return reply(200, [{ email: account.email, primary: true, verified: account.verified }]);
    }
    if (pathname === '/user/installations') return reply(200, { installations: [{ id: 42 }] });
    if (pathname === '/user/installations/42/repositories') {
      return reply(200, { repositories: [{ id: account.repoId, full_name: REPO, private: true }] });
    }
  }
  if (auth === 'Bearer repo-token') {
    if (pathname.endsWith('/permission')) return reply(200, { permission, user: { id: account.id } });
    if (pathname === '/search/issues') {
      expect(searchParams.get('q')).toContain(`repo:${REPO} `);
      return reply(200, { total_count: 1, items: [issueOnGithub] });
    }
    if (pathname === `/repos/${REPO}/issues`) {
      return permission === 'none' ? reply(404, {}) : reply(200, [issueOnGithub]);
    }
  }
  return reply(auth ? 404 : 422, {});
}

const send = (browser, method, path, body) =>
  browser[method](`/api${path}`).set('X-Requested-With', 'DeccanDeck').send(body);

async function register(email) {
  const browser = request.agent(app);
  await send(browser, 'post', '/auth/register', { name: 'Asha', email, password: PASSWORD });
  return browser;
}

async function goThroughGithub(browser, { start = 'start', code = 'good', state } = {}) {
  const started = await send(browser, 'post', `/auth/github/${start}`);
  const url = new URL(started.body.data.url);
  const query = new URLSearchParams({ code, state: state ?? url.searchParams.get('state') });
  const res = await browser.get(`/api/auth/github/callback?${query}`);
  return new URL(res.headers.location);
}

const whoAmI = async (browser) => (await send(browser, 'get', '/auth/me')).body.data?.user;

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);

beforeEach(async () => {
  await Promise.all([User, Project, Issue, GithubRepo].map((model) => model.deleteMany({})));
  calls = [];
  permission = 'read';
  nextRepoId += 1;
  account = { id: 77, login: 'asha-dev', name: 'Asha', email: 'asha@example.com', verified: true, repoId: nextRepoId };
  vi.stubGlobal('fetch', vi.fn(fakeGithub));
});

afterEach(() => vi.unstubAllGlobals());

describe('signing in with GitHub', () => {
  it('creates an account, then finds it again by GitHub ID', async () => {
    const first = request.agent(app);
    expect((await goThroughGithub(first)).pathname).toBe('/home');
    const me = await whoAmI(first);
    expect(me).toMatchObject({ email: 'asha@example.com', hasPassword: false, githubLogin: 'asha-dev' });

    Object.assign(account, { login: 'renamed', email: 'new@example.com' });
    const second = request.agent(app);
    await goThroughGithub(second);
    expect(await whoAmI(second)).toMatchObject({ id: me.id, email: 'asha@example.com', githubLogin: 'renamed' });
    expect(await User.countDocuments()).toBe(1);
  });

  it('never takes over an account that has the same email', async () => {
    await register('asha@example.com');
    const browser = request.agent(app);
    const page = await goThroughGithub(browser);
    expect(page.searchParams.get('problem')).toBe('GITHUB_EMAIL_IN_USE');
    expect(await whoAmI(browser)).toBeUndefined();
  });

  it('refuses a GitHub account without a verified email', async () => {
    account.verified = false;
    const page = await goThroughGithub(request.agent(app));
    expect(page.searchParams.get('problem')).toBe('GITHUB_EMAIL_MISSING');
    expect(await User.countDocuments()).toBe(0);
  });

  it('refuses a wrong state, a missing cookie, a bad code and a reused link', async () => {
    const problem = (page) => page.searchParams.get('problem');
    expect(problem(await goThroughGithub(request.agent(app), { state: 'forged' }))).toBe('GITHUB_SIGN_IN_EXPIRED');
    expect(problem(await goThroughGithub(request.agent(app), { code: 'bad' }))).toBe('GITHUB_SIGN_IN_FAILED');
    const noCookie = await request(app).get('/api/auth/github/callback?code=good&state=x');
    expect(noCookie.headers.location).toContain('problem=GITHUB_SIGN_IN_EXPIRED');

    const browser = request.agent(app);
    const { url } = (await send(browser, 'post', '/auth/github/start')).body.data;
    const callback = `/api/auth/github/callback?code=good&state=${new URL(url).searchParams.get('state')}`;
    await browser.get(callback);
    expect((await browser.get(callback)).headers.location).toContain('problem=GITHUB_SIGN_IN_EXPIRED');
  });

  it('sends PKCE, gives the token back to GitHub and stores none', async () => {
    const browser = request.agent(app);
    await goThroughGithub(browser);
    const exchange = calls.find(({ pathname }) => pathname === '/login/oauth/access_token');
    expect(exchange.body.code_verifier).toHaveLength(43);
    expect(calls.at(-1)).toMatchObject({ method: 'DELETE', body: { access_token: 'user-token' } });
    const stored = await User.findOne().select('+github.repos').lean();
    expect(JSON.stringify(stored)).not.toContain('user-token');
  });

  it('has no password that works until one is set', async () => {
    const browser = request.agent(app);
    await goThroughGithub(browser);
    const login = (password) =>
      send(request.agent(app), 'post', '/auth/login', { email: 'asha@example.com', password });
    expect((await login('unused-placeholder')).status).toBe(401);
    expect((await send(browser, 'delete', '/auth/github')).body.error.code).toBe('PASSWORD_NEEDED');

    expect((await send(browser, 'post', '/auth/password', { newPassword: PASSWORD })).status).toBe(200);
    expect((await login(PASSWORD)).status).toBe(200);
    expect((await send(browser, 'post', '/auth/password', { newPassword: 'another-1' })).status).toBe(400);
    expect((await send(browser, 'delete', '/auth/github')).body.data.user.githubLogin).toBeNull();
  });
});

describe('connecting an existing account', () => {
  it('works when logged in, and lists the repositories', async () => {
    const browser = await register('someone@example.com');
    const page = await goThroughGithub(browser, { start: 'connect' });
    expect(page.pathname + page.search).toBe('/account/github?result=connected');
    const { connection } = (await send(browser, 'get', '/auth/github')).body.data;
    expect(connection).toMatchObject({ login: 'asha-dev', repos: [{ name: REPO, isPrivate: true }] });
    expect(JSON.stringify(await whoAmI(browser))).not.toContain(REPO);
  });

  it('needs a login, also when coming back', async () => {
    expect((await send(request(app), 'post', '/auth/github/connect')).status).toBe(401);
    const browser = await register('someone@example.com');
    const { url } = (await send(browser, 'post', '/auth/github/connect')).body.data;
    await User.updateMany({}, { $inc: { sessionVersion: 1 } });
    const state = new URL(url).searchParams.get('state');
    const res = await browser.get(`/api/auth/github/callback?code=good&state=${state}`);
    expect(res.headers.location).toContain('problem=UNAUTHENTICATED');
    expect(await User.countDocuments({ 'github.id': 77 })).toBe(0);
  });

  it('allows one DeccanDeck account per GitHub account', async () => {
    await goThroughGithub(await register('one@example.com'), { start: 'connect' });
    const page = await goThroughGithub(await register('two@example.com'), { start: 'connect' });
    expect(page.searchParams.get('problem')).toBe('GITHUB_ALREADY_CONNECTED');
  });

  it('does not let the sign-in cookie be used as a login', async () => {
    const started = await send(request(app), 'post', '/auth/github/start');
    const cookie = started.headers['set-cookie'][0];
    expect(cookie).toMatch(/HttpOnly.*SameSite=Lax/i);
    const token = cookie.split(';')[0].split('=')[1];
    const res = await request(app).get('/api/auth/me').set('Cookie', `${AUTH_COOKIE}=${token}`);
    expect(res.status).toBe(401);
  });
});

describe('private repositories', () => {
  let asha;
  let path;
  const importIt = (browser) => send(browser, 'post', `${path}/import`, { repo: REPO, numbers: [7] });

  beforeEach(async () => {
    asha = await register('someone@example.com');
    await goThroughGithub(asha, { start: 'connect' });
    const { project } = (await send(asha, 'post', '/projects', { name: 'Shop' })).body.data;
    path = `/projects/${project.id}/github`;
    calls = [];
  });

  it('are searched and imported with a token that can only read that repository', async () => {
    const preview = await send(asha, 'get', `${path}/issues?repo=${REPO}`);
    expect(preview.body.data).toMatchObject({ isPrivate: true, issues: [{ number: 7 }] });
    const created = calls.find(({ pathname }) => pathname.endsWith('/access_tokens'));
    expect(created.body).toEqual({
      repository_ids: [account.repoId],
      permissions: { issues: 'read', metadata: 'read' },
    });
    expect((await importIt(asha)).body.data.imported).toBe(1);
    expect((await send(asha, 'get', path)).body.data.repos).toMatchObject([{ name: REPO, isPrivate: true }]);
  });

  it('are out of reach for another admin who has no access on GitHub', async () => {
    const other = await register('other@example.com');
    await send(asha, 'post', path.replace('/github', '/members'), { email: 'other@example.com', role: 'admin' });
    expect((await send(other, 'get', `${path}/issues?repo=${REPO}`)).status).toBe(404);
    expect((await importIt(other)).status).toBe(404);
    expect(calls.every(({ auth }) => !auth)).toBe(true);
  });

  it('close as soon as GitHub says the person lost access', async () => {
    permission = 'none';
    const res = await importIt(asha);
    expect([res.status, res.body.error.code]).toEqual([403, 'GITHUB_ACCESS_LOST']);
    expect(await Issue.countDocuments()).toBe(0);
  });

  it('are marked when access is lost, and work again after importing again', async () => {
    await importIt(asha);
    const sync = async () => {
      await GithubRepo.updateMany({}, { $set: { attemptedAt: new Date(0) } });
      return (await send(asha, 'post', `${path}/sync`)).body.data.repos[0].hasLostAccess;
    };
    expect(await sync()).toBe(false);
    permission = 'none';
    expect(await sync()).toBe(true);
    permission = 'read';
    expect(await sync()).toBe(false);
  });
});

describe('settings', () => {
  it('need all four values, or none', () => {
    const source = { ...process.env, GITHUB_APP_SLUG: '' };
    expect(() => parseEnv(source)).toThrow(/GITHUB_APP/);
    for (const name of ['CLIENT_ID', 'CLIENT_SECRET', 'PRIVATE_KEY']) source[`GITHUB_APP_${name}`] = '';
    expect(() => parseEnv(source)).not.toThrow();
  });

  it('tell the website the version and whether GitHub is available', async () => {
    const { data } = (await request(app).get('/api/about')).body;
    expect(data).toEqual({ version: expect.stringMatching(/^\d+\.\d+\.\d+$/), hasGithubSignIn: true });
  });
});
