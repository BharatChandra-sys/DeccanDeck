import { isDatabaseConnected } from '../config/database.js';
import { AppError } from '../utils/AppError.js';

export function requireDatabase(req, res, next) {
  if (isDatabaseConnected()) return next();
  next(
    new AppError(
      503,
      'DATABASE_UNAVAILABLE',
      'The service is temporarily unavailable. Please try again shortly.',
    ),
  );
}
