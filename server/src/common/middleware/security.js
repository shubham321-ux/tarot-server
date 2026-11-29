import helmet from 'helmet';
import cors from 'cors';
import hpp from 'hpp';
import env from '#config/env';
import ApiError from '#common/utils/ApiError';

/** Helmet + extra hardening headers (this is a JSON API: lock everything down). */
export const securityHeaders = [
  helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"], baseUri: ["'none'"], formAction: ["'none'"] },
    },
    crossOriginResourcePolicy: { policy: 'same-site' },
    crossOriginOpenerPolicy: { policy: 'same-origin' },
    referrerPolicy: { policy: 'no-referrer' },
    hsts: env.isProd ? { maxAge: 63_072_000, includeSubDomains: true, preload: true } : false,
  }),
  (req, res, next) => {
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()');
    res.setHeader('Cache-Control', 'no-store'); // never cache authenticated JSON; override per public route
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  },
];

export const corsMiddleware = cors({
  origin(origin, cb) {
    if (!origin) return cb(null, true); // curl / server-to-server (CSRF layer still applies)
    cb(null, env.clientOrigins.includes(origin));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'X-Request-Id', 'Idempotency-Key'],
  exposedHeaders: ['X-Request-Id', 'RateLimit', 'RateLimit-Policy', 'Retry-After'],
  maxAge: 600,
});

export const preventParamPollution = hpp();

// ---- NoSQL-injection / prototype-pollution guard for body, query and params ----
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
function clean(value, depth = 0) {
  if (value === null || typeof value !== 'object') return;
  if (depth > 8) throw ApiError.badRequest('Payload nested too deeply');
  if (Array.isArray(value)) return value.forEach((v) => clean(v, depth + 1));
  for (const key of Object.keys(value)) {
    if (key.startsWith('$') || key.includes('.') || BAD_KEYS.has(key)) delete value[key];
    else clean(value[key], depth + 1);
  }
}
export function sanitizeInput(req, res, next) {
  try {
    clean(req.body);
    clean(req.query);
    clean(req.params);
    next();
  } catch (err) {
    next(err);
  }
}
