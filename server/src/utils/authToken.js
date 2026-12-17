import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const AUTH_COOKIE = 'deccandesk_token';

const TOKEN_LIFETIME_SECONDS = 60 * 60;

const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/api',
};

export function readSession(token) {
  try {
    const { sub, v } = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    return sub && Number.isInteger(v) ? { userId: sub, sessionVersion: v } : null;
  } catch {
    return null;
  }
}

export function setAuthCookie(res, user) {
  const token = jwt.sign({ v: user.sessionVersion }, env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: user.id,
    expiresIn: TOKEN_LIFETIME_SECONDS,
  });
  res.cookie(AUTH_COOKIE, token, { ...cookieOptions, maxAge: TOKEN_LIFETIME_SECONDS * 1000 });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE, cookieOptions);
}
