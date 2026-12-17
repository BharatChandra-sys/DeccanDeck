import * as authService from '../services/authService.js';
import { AUTH_COOKIE, clearAuthCookie, readSession, setAuthCookie } from '../utils/authToken.js';
import { loginSchema, registerSchema } from '../validators/authValidators.js';

const userResponse = (user) => ({ success: true, data: { user: authService.toPublicUser(user) } });

export async function register(req, res) {
  const user = await authService.registerUser(registerSchema.parse(req.body));
  setAuthCookie(res, user);
  res.status(201).json(userResponse(user));
}

export async function login(req, res) {
  const user = await authService.authenticateUser(loginSchema.parse(req.body));
  setAuthCookie(res, user);
  res.json(userResponse(user));
}

export async function logout(req, res) {
  clearAuthCookie(res);
  const session = readSession(req.cookies[AUTH_COOKIE]);
  if (session) await authService.revokeSessions(session);
  res.json({ success: true, data: null });
}

export function getCurrentUser(req, res) {
  res.json(userResponse(req.user));
}
