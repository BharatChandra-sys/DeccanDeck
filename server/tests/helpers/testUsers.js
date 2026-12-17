import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../../src/app.js';
import { User } from '../../src/models/User.js';
import { AUTH_COOKIE } from '../../src/utils/authToken.js';

export async function createTestUser(name) {
  const email = `${name.toLowerCase()}@example.com`;
  const { id } = await User.create({ name, email, passwordHash: 'unused' });
  const token = jwt.sign({ v: 0 }, process.env.JWT_SECRET, { subject: id, expiresIn: '1h' });

  const send = (method, path, body) =>
    request(app)
      [method](`/api${path}`)
      .set('Cookie', `${AUTH_COOKIE}=${token}`)
      .set('X-Requested-With', 'DeccanDesk')
      .send(body);

  return {
    id,
    email,
    get: (path) => send('get', path),
    post: (path, body) => send('post', path, body),
    patch: (path, body) => send('patch', path, body),
    delete: (path) => send('delete', path),
  };
}
