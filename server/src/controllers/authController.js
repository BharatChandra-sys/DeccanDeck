import * as authService from '../services/authService.js';
import { clearAuthCookie, setAuthCookie } from '../utils/authToken.js';
import { loginSchema, registerSchema } from '../validators/authValidators.js';

export async function register(req, res) {
  const user = await authService.registerUser(registerSchema.parse(req.body));
  setAuthCookie(res, user.id);
  res.status(201).json({ success: true, data: { user } });
}

export async function login(req, res) {
  const user = await authService.authenticateUser(loginSchema.parse(req.body));
  setAuthCookie(res, user.id);
  res.json({ success: true, data: { user } });
}

export function logout(req, res) {
  clearAuthCookie(res);
  res.json({ success: true, data: null });
}

export async function getCurrentUser(req, res) {
  const user = await authService.getUserById(req.userId);
  res.json({ success: true, data: { user } });
}
