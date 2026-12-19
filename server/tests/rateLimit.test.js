import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { startTestDatabase, stopTestDatabase } from './helpers/testDatabase.js';
import { createTestUser } from './helpers/testUsers.js';

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);

const repeat = async (times, send) => {
  const statuses = [];
  for (let i = 0; i < times; i += 1) statuses.push((await send()).status);
  return statuses;
};

describe('request limits', () => {
  it('stops one person flooding the API without blocking anyone else', async () => {
    const busy = await createTestUser('Busy');
    const calm = await createTestUser('Calm');
    const markAsRead = (person) => person.post('/me/notifications/read', {});

    const statuses = await repeat(121, () => markAsRead(busy));
    expect(statuses.slice(0, 120)).not.toContain(429);
    expect(statuses.at(-1)).toBe(429);
    expect((await busy.get('/me/notifications')).status).toBe(200);
    expect((await markAsRead(calm)).status).not.toBe(429);
  });

  it('counts failed logins per account, so others on the same network can still log in', async () => {
    const logIn = (email) =>
      request(app)
        .post('/api/auth/login')
        .set('X-Requested-With', 'DeccanDeck')
        .send({ email, password: 'wrong' });

    const statuses = await repeat(11, () => logIn('target@example.com'));
    expect(statuses.at(-1)).toBe(429);
    expect((await logIn(' TARGET@example.com')).status).toBe(429);
    expect((await logIn('classmate@example.com')).status).toBe(401);
  });
});
