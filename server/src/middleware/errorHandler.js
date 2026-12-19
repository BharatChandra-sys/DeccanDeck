import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { logger } from '../config/logger.js';
import { AppError } from '../utils/AppError.js';

const DATABASE_UNAVAILABLE_ERRORS = new Set([
  'MongooseServerSelectionError',
  'MongoServerSelectionError',
  'MongoNetworkError',
  'MongoNetworkTimeoutError',
  'MongoNotConnectedError',
]);

function toAppError(err) {
  if (err instanceof AppError) return err;

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return new AppError(400, 'VALIDATION_ERROR', 'The request is invalid.', details);
  }
  if (err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError) {
    return new AppError(400, 'VALIDATION_ERROR', 'The request is invalid.');
  }
  if (err instanceof mongoose.Error.VersionError) {
    return new AppError(
      409,
      'VERSION_CONFLICT',
      'This record was changed by someone else. Reload and try again.',
    );
  }
  if (err?.code === 11000) {
    return new AppError(409, 'DUPLICATE_RECORD', 'A record with these details already exists.');
  }
  if (DATABASE_UNAVAILABLE_ERRORS.has(err?.name)) {
    return new AppError(
      503,
      'DATABASE_UNAVAILABLE',
      'The service is temporarily unavailable. Please try again shortly.',
    );
  }
  if (err?.type === 'entity.parse.failed') {
    return new AppError(400, 'INVALID_JSON', 'The request body is not valid JSON.');
  }
  if (err?.type === 'entity.too.large') {
    return new AppError(413, 'PAYLOAD_TOO_LARGE', 'The request body is too large.');
  }
  return new AppError(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
}

export function notFoundHandler(req, res, next) {
  next(new AppError(404, 'ROUTE_NOT_FOUND', 'The requested endpoint does not exist.'));
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const appError = toAppError(err);
  res.locals.errorCode = appError.code;
  // Only the names. What people typed does not belong in the log.
  res.locals.invalidFields = appError.details?.map(({ field }) => field).filter(Boolean);

  if (appError.status >= 500) {
    logger.error({ err, requestId: req.id, errorCode: appError.code }, 'Request error');
  }

  res.status(appError.status).json({
    success: false,
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.details && { details: appError.details }),
      requestId: req.id,
    },
  });
}
