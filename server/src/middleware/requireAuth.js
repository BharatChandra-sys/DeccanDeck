import { findSessionUser } from '../services/authService.js';
import { AppError } from '../utils/AppError.js';
import { AUTH_COOKIE, readSession } from '../utils/authToken.js';

export async function requireAuth(req, res, next) {
  const session = readSession(req.cookies[AUTH_COOKIE]);
  const user = session && (await findSessionUser(session));
  if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Please sign in to continue.');
  req.user = user;
  req.userId = user.id;
  next();
}
