import mongoose from 'mongoose';
import logger from '#config/logger';
import ApiError from '#common/utils/ApiError';
import { toSkip } from '#common/utils/pagination';
import EmailOutbox from '#features/notification/emailOutbox.model';
import * as resend from '#features/notification/resend.provider';
import { renderBookingEmail } from '#features/booking/booking.emails';

const trusted = mongoose.trusted;
const MAX_ATTEMPTS = 6;
const BACKOFF_MS = [60_000, 300_000, 900_000, 3_600_000, 10_800_000]; // 1m, 5m, 15m, 1h, 3h
const GAP_MS = 600; // Resend allows ~2 requests/second per team
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Idempotent: queueing the same key twice is a no-op. */
export async function queueEmail({ kind, role, to, booking, bookingStartAt, idempotencyKey }) {
  try {
    await EmailOutbox.create({ kind, role, to, booking, bookingStartAt, idempotencyKey });
    return true;
  } catch (err) {
    if (err?.code === 11000) return false;
    throw err;
  }
}

/** Drop reminders that are still waiting (booking cancelled / moved). */
export const cancelPendingEmails = (bookingId, kinds) =>
  EmailOutbox.updateMany({ booking: bookingId, status: 'pending', kind: trusted({ $in: kinds }) }, { $set: { status: 'cancelled' } });

async function sendOne(doc) {
  const rendered = await renderBookingEmail(doc);
  if (!rendered) return EmailOutbox.updateOne({ _id: doc._id }, { $set: { status: 'skipped', lastError: 'No longer relevant' } });
  if (!resend.isConfigured()) {
    logger.warn({ to: doc.to, subject: rendered.subject }, 'email NOT sent: set RESEND_API_KEY and MAIL_FROM');
    return EmailOutbox.updateOne({ _id: doc._id }, { $set: { status: 'skipped', subject: rendered.subject, lastError: 'Email not configured (RESEND_API_KEY / MAIL_FROM)' } });
  }
  try {
    const { id } = await resend.sendEmail({ to: doc.to, ...rendered, idempotencyKey: doc.idempotencyKey });
    await EmailOutbox.updateOne({ _id: doc._id }, { $set: { status: 'sent', sentAt: new Date(), providerId: id, subject: rendered.subject }, $unset: { lastError: 1 } });
  } catch (err) {
    const giveUp = !err.retryable || doc.attempts >= MAX_ATTEMPTS;
    logger.error({ err: err.message, to: doc.to, kind: doc.kind, attempts: doc.attempts }, 'email send failed');
    await EmailOutbox.updateOne(
      { _id: doc._id },
      { $set: { status: giveUp ? 'failed' : 'pending', subject: rendered.subject, lastError: String(err.message).slice(0, 300), nextAttemptAt: new Date(Date.now() + BACKOFF_MS[Math.min(doc.attempts - 1, BACKOFF_MS.length - 1)]) } },
    );
  }
}

/** Called every minute by every worker; the atomic claim means each email is processed by exactly one. */
export async function processOutbox({ limit = 20 } = {}) {
  await EmailOutbox.updateMany({ status: 'sending', lockedAt: trusted({ $lt: new Date(Date.now() - 5 * 60_000) }) }, { $set: { status: 'pending' } }); // crashed mid-send
  let sent = 0;
  for (let i = 0; i < limit; i++) {
    const doc = await EmailOutbox.findOneAndUpdate(
      { status: 'pending', nextAttemptAt: trusted({ $lte: new Date() }) },
      { $set: { status: 'sending', lockedAt: new Date() }, $inc: { attempts: 1 } },
      { sort: { nextAttemptAt: 1 }, new: true },
    );
    if (!doc) break;
    try {
      await sendOne(doc);
      sent++;
    } catch (err) {
      logger.error({ err, id: doc.id }, 'outbox item crashed');
      await EmailOutbox.updateOne({ _id: doc._id }, { $set: { status: 'pending', lastError: String(err.message).slice(0, 300), nextAttemptAt: new Date(Date.now() + 60_000) } });
    }
    await sleep(GAP_MS);
  }
  return sent;
}

// ------------------------------------------------------------------ admin
export async function listOutbox({ page, limit, status }) {
  const filter = status ? { status } : {};
  const [items, total] = await Promise.all([
    EmailOutbox.find(filter).populate('booking', 'bookingNumber').sort({ createdAt: -1 }).skip(toSkip({ page, limit })).limit(limit),
    EmailOutbox.countDocuments(filter),
  ]);
  return { items, total };
}

export async function retryEmail(id) {
  const doc = await EmailOutbox.findOneAndUpdate({ _id: id, status: trusted({ $in: ['failed', 'skipped'] }) }, { $set: { status: 'pending', attempts: 0, nextAttemptAt: new Date() }, $unset: { lastError: 1 } }, { new: true });
  if (!doc) throw ApiError.conflict('Only failed or skipped emails can be retried');
  return doc;
}

/** Lets the owner verify the Resend setup from the admin panel. */
export async function sendTestEmail(to) {
  if (!resend.isConfigured()) throw ApiError.badRequest('Set RESEND_API_KEY and MAIL_FROM in the server .env first', { code: 'EMAIL_NOT_CONFIGURED' });
  try {
    const { id } = await resend.sendEmail({ to, subject: 'Test email ✔', html: '<p>Your Resend email setup works. 🎉</p>', text: 'Your Resend email setup works.' });
    return { id };
  } catch (err) {
    throw new ApiError(502, `Resend rejected the email: ${err.message}`, { code: 'EMAIL_PROVIDER_ERROR' });
  }
}
