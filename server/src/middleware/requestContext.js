import { randomUUID } from 'node:crypto';
import { logger } from '../config/logger.js';

const SLOW_MS = 1000;

export function requestContext(req, res, next) {
  req.id = `req_${randomUUID()}`;
  res.setHeader('X-Request-Id', req.id);
  const startedAt = performance.now();
  const { path } = req;

  res.on('finish', () => {
    const durationMs = Math.round(performance.now() - startedAt);
    const isSlow = durationMs >= SLOW_MS;
    const entry = {
      requestId: req.id,
      method: req.method,
      path,
      status: res.statusCode,
      durationMs,
      userId: req.userId,
      errorCode: res.locals.errorCode,
      invalidFields: res.locals.invalidFields,
      ...(isSlow && { isSlow }),
    };
    if (res.statusCode >= 500) logger.error(entry, 'Request failed');
    else if (res.statusCode >= 400) logger.warn(entry, 'Request rejected');
    else if (isSlow) logger.warn(entry, 'Slow request');
    else logger.info(entry, 'Request completed');
  });

  next();
}
