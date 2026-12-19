import pino from 'pino';
import { dailyLogFile } from '../utils/dailyLogFile.js';
import { env } from './env.js';

export const loggerOptions = {
  level: env.LOG_LEVEL,
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: ['password', 'passwordHash', 'token', 'tokenHash', 'secret', 'cookie', 'authorization'].flatMap((key) => [
      key,
      `*.${key}`,
      `*.*.${key}`,
    ]),
    censor: '[REDACTED]',
  },
};

const logFile = () =>
  pino.multistream(
    [process.stdout, dailyLogFile({ directory: env.LOG_DIR, keepDays: env.LOG_KEEP_DAYS })].map(
      (stream) => ({ stream, level: env.LOG_LEVEL }),
    ),
  );

export const logger = env.LOG_DIR ? pino(loggerOptions, logFile()) : pino(loggerOptions);
