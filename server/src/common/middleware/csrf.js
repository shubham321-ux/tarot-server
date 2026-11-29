import crypto from 'node:crypto';
import env from '#config/env';
import ApiError from '#common/utils/ApiError';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Synchronizer-token CSRF: token lives in the server session, client echoes it in a header. */
export function issueCsrfToken(req) {
  if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  return req.session.csrfToken;
}

export function csrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.get('origin');
  if (origin && !env.clientOrigins.includes(origin)) {
    return next(ApiError.forbidden('Origin not allowed', { code: 'CSRF_ORIGIN' }));
  }

  const sent = req.get('x-csrf-token');
  const expected = req.session?.csrfToken;
  const valid =
    typeof sent === 'string' &&
    typeof expected === 'string' &&
    sent.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(expected));

  return valid ? next() : next(ApiError.forbidden('Invalid or missing CSRF token', { code: 'CSRF_INVALID' }));
}
