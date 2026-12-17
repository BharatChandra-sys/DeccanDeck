import { rateLimit } from 'express-rate-limit';
import { AppError } from '../utils/AppError.js';

// GitHub's own limit is shared by everyone on this server, so one person cannot use it all.
export const githubRateLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.userId),
  handler: (req, res, next) =>
    next(
      new AppError(429, 'RATE_LIMITED', 'Too many GitHub requests. Please wait a few minutes.'),
    ),
});
