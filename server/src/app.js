import express from 'express';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import mongoose from 'mongoose';
import env from '#config/env';
import logger from '#config/logger';
import { createSessionMiddleware } from '#config/session';
import requestId from '#common/middleware/requestId';
import { securityHeaders, corsMiddleware, preventParamPollution, sanitizeInput } from '#common/middleware/security';
import { globalLimiter } from '#common/middleware/rateLimit';
import { csrfProtection } from '#common/middleware/csrf';
import { notFound, errorHandler } from '#common/middleware/error';
import routes from '#src/routes';
import { webhookRouter } from '#features/payment/payment.routes';

/** Call AFTER the database is connected (the session store reuses the Mongo connection). */
export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY); // correct req.ip / secure cookies behind nginx, ALB, Cloudflare...
  app.set('etag', false);

  app.use(requestId);
  app.use(pinoHttp({ logger, genReqId: (req) => req.id, autoLogging: { ignore: (req) => req.url === '/health' } }));

  // Health probes: before rate limit / session so they stay cheap
  app.get('/health', (req, res) => res.json({ status: 'ok working fineeeeeeeeeeeee' }));
  app.get('/ready', (req, res) =>
    mongoose.connection.readyState === 1 ? res.json({ status: 'ready' }) : res.status(503).json({ status: 'unavailable' }),
  );

  app.use(securityHeaders);
  app.use(corsMiddleware);
  app.use(compression());
  // keep the exact bytes of the payment webhook: its HMAC signature is computed over the raw body
  app.use(
    express.json({
      limit: '16kb',
      verify: (req, res, buf) => {
        if (req.originalUrl.startsWith('/api/v1/payments/webhook')) req.rawBody = buf;
      },
    }),
  );
  app.use(express.urlencoded({ extended: false, limit: '10kb' }));
  // Signed cookies for anything besides the session: res.cookie('x', v, { signed: true, httpOnly: true })
  app.use(cookieParser(env.sessionSecrets));
  app.use(sanitizeInput);
  app.use(preventParamPollution);

  // Razorpay webhook: public + signature-verified, so it sits BEFORE session and CSRF
  app.use('/api/v1/payments/webhook', webhookRouter);

  app.use('/api', globalLimiter);
  app.use('/api', createSessionMiddleware());
  app.use('/api', csrfProtection); // mount payment webhooks BEFORE this line (already done above for the Razorpay webhook)
  app.use('/api/v1', routes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
