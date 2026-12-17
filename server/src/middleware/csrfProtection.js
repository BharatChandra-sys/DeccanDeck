import { AppError } from '../utils/AppError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// A custom header forces a CORS preflight, which only CLIENT_URL passes.
export function csrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method) || req.get('X-Requested-With') === 'DeccanDesk') return next();
  next(new AppError(403, 'CSRF_REJECTED', 'The request could not be verified.'));
}
