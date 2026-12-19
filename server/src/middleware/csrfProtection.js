import { AppError } from '../utils/AppError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
// Pages opened before the project was renamed still send the old name.
const OUR_HEADER = new Set(['DeccanDeck', 'DeccanDesk']);

// A custom header forces a CORS preflight, which only CLIENT_URL passes.
export function csrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method) || OUR_HEADER.has(req.get('X-Requested-With'))) return next();
  next(new AppError(403, 'CSRF_REJECTED', 'The request could not be verified.'));
}
