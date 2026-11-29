import { ZodError } from 'zod';
import ApiError from '#common/utils/ApiError';

/** validate({ params, query, body }) - parsed (and stripped/coerced) values replace the originals. */
export const validate = (schemas) => (req, res, next) => {
  try {
    for (const part of ['params', 'query', 'body']) {
      if (schemas[part]) req[part] = schemas[part].parse(req[part] ?? {});
    }
    next();
  } catch (err) {
    if (err instanceof ZodError) {
      return next(
        ApiError.badRequest('Validation failed', {
          code: 'VALIDATION_ERROR',
          details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
        }),
      );
    }
    next(err);
  }
};
