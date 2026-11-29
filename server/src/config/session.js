import session from 'express-session';
import MongoStore from 'connect-mongo';
import mongoose from 'mongoose';
import env from '#config/env';

const ttlMs = env.SESSION_TTL_HOURS * 3600 * 1000;

// `__Host-` prefix: browser only accepts it if Secure + Path=/ + no Domain.
export const sessionCookieName =
  env.isProd && !env.COOKIE_DOMAIN ? `__Host-${env.SESSION_COOKIE_NAME}` : env.SESSION_COOKIE_NAME;

export const cookieOptions = Object.freeze({
  httpOnly: true, // JS can never read it (XSS-safe)
  secure: env.isProd || env.COOKIE_SAMESITE === 'none',
  sameSite: env.COOKIE_SAMESITE,
  path: '/',
  domain: env.COOKIE_DOMAIN,
  maxAge: ttlMs,
});

// maxAge must not be passed to res.clearCookie
const { maxAge: _omit, ...clearOptions } = cookieOptions;
export const clearCookieOptions = Object.freeze(clearOptions);

/**
 * Stateful, server-side sessions stored in MongoDB (shared by every CPU worker).
 * The cookie only carries the session id, signed with HMAC-SHA256 using the first
 * secret (verified against all secrets, so you can rotate without logging everyone out).
 */
export function createSessionMiddleware() {
  return session({
    name: sessionCookieName,
    secret: env.sessionSecrets,
    resave: false,
    saveUninitialized: false,
    rolling: true, // sliding expiration
    unset: 'destroy',
    cookie: cookieOptions,
    store: MongoStore.create({
      client: mongoose.connection.getClient(),
      dbName: mongoose.connection.name,
      collectionName: 'sessions',
      ttl: env.SESSION_TTL_HOURS * 3600,
      touchAfter: 15 * 60,
      stringify: false, // keep fields queryable -> "log out all devices"
      autoRemove: 'native',
    }),
  });
}
