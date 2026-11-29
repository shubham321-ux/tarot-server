import { MulterError } from 'multer';
import mongoose from 'mongoose';
import env from '#config/env';
import logger from '#config/logger';
import ApiError from '#common/utils/ApiError';

export const notFound = (req, res, next) => next(ApiError.notFound(`Route not found: ${req.method} ${req.path}`));

function normalize(err) {
  if (err instanceof ApiError) return err;
  if (err.type === 'entity.parse.failed') return ApiError.badRequest('Malformed JSON body');
  if (err.type === 'entity.too.large') return new ApiError(413, 'Request body too large');
  if (err instanceof MulterError) {
    return err.code === 'LIMIT_FILE_SIZE'
      ? new ApiError(413, `File too large (max ${env.MAX_UPLOAD_MB} MB)`, { code: 'FILE_TOO_LARGE' })
      : ApiError.badRequest(`Upload error: ${err.code}`);
  }
  if (err instanceof mongoose.Error.ValidationError) {
    return ApiError.badRequest('Validation failed', {
      code: 'VALIDATION_ERROR',
      details: Object.values(err.errors).map((e) => ({ path: e.path, message: e.message })),
    });
  }
  if (err instanceof mongoose.Error.CastError) return ApiError.badRequest(`Invalid value for ${err.path}`);
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern ?? {})[0] ?? 'field';
    return ApiError.conflict(`${field} already exists`, { code: 'DUPLICATE' });
  }
  return null;
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const known = normalize(err);
  if (!known) (req.log ?? logger).error({ err, reqId: req.id }, 'unhandled error');

  const status = known?.status ?? 500;
  res.status(status).json({
    success: false,
    error: {
      code: known?.code ?? 'INTERNAL_ERROR',
      message: known ? known.message : 'Something went wrong',
      ...(known?.details && { details: known.details }),
      requestId: req.id,
      ...(!env.isProd && !known && { stack: err.stack }),
    },
  });
}
