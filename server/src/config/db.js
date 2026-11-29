import mongoose from 'mongoose';
import env from '#config/env';
import logger from '#config/logger';

// Strip $-operators from user-supplied filters. Where we intentionally use an
// operator in code, wrap it with mongoose.trusted({ $in: [...] }).
mongoose.set('sanitizeFilter', true);
mongoose.set('strictQuery', true);

export async function connectDB() {
  mongoose.connection.on('error', (err) => logger.error({ err }, 'mongo error'));
  mongoose.connection.on('disconnected', () => logger.warn('mongo disconnected'));

  await mongoose.connect(env.MONGO_URI, {
    maxPoolSize: env.DB_POOL_SIZE, // per worker process
    serverSelectionTimeoutMS: 10_000,
    socketTimeoutMS: 45_000,
    retryWrites: true,
  });

  // TTL index for the cross-process rate limit store
  await mongoose.connection.collection('ratelimits').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  logger.info({ pid: process.pid }, 'mongo connected');
}

export const disconnectDB = () => mongoose.disconnect();
