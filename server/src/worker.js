import env from '#config/env';
import logger from '#config/logger';
import { connectDB, disconnectDB } from '#config/db';
import { createApp } from '#src/app';
import { expirePendingOrders } from '#features/order/order.service';
import { expireUnpaidBookings, queueDueReminders } from '#features/booking/booking.service';
import { processOutbox } from '#features/notification/notification.service';

export async function startWorker() {
  await connectDB();
  const server = createApp().listen(env.PORT, () =>
    logger.info({ port: env.PORT, pid: process.pid, env: env.NODE_ENV }, 'worker listening'),
  );

  // Slowloris protection + sane keep-alive behind a load balancer
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
  server.requestTimeout = 30_000;

  // Release stock held by unpaid online orders. Every worker runs it; the DB claim is atomic so each order is expired once.
  const sweep = async () => {
    try {
      const n = await expirePendingOrders();
      if (n) logger.info({ expired: n }, 'expired unpaid orders');
    } catch (err) {
      logger.error({ err }, 'order sweep failed');
    }
  };
  setInterval(sweep, 60_000 + Math.floor(Math.random() * 15_000)).unref();

  // Bookings: release unpaid holds, queue 24h/1h reminders, send queued emails (Resend). Safe in every worker (atomic claims).
  let bookingBusy = false;
  const bookingSweep = async () => {
    if (bookingBusy) return;
    bookingBusy = true;
    try {
      const expired = await expireUnpaidBookings();
      const reminders = await queueDueReminders();
      const emails = await processOutbox();
      if (expired || reminders || emails) logger.info({ expired, reminders, emails }, 'booking sweep');
    } catch (err) {
      logger.error({ err }, 'booking sweep failed');
    } finally {
      bookingBusy = false;
    }
  };
  setInterval(bookingSweep, 30_000 + Math.floor(Math.random() * 10_000)).unref();

  let closing = false;
  const shutdown = (reason) => {
    if (closing) return;
    closing = true;
    logger.info({ reason, pid: process.pid }, 'worker shutting down');
    setTimeout(() => process.exit(1), 10_000).unref(); // hard stop
    server.close(async () => {
      await disconnectDB().catch(() => {});
      process.exit(0);
    });
    server.closeIdleConnections();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('unhandledRejection', (err) => {
    logger.error({ err }, 'unhandledRejection');
    shutdown('unhandledRejection');
  });
  process.on('uncaughtException', (err) => {
    logger.fatal({ err }, 'uncaughtException');
    process.exit(1); // state is unknown: let the primary restart us
  });
}
