import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { User } from '../src/models/User.js';
import { AUTH_COOKIE } from '../src/utils/authToken.js';
import { startTestDatabase, stopTestDatabase } from './helpers/testDatabase.js';

const alice = { name: 'Alice', email: 'alice@example.com', password: 'correct-horse-1' };

const post = (path, body) =>
  request(app).post(`/api/auth/${path}`).set('X-Requested-With', 'DeccanDeck').send(body);

const getMe = (token) => {
  const req = request(app).get('/api/auth/me');
  return token === undefined ? req : req.set('Cookie', `${AUTH_COOKIE}=${token}`);
};

const tokenFrom = (res) => res.headers['set-cookie'][0].match(/=([^;]+)/)[1];

const sign = (secret, options) =>
  jwt.sign({ v: 0 }, secret, { subject: '507f1f77bcf86cd799439011', ...options });

beforeAll(startTestDatabase);

afterAll(stopTestDatabase);

beforeEach(() => User.deleteMany({}));

describe('registration', () => {
  it('creates an account, hashes the password and sets a protected cookie', async () => {
    const res = await post('register', { ...alice, email: ' Alice@Example.com ' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe('alice@example.com');
    expect(res.text.replace('"hasPassword":true', '')).not.toMatch(/password|\$2[aby]\$/i);

    const cookie = res.headers['set-cookie'][0];
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');

    const stored = await User.findOne().select('+passwordHash');
    expect(stored.passwordHash).toMatch(/^\$2b\$12\$/);
  });

  it('allows only one of two simultaneous registrations for an email', async () => {
    const results = await Promise.all([post('register', alice), post('register', alice)]);
    expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
    expect(await User.countDocuments()).toBe(1);
  });

  it.each([
    ['invalid email', { email: 'nope' }],
    ['short password', { password: 'abc1' }],
    ['password without a number', { password: 'onlyletters' }],
    ['password over 72 bytes', { password: `a1${'x'.repeat(71)}` }],
    ['unexpected field', { role: 'owner' }],
  ])('rejects %s', async (_, override) => {
    const res = await post('register', { ...alice, ...override });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(await User.countDocuments()).toBe(0);
  });
});

describe('sessions', () => {
  it('supports login, current user and logout', async () => {
    await post('register', alice);
    const agent = request.agent(app);
    const { email, password } = alice;
    const login = await agent
      .post('/api/auth/login')
      .set('X-Requested-With', 'DeccanDeck')
      .send({ email, password });
    expect(login.status).toBe(200);

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe(email);

    await agent.post('/api/auth/logout').set('X-Requested-With', 'DeccanDeck');
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });

  it.each([
    ['missing', undefined],
    ['malformed', 'not-a-token'],
    ['expired', sign(process.env.JWT_SECRET, { expiresIn: -1 })],
    ['signed with another secret', sign('another-secret-that-is-long-enough-000', {})],
    ['unsigned', sign('', { algorithm: 'none' })],
    ['for a user that does not exist', sign(process.env.JWT_SECRET, {})],
  ])('rejects a token that is %s', async (_, token) => {
    const res = await getMe(token);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('rejects tokens on every route after the user is deleted', async () => {
    const token = tokenFrom(await post('register', alice));
    expect((await getMe(token)).status).toBe(200);

    await User.findOneAndDelete({ email: alice.email });

    const me = await getMe(token);
    expect(me.status).toBe(401);
    expect(me.body.error.code).toBe('UNAUTHENTICATED');

    const create = await request(app)
      .post('/api/projects')
      .set('X-Requested-With', 'DeccanDeck')
      .set('Cookie', `${AUTH_COOKIE}=${token}`)
      .send({ name: 'Should not exist' });
    expect(create.status).toBe(401);
  });

  it('rejects a copied token after logout', async () => {
    const token = tokenFrom(await post('register', alice));
    const logout = await request(app)
      .post('/api/auth/logout')
      .set('X-Requested-With', 'DeccanDeck')
      .set('Cookie', `${AUTH_COOKIE}=${token}`);
    expect(logout.status).toBe(200);
    expect((await getMe(token)).status).toBe(401);

    const { email, password } = alice;
    const newToken = tokenFrom(await post('login', { email, password }));
    expect((await getMe(newToken)).status).toBe(200);
  });

  it('allows logout without a session', async () => {
    expect((await post('logout')).status).toBe(200);
  });

  it('rejects state changes without the CSRF header', async () => {
    const res = await request(app).post('/api/auth/register').send(alice);
    expect(res.status).toBe(403);
    expect(await User.countDocuments()).toBe(0);
  });
});

describe('failed logins', () => {
  it('gives the same answer for a wrong password and an unknown email', async () => {
    await post('register', alice);
    const wrong = await post('login', { email: alice.email, password: 'wrong' });
    const unknown = await post('login', { email: 'nobody@example.com', password: 'wrong' });
    for (const res of [wrong, unknown]) {
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    }
    expect(wrong.body.error.message).toBe(unknown.body.error.message);
  });

  it('rejects query operators in place of an email', async () => {
    const res = await post('login', { email: { $ne: null }, password: 'x' });
    expect(res.status).toBe(400);
  });

  it('rate limits repeated failures', async () => {
    const statuses = [];
    for (let i = 0; i < 11; i += 1) statuses.push((await post('login', {})).status);
    expect(statuses.at(-1)).toBe(429);
  });
});
