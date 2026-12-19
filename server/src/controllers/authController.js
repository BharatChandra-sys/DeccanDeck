import * as authService from '../services/authService.js';
import { AUTH_COOKIE, clearAuthCookie, readSession, setAuthCookie } from '../utils/authToken.js';
import {
  changePasswordSchema,
  loginSchema,
  profileSchema,
  registerSchema,
} from '../validators/authValidators.js';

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

export async function updateProfile(req, res) {
  const user = await authService.updateProfile(req.user, profileSchema.parse(req.body));
  res.json(userResponse(user));
}

export async function changePassword(req, res) {
  const input = changePasswordSchema.parse(req.body);
  const user = await authService.changePassword(req.userId, input);
  setAuthCookie(res, user);
  res.json(userResponse(user));
}

export function getCurrentUser(req, res) {
  res.json(userResponse(req.user));
}
