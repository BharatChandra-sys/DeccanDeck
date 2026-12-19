import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { AppError } from '../utils/AppError.js';

const sharedOptions = {
  windowMs: 15 * 60 * 1000,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next) =>
    next(new AppError(429, 'RATE_LIMITED', 'Too many attempts. Please try again later.')),
};

const failuresOnly = { ...sharedOptions, skipSuccessfulRequests: true };

// Counted per account and address, so one person's mistakes don't lock out a shared network.
export const loginRateLimit = [
  rateLimit({ ...failuresOnly, limit: 100 }),
  rateLimit({
    ...failuresOnly,
    limit: 10,
    keyGenerator: (req) =>
      `${ipKeyGenerator(req.ip)} ${String(req.body?.email).trim().toLowerCase()}`,
  }),
];

export const passwordRateLimit = rateLimit({
  ...failuresOnly,
  limit: 10,
  keyGenerator: (req) => String(req.userId),
});

export const githubSignInRateLimit = rateLimit({ ...sharedOptions, limit: 40 });

export const registerRateLimit = rateLimit({ ...sharedOptions, limit: 60 });
