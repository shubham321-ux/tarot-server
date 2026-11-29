import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import ApiError from '#common/utils/ApiError';

/**
 * Rate-limit counters live in MongoDB so ALL cpu workers / servers share one count
 * (an in-memory store would let an attacker get N x the limit across N workers).
 * Swap for a Redis store later without touching the routes.
 */
class MongoRateLimitStore {
  localKeys = false;
  constructor(prefix) {
    this.prefix = prefix;
  }
  init(options) {
    this.windowMs = options.windowMs;
  }
  get col() {
    return mongoose.connection.collection('ratelimits');
  }
  async increment(key) {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + this.windowMs);
    const doc = await this.col.findOneAndUpdate(
      { _id: `${this.prefix}:${key}` },
      [
        {
          $set: {
            hits: { $cond: [{ $gt: ['$expiresAt', now] }, { $add: [{ $ifNull: ['$hits', 0] }, 1] }, 1] },
            expiresAt: { $cond: [{ $gt: ['$expiresAt', now] }, '$expiresAt', expiresAt] },
          },
        },
      ],
      { upsert: true, returnDocument: 'after' },
    );
    return { totalHits: doc.hits, resetTime: doc.expiresAt };
  }
  async decrement(key) {
    await this.col.updateOne({ _id: `${this.prefix}:${key}` }, { $inc: { hits: -1 } });
  }
  async resetKey(key) {
    await this.col.deleteOne({ _id: `${this.prefix}:${key}` });
  }
}

const createLimiter = ({ prefix, windowMs, limit, skipSuccessfulRequests = false }) =>
  rateLimit({
    windowMs,
    limit,
    skipSuccessfulRequests,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    store: new MongoRateLimitStore(prefix),
    handler: (req, res, next) => next(new ApiError(429, 'Too many requests, please try again later.', { code: 'RATE_LIMITED' })),
  });

const MIN = 60 * 1000;
export const globalLimiter = createLimiter({ prefix: 'global', windowMs: 15 * MIN, limit: 600 });
export const loginLimiter = createLimiter({ prefix: 'login', windowMs: 15 * MIN, limit: 10, skipSuccessfulRequests: true });
export const registerLimiter = createLimiter({ prefix: 'register', windowMs: 60 * MIN, limit: 10 });
export const sensitiveLimiter = createLimiter({ prefix: 'sensitive', windowMs: 15 * MIN, limit: 10 });
export const uploadLimiter = createLimiter({ prefix: 'upload', windowMs: 15 * MIN, limit: 60 });
