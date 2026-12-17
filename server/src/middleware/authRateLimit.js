import { rateLimit } from 'express-rate-limit';
import { AppError } from '../utils/AppError.js';

const sharedOptions = {
  windowMs: 15 * 60 * 1000,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next) =>
    next(new AppError(429, 'RATE_LIMITED', 'Too many attempts. Please try again later.')),
};

export const loginRateLimit = rateLimit({
  ...sharedOptions,
  limit: 10,
  skipSuccessfulRequests: true,
});

export const registerRateLimit = rateLimit({ ...sharedOptions, limit: 20 });
