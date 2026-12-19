import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const COOKIE = 'deccandesk_github';
const AUDIENCE = 'github-sign-in';
const LIFETIME_SECONDS = 10 * 60;

// GitHub sends people back from another site, which a Strict cookie would not survive.
const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/api/auth/github',
};

export function saveFlow(res, flow) {
  const token = jwt.sign(flow, env.JWT_SECRET, {
    algorithm: 'HS256',
    audience: AUDIENCE,
    expiresIn: LIFETIME_SECONDS,
  });
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: LIFETIME_SECONDS * 1000 });
}

export function takeFlow(req, res) {
  res.clearCookie(COOKIE, cookieOptions);
  try {
    return jwt.verify(req.cookies[COOKIE], env.JWT_SECRET, {
      algorithms: ['HS256'],
      audience: AUDIENCE,
    });
  } catch {
    return null;
  }
}
