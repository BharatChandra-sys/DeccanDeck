import pino from 'pino';
import { env } from './env.js';

export const loggerOptions = {
  level: env.LOG_LEVEL,
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: ['password', 'passwordHash', 'token', 'cookie', 'authorization'].flatMap((key) => [
      key,
      `*.${key}`,
      `*.*.${key}`,
    ]),
    censor: '[REDACTED]',
  },
};

export const logger = pino(loggerOptions);
