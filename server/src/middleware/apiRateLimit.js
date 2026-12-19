import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { AppError } from '../utils/AppError.js';
import { AUTH_COOKIE, readSession } from '../utils/authToken.js';

const isRead = (req) => ['GET', 'HEAD', 'OPTIONS'].includes(req.method);

const sharedOptions = {
  windowMs: 60 * 1000,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) =>
    readSession(req.cookies[AUTH_COOKIE])?.userId ?? ipKeyGenerator(req.ip),
  handler: (req, res, next) =>
    next(new AppError(429, 'RATE_LIMITED', 'Too many requests. Please wait a minute.')),
};

export const apiRateLimit = [
  rateLimit({ ...sharedOptions, limit: 300, skip: (req) => !isRead(req) }),
  rateLimit({ ...sharedOptions, limit: 120, skip: isRead }),
];
