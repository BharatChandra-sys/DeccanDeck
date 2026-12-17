import { randomUUID } from 'node:crypto';
import { logger } from '../config/logger.js';

export function requestContext(req, res, next) {
  req.id = `req_${randomUUID()}`;
  res.setHeader('X-Request-Id', req.id);
  const startedAt = performance.now();
  const { path } = req;

  res.on('finish', () => {
    const entry = {
      requestId: req.id,
      method: req.method,
      path,
      status: res.statusCode,
      durationMs: Math.round(performance.now() - startedAt),
      userId: req.userId,
      errorCode: res.locals.errorCode,
    };
    if (res.statusCode >= 500) logger.error(entry, 'Request failed');
    else if (res.statusCode >= 400) logger.warn(entry, 'Request rejected');
    else logger.info(entry, 'Request completed');
  });

  next();
}
