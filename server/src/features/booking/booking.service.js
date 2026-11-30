import mongoose from 'mongoose';
import crypto from 'node:crypto';
import env from '#config/env';
import logger from '#config/logger';
import ApiError from '#common/utils/ApiError';
import { toSkip } from '#common/utils/pagination';
import { addDays, utcToZoned, zonedTimeToUtc } from '#common/utils/tz';
import Booking from '#features/booking/booking.model';
import SessionType from '#features/sessiontype/sessiontype.model';
import User from '#features/user/user.model';
import * as availability from '#features/availability/availability.service';
import { slotDates } from '#features/availability/availability.helpers';
import * as razorpay from '#features/payment/razorpay.provider';
import { queueEmail, cancelPendingEmails } from '#features/notification/notification.service';
import { BOOKING_STATUS as S, BOOKING_PAYMENT as P, REMINDERS } from '#features/booking/booking.constants';
import { generateBookingNumber, generateMeetingLink, history, pastReminderKeys, toCustomerBooking } from '#features/booking/booking.helpers';

const trusted = mongoose.trusted;
const HOUR = 3_600_000;
const REMINDER_KINDS = REMINDERS.map((r) => r.kind);
const slotTaken = () => ApiError.conflict('That time was just booked by someone else. Please pick another slot.', { code: 'SLOT_TAKEN' });

// ------------------------------------------------------------------ emails
/** Customer + every admin address get one row each. The idempotency key makes re-queueing harmless. */
async function queueBookingEmails(booking, kind, { customerOnly = false, discriminator = '' } = {}) {
  const user = await User.findById(booking.user).select('email').lean();
  const base = `bk:${booking.id}:${booking.startAt.getTime()}:${kind}${discriminator}`;
  const targets = [{ role: 'customer', to: user?.email, who: 'c' }, ...(customerOnly ? [] : env.adminEmails.map((e) => ({ role: 'admin', to: e, who: `a:${e}` })))];
  for (const t of targets) {
    if (!t.to) continue;
    await queueEmail({ kind, role: t.role, to: t.to, booking: booking._id, bookingStartAt: booking.startAt, idempotencyKey: `${base}:${t.who}` });
  }
}

export function checkoutParams(b) {
  if (b.status !== S.PENDING_PAYMENT || !b.payment.providerOrderId) return null;
  if (b.expiresAt && b.expiresAt < new Date()) return null;
  return { provider: 'razorpay', keyId: razorpay.publicKeyId(), razorpayOrderId: b.payment.providerOrderId, amount: b.pricing.amount, currency: b.pricing.currency, expiresAt: b.expiresAt };
}

// ------------------------------------------------------------------ confirm (after payment, or immediately when free)
async function activate(booking, paymentSet = {}) {
  const type = await SessionType.findById(booking.sessionType).select('meetingLink').lean();
  const now = new Date();
  const set = { status: S.CONFIRMED, holdsSlot: true, confirmedAt: now, remindersQueued: pastReminderKeys(booking.startAt, now), ...paymentSet };
  if (booking.session.mode === 'online' && !booking.meetingLink) set.meetingLink = type?.meetingLink || generateMeetingLink();
  const updated = await Booking.findOneAndUpdate(
    { _id: booking._id, status: trusted({ $in: [S.PENDING_PAYMENT, S.EXPIRED] }) },
    { $set: set, $unset: { expiresAt: 1 }, $push: { history: history(S.CONFIRMED, 'Booking confirmed') } },
    { new: true },
  );
  if (updated) await queueBookingEmails(updated, 'confirmed');
  return updated;
}

// ------------------------------------------------------------------ create
export async function createBooking(user, input, idempotencyKey) {
  if (idempotencyKey) {
    const existing = await Booking.findOne({ user: user._id, idempotencyKey });
    if (existing) return { booking: toCustomerBooking(existing), payment: checkoutParams(existing), replayed: true };
  }
  const type = await SessionType.findOne({ _id: input.sessionTypeId, isActive: true });
  if (!type) throw ApiError.notFound('Session type not found');
  const start = new Date(input.startAt);
  await availability.assertSlotAvailable(type, start);

  if ((await Booking.countDocuments({ user: user._id, status: S.PENDING_PAYMENT })) >= 3) {
    throw ApiError.conflict('Please complete or cancel your unpaid bookings first', { code: 'TOO_MANY_PENDING' });
  }
  const paid = type.price > 0;
  if (paid && !razorpay.isConfigured()) throw new ApiError(503, 'Online payments are not available right now', { code: 'PAYMENTS_UNAVAILABLE' });

  const doc = {
    user: user._id, sessionType: type._id, idempotencyKey,
    session: { name: type.name, mode: type.mode, durationMinutes: type.durationMinutes, bufferMinutes: type.bufferMinutes, location: type.location },
    startAt: start, endAt: new Date(start.getTime() + type.durationMinutes * 60_000),
    slots: slotDates(start.getTime(), type.durationMinutes, type.bufferMinutes, availability.STEP()),
    holdsSlot: true, timezone: input.timezone, customerNote: input.note,
    pricing: { amount: type.price, currency: env.CURRENCY },
    payment: { status: paid ? P.PENDING : P.NONE, provider: paid ? 'razorpay' : undefined },
    status: S.PENDING_PAYMENT, history: [history(S.PENDING_PAYMENT, paid ? 'Awaiting payment' : 'Created')],
    expiresAt: new Date(Date.now() + env.BOOKING_PAYMENT_WINDOW_MINUTES * 60_000), // the slot is held until then
  };

  let booking;
  for (let attempt = 0; ; attempt++) {
    try {
      booking = await Booking.create({ ...doc, bookingNumber: generateBookingNumber() });
      break;
    } catch (err) {
      if (err?.code !== 11000) throw err;
      if (err.keyPattern?.slots) throw slotTaken(); // the unique index just saved us from a double booking
      if (err.keyPattern?.idempotencyKey) {
        const winner = await Booking.findOne({ user: user._id, idempotencyKey });
        return { booking: toCustomerBooking(winner), payment: checkoutParams(winner), replayed: true };
      }
      if (attempt >= 3) throw err;
    }
  }

  if (!paid) {
    const confirmed = await activate(booking);
    return { booking: toCustomerBooking(confirmed ?? booking), payment: null };
  }
  try {
    const rp = await razorpay.createOrder({ amount: booking.pricing.amount, receipt: booking.bookingNumber, notes: { bookingId: booking.id } });
    booking.payment.providerOrderId = rp.id;
    await booking.save();
  } catch (err) {
    await cancelBooking(booking.id, { by: 'system', reason: 'Payment initiation failed' }).catch(() => {});
    throw err;
  }
  return { booking: toCustomerBooking(booking), payment: checkoutParams(booking) };
}

// ------------------------------------------------------------------ payment results
async function issueRefund(booking, reason) {
  if (!booking.payment.providerPaymentId) return booking;
  try {
    const r = await razorpay.refund(booking.payment.providerPaymentId, { amount: booking.pricing.amount, notes: { bookingNumber: booking.bookingNumber, reason: (reason ?? '').slice(0, 100) } });
    const processed = r.status === 'processed';
    return await Booking.findByIdAndUpdate(booking._id, { $set: { 'payment.status': processed ? P.REFUNDED : P.REFUND_PENDING, 'payment.refundId': r.id, 'payment.refundedAmount': r.amount, ...(processed && { 'payment.refundedAt': new Date() }) } }, { new: true });
  } catch (err) {
    logger.error({ err, bookingId: booking.id }, 'booking refund failed');
    return Booking.findByIdAndUpdate(booking._id, { $set: { 'payment.status': P.REFUND_PENDING, 'payment.lastError': 'Refund failed. Retry from the admin panel.' } }, { new: true });
  }
}

/** Returns null when the Razorpay order does not belong to a booking (the webhook then tries shop orders). */
export async function markBookingPaid({ providerOrderId, paymentId, amount }) {
  const booking = await Booking.findOne({ 'payment.providerOrderId': providerOrderId });
  if (!booking) return null;
  if (amount !== undefined && amount !== booking.pricing.amount) {
    logger.error({ bookingId: booking.id, amount, expected: booking.pricing.amount }, 'booking payment amount mismatch');
    await Booking.updateOne({ _id: booking._id }, { $set: { 'payment.lastError': 'Amount mismatch - review manually' } });
    return booking;
  }
  if ([P.PAID, P.REFUND_PENDING, P.REFUNDED].includes(booking.payment.status)) return booking; // webhook + browser callback both arrive

  const paidSet = { 'payment.status': P.PAID, 'payment.providerPaymentId': paymentId, 'payment.paidAt': new Date() };
  if ([S.PENDING_PAYMENT, S.EXPIRED].includes(booking.status)) {
    try {
      // an expired hold may even be revived if nobody took the slot in the meantime
      const confirmed = await activate(booking, paidSet);
      if (confirmed) return confirmed;
    } catch (err) {
      if (err?.code !== 11000) throw err; // someone else booked the slot -> fall through to refund
    }
  }
  // The webhook and the browser callback can arrive at the same moment: if the other one already confirmed it, we are done.
  const current = await Booking.findById(booking._id);
  if ([P.PAID, P.REFUND_PENDING, P.REFUNDED].includes(current.payment.status)) return current;

  logger.warn({ bookingId: booking.id, status: booking.status }, 'late booking payment, refunding');
  await Booking.updateOne({ _id: booking._id }, { $set: paidSet });
  return issueRefund(await Booking.findById(booking._id), 'Slot was no longer available');
}

export const recordPaymentFailure = (providerOrderId, message) =>
  Booking.updateOne({ 'payment.providerOrderId': providerOrderId, status: S.PENDING_PAYMENT }, { $set: { 'payment.lastError': String(message ?? 'Payment failed').slice(0, 200) } });

export const recordRefundProcessed = ({ paymentId, refundId, amount }) =>
  Booking.updateOne({ 'payment.providerPaymentId': paymentId }, { $set: { 'payment.status': P.REFUNDED, 'payment.refundId': refundId, 'payment.refundedAmount': amount, 'payment.refundedAt': new Date() } });

export async function verifyPayment(userId, id, body) {
  const booking = await Booking.findOne({ _id: id, user: userId });
  if (!booking || booking.payment.providerOrderId !== body.razorpay_order_id) throw ApiError.notFound('Booking not found');
  if (!razorpay.verifyPaymentSignature({ orderId: body.razorpay_order_id, paymentId: body.razorpay_payment_id, signature: body.razorpay_signature })) {
    throw ApiError.badRequest('Payment verification failed', { code: 'INVALID_SIGNATURE' });
  }
  return toCustomerBooking(await markBookingPaid({ providerOrderId: body.razorpay_order_id, paymentId: body.razorpay_payment_id }));
}

// ------------------------------------------------------------------ cancel / refund
export async function cancelBooking(id, { by, actorId, reason, refund = true, ownerId }) {
  const booking = await Booking.findOne({ _id: id, ...(ownerId && { user: ownerId }) });
  if (!booking) throw ApiError.notFound('Booking not found');
  const now = new Date();
  if (![S.PENDING_PAYMENT, S.CONFIRMED].includes(booking.status)) throw ApiError.conflict('This booking can no longer be cancelled', { code: 'INVALID_TRANSITION' });
  if (booking.status === S.CONFIRMED && booking.startAt <= now) throw ApiError.conflict('The session has already started', { code: 'ALREADY_STARTED' });

  const wasConfirmed = booking.status === S.CONFIRMED;
  const refundEligible = by === 'customer' ? (booking.startAt - now) / HOUR >= env.BOOKING_CANCEL_HOURS : refund !== false; // customers: policy window; admin: owner's choice
  const cancelled = await Booking.findOneAndUpdate(
    { _id: booking._id, status: trusted({ $in: [S.PENDING_PAYMENT, S.CONFIRMED] }) },
    { $set: { status: S.CANCELLED, holdsSlot: false, cancelReason: reason, cancelledBy: by }, $unset: { expiresAt: 1 }, $push: { history: history(S.CANCELLED, reason, actorId) } }, // holdsSlot:false frees the slot instantly
    { new: true },
  );
  if (!cancelled) throw ApiError.conflict('This booking changed. Please reload.', { code: 'CONFLICT' });
  await cancelPendingEmails(cancelled._id, REMINDER_KINDS);

  let final = cancelled;
  if (cancelled.payment.status === P.PAID && cancelled.payment.provider === 'razorpay' && refundEligible) final = await issueRefund(cancelled, reason);
  if (wasConfirmed) await queueBookingEmails(final, 'cancelled'); // unpaid holds are dropped silently
  return final;
}

export async function refundBooking(id, reason) {
  const booking = await Booking.findById(id);
  if (!booking) throw ApiError.notFound('Booking not found');
  const ok = booking.payment.provider === 'razorpay' && [P.PAID, P.REFUND_PENDING].includes(booking.payment.status) && !booking.payment.refundId;
  if (!ok) throw ApiError.conflict('This booking has no refundable payment', { code: 'NOT_REFUNDABLE' });
  return issueRefund(booking, reason);
}

// ------------------------------------------------------------------ reschedule
export async function rescheduleBooking(id, startAtIso, { by, actorId, ownerId, force = false }) {
  const booking = await Booking.findOne({ _id: id, ...(ownerId && { user: ownerId }) });
  if (!booking) throw ApiError.notFound('Booking not found');
  if (booking.status !== S.CONFIRMED) throw ApiError.conflict('Only confirmed bookings can be rescheduled', { code: 'INVALID_TRANSITION' });
  const now = new Date();
  if (by === 'customer') {
    if ((booking.startAt - now) / HOUR < env.BOOKING_CHANGE_HOURS) throw ApiError.conflict(`Sessions can only be rescheduled ${env.BOOKING_CHANGE_HOURS}+ hours in advance`, { code: 'RESCHEDULE_TOO_LATE' });
    if (booking.rescheduleCount >= env.BOOKING_MAX_RESCHEDULES) throw ApiError.conflict(`You can reschedule at most ${env.BOOKING_MAX_RESCHEDULES} times. Please contact us.`, { code: 'RESCHEDULE_LIMIT' });
  } else if (booking.startAt <= now) throw ApiError.conflict('The session has already started', { code: 'ALREADY_STARTED' });

  const start = new Date(startAtIso);
  if (start.getTime() === booking.startAt.getTime()) throw ApiError.badRequest('Choose a different time', { code: 'SAME_TIME' });
  const type = (await SessionType.findById(booking.sessionType)) ?? { ...booking.toObject().session, minNoticeHours: 0, maxAdvanceDays: 365 };
  await availability.assertSlotAvailable(type, start, { ignoreBookingId: booking._id, force: by === 'admin' && force });

  let updated;
  try {
    updated = await Booking.findOneAndUpdate(
      { _id: booking._id, status: S.CONFIRMED, startAt: booking.startAt },
      {
        $set: { startAt: start, endAt: new Date(start.getTime() + booking.session.durationMinutes * 60_000), slots: slotDates(start.getTime(), booking.session.durationMinutes, booking.session.bufferMinutes, availability.STEP()), remindersQueued: pastReminderKeys(start, now) },
        $inc: { rescheduleCount: by === 'customer' ? 1 : 0 },
        $push: { history: history(S.CONFIRMED, `Rescheduled by ${by}`, actorId) },
      },
      { new: true },
    );
  } catch (err) {
    if (err?.code === 11000) throw slotTaken();
    throw err;
  }
  if (!updated) throw ApiError.conflict('This booking changed. Please reload.', { code: 'CONFLICT' });
  await cancelPendingEmails(updated._id, REMINDER_KINDS);
  await queueBookingEmails(updated, 'rescheduled');
  return updated;
}

// ------------------------------------------------------------------ admin edits
export async function setStatus(id, { status, note }, actorId) {
  const booking = await Booking.findById(id);
  if (!booking) throw ApiError.notFound('Booking not found');
  if (booking.status !== S.CONFIRMED) throw ApiError.conflict('Only confirmed sessions can be completed', { code: 'INVALID_TRANSITION' });
  if (booking.startAt > new Date()) throw ApiError.conflict('The session has not started yet', { code: 'NOT_STARTED' });
  const updated = await Booking.findOneAndUpdate({ _id: id, status: S.CONFIRMED }, { $set: { status }, $push: { history: history(status, note, actorId) } }, { new: true });
  if (!updated) throw ApiError.conflict('This booking changed. Please reload.', { code: 'CONFLICT' });
  return updated;
}

export async function updateBooking(id, { meetingLink, adminNote }) {
  const booking = await Booking.findById(id);
  if (!booking) throw ApiError.notFound('Booking not found');
  const linkChanged = meetingLink !== undefined && (meetingLink ?? undefined) !== booking.meetingLink;
  if (meetingLink !== undefined) booking.meetingLink = meetingLink ?? undefined;
  if (adminNote !== undefined) booking.adminNote = adminNote;
  await booking.save();
  if (linkChanged && booking.status === S.CONFIRMED) {
    await queueBookingEmails(booking, 'updated', { customerOnly: true, discriminator: `:${crypto.createHash('sha1').update(String(booking.meetingLink)).digest('hex').slice(0, 8)}` });
  }
  return booking;
}

// ------------------------------------------------------------------ background jobs (called by the worker every minute)
export async function expireUnpaidBookings(limit = 50) {
  const now = new Date();
  const due = await Booking.find({ status: S.PENDING_PAYMENT, expiresAt: trusted({ $lt: now }) }).select('_id').limit(limit).lean();
  let n = 0;
  for (const { _id } of due) {
    const r = await Booking.findOneAndUpdate(
      { _id, status: S.PENDING_PAYMENT, expiresAt: trusted({ $lt: now }) }, // atomic claim: one worker wins
      { $set: { status: S.EXPIRED, holdsSlot: false, cancelledBy: 'system', cancelReason: 'Payment window expired' }, $unset: { expiresAt: 1 }, $push: { history: history(S.EXPIRED, 'Payment window expired') } },
      { new: true },
    );
    if (r) n++;
  }
  return n;
}

/** Queues 24h / 1h reminders for the customer AND every admin. Safe to run repeatedly. */
export async function queueDueReminders(limit = 100) {
  const now = new Date();
  let queued = 0;
  for (const { kind, key, leadMs } of REMINDERS) {
    const due = await Booking.find({
      status: S.CONFIRMED,
      startAt: trusted({ $gt: now, $lte: new Date(now.getTime() + leadMs) }),
      remindersQueued: trusted({ $ne: key }),
    }).limit(limit);
    for (const b of due) {
      await queueBookingEmails(b, kind);
      await Booking.updateOne({ _id: b._id }, { $addToSet: { remindersQueued: key } });
      queued++;
    }
  }
  return queued;
}

// ------------------------------------------------------------------ reads
export async function listMine(userId, { page, limit, upcoming }) {
  const filter = { user: userId, ...(upcoming && { startAt: trusted({ $gte: new Date() }), status: trusted({ $in: [S.CONFIRMED, S.PENDING_PAYMENT] }) }) };
  const [items, total] = await Promise.all([
    Booking.find(filter).sort({ startAt: upcoming ? 1 : -1 }).skip(toSkip({ page, limit })).limit(limit),
    Booking.countDocuments(filter),
  ]);
  return { items: items.map(toCustomerBooking), total };
}

async function loadMine(userId, id) {
  const b = await Booking.findOne({ _id: id, user: userId });
  if (!b) throw ApiError.notFound('Booking not found');
  return b;
}
export const getMine = async (userId, id) => toCustomerBooking(await loadMine(userId, id));
export async function getMinePaymentParams(userId, id) {
  const params = checkoutParams(await loadMine(userId, id));
  if (!params) throw ApiError.conflict('This booking is not awaiting payment', { code: 'NOT_PAYABLE' });
  return params;
}
export async function slotsForMine(userId, id, dateStr) {
  const b = await loadMine(userId, id);
  const type = (await SessionType.findById(b.sessionType)) ?? { ...b.toObject().session, minNoticeHours: 0, maxAdvanceDays: 365 };
  const { timezone, slots } = await availability.getSlotsForDate(type, dateStr, { ignoreBookingId: b._id });
  return { timezone, slots: slots.map((ms) => new Date(ms).toISOString()) };
}

export async function listAdmin({ page, limit, scope, status, bookingNumber, from, to }) {
  const now = new Date();
  const filter = {};
  if (status) filter.status = status;
  if (bookingNumber) filter.bookingNumber = bookingNumber;
  if (scope === 'upcoming') Object.assign(filter, { startAt: trusted({ $gte: now }), ...(!status && { status: trusted({ $in: [S.CONFIRMED, S.PENDING_PAYMENT] }) }) });
  if (scope === 'past') filter.startAt = trusted({ $lt: now });
  if (from || to) filter.startAt = trusted({ ...(from && { $gte: from }), ...(to && { $lte: to }) });
  const [items, total] = await Promise.all([
    Booking.find(filter).populate('user', 'name email phone').sort({ startAt: scope === 'upcoming' ? 1 : -1 }).skip(toSkip({ page, limit })).limit(limit),
    Booking.countDocuments(filter),
  ]);
  return { items, total };
}

export async function getAdmin(id) {
  const b = await Booking.findById(id).populate('user', 'name email phone');
  if (!b) throw ApiError.notFound('Booking not found');
  return b;
}

export async function summary() {
  const tz = (await availability.getSettings()).timezone;
  const now = new Date();
  const today = utcToZoned(now, tz).date;
  const dayStart = zonedTimeToUtc(today, '00:00', tz);
  const dayEnd = zonedTimeToUtc(addDays(today, 1), '00:00', tz);
  const week = new Date(now.getTime() + 7 * 86_400_000);
  const since = new Date(now.getTime() - 30 * 86_400_000);
  const [todayCount, weekCount, pending, next, [rev]] = await Promise.all([
    Booking.countDocuments({ status: S.CONFIRMED, startAt: trusted({ $gte: dayStart, $lt: dayEnd }) }),
    Booking.countDocuments({ status: S.CONFIRMED, startAt: trusted({ $gte: now, $lt: week }) }),
    Booking.countDocuments({ status: S.PENDING_PAYMENT }),
    Booking.findOne({ status: S.CONFIRMED, startAt: trusted({ $gte: now }) }).sort({ startAt: 1 }).populate('user', 'name'),
    Booking.aggregate([{ $match: { 'payment.status': P.PAID, 'payment.paidAt': { $gte: since } } }, { $group: { _id: null, revenue: { $sum: '$pricing.amount' }, count: { $sum: 1 } } }]),
  ]);
  return { timezone: tz, today: todayCount, next7Days: weekCount, pendingPayment: pending, revenue30d: rev?.revenue ?? 0, paidBookings30d: rev?.count ?? 0, nextSession: next };
}
