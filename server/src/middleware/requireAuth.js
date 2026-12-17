import { AppError } from '../utils/AppError.js';
import { AUTH_COOKIE, verifyToken } from '../utils/authToken.js';

export function requireAuth(req, res, next) {
  try {
    req.userId = verifyToken(req.cookies[AUTH_COOKIE]);
  } catch {
    throw new AppError(401, 'UNAUTHENTICATED', 'Please sign in to continue.');
  }
  next();
}
