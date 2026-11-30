import mongoose from 'mongoose';
import env from '#config/env';
import ApiError from '#common/utils/ApiError';
import { addDays, daysInMonth, utcToZoned, zonedTimeToUtc } from '#common/utils/tz';
import { BookingSettings, TimeOff } from '#features/availability/availability.model';
import Booking from '#features/booking/booking.model';
import { DEFAULT_WEEKLY, generateSlots, slotDates, validateWeekly } from '#features/availability/availability.helpers';

const trusted = mongoose.trusted;
export const STEP = () => env.SLOT_STEP_MINUTES;

export async function getSettings() {
  const doc = await BookingSettings.findOneAndUpdate(
    { key: 'default' },
    { $setOnInsert: { timezone: env.BUSINESS_TIMEZONE, weekly: DEFAULT_WEEKLY } },
    { upsert: true, new: true },
  );
  return doc;
}

export async function updateSettings({ timezone, weekly }, actor) {
  if (weekly) {
    const error = validateWeekly(weekly, STEP());
    if (error) throw ApiError.badRequest(error, { code: 'INVALID_SCHEDULE' });
  }
  const set = { updatedBy: actor.user._id, ...(timezone && { timezone }), ...(weekly && { weekly: [...weekly].sort((a, b) => a.day - b.day) }) };
  await getSettings();
  return BookingSettings.findOneAndUpdate({ key: 'default' }, { $set: set }, { new: true });
}

// ------------------------------------------------------------------ time off
export const listTimeOff = () => TimeOff.find({ endAt: trusted({ $gt: new Date() }) }).sort({ startAt: 1 });

export async function createTimeOff({ startAt, endAt, reason }, actor) {
  return TimeOff.create({ startAt, endAt, reason, createdBy: actor.user._id });
}
export async function deleteTimeOff(id) {
  const t = await TimeOff.findByIdAndDelete(id);
  if (!t) throw ApiError.notFound('Time off not found');
}

// ------------------------------------------------------------------ slots
async function loadContext(rangeStart, rangeEnd, ignoreBookingId) {
  const [settings, timeOff, booked] = await Promise.all([
    getSettings(),
    TimeOff.find({ startAt: trusted({ $lt: rangeEnd }), endAt: trusted({ $gt: rangeStart }) }).lean(),
    Booking.find({
      holdsSlot: true,
      slots: trusted({ $gte: rangeStart, $lt: rangeEnd }),
      ...(ignoreBookingId && { _id: trusted({ $ne: ignoreBookingId }) }),
    }).select('slots').lean(),
  ]);
  const occupied = new Set();
  booked.forEach((b) => b.slots.forEach((s) => occupied.add(new Date(s).getTime())));
  return { settings, timeOff: timeOff.map((r) => ({ start: r.startAt.getTime(), end: r.endAt.getTime() })), occupied };
}

const slotOptions = (type, ctx, dateStr) => ({
  weekly: ctx.settings.weekly, timezone: ctx.settings.timezone, dateStr, stepMinutes: STEP(),
  durationMinutes: type.durationMinutes, bufferMinutes: type.bufferMinutes, minNoticeHours: type.minNoticeHours, maxAdvanceDays: type.maxAdvanceDays,
  occupied: ctx.occupied, timeOff: ctx.timeOff,
});

/** Bookable start times (UTC ms) on one day. */
export async function getSlotsForDate(type, dateStr, { ignoreBookingId } = {}) {
  const tz = (await getSettings()).timezone;
  const from = new Date(zonedTimeToUtc(addDays(dateStr, -1), '00:00', tz));
  const to = new Date(zonedTimeToUtc(addDays(dateStr, 2), '00:00', tz));
  const ctx = await loadContext(from, to, ignoreBookingId);
  return { timezone: ctx.settings.timezone, slots: generateSlots(slotOptions(type, ctx, dateStr)) };
}

/** Days of a month that have at least one bookable slot. */
export async function getAvailableDays(type, monthStr) {
  const days = daysInMonth(monthStr);
  const tz = (await getSettings()).timezone;
  const ctx = await loadContext(zonedTimeToUtc(addDays(days[0], -1), '00:00', tz), zonedTimeToUtc(addDays(days.at(-1), 2), '00:00', tz));
  return { timezone: ctx.settings.timezone, days: days.filter((d) => generateSlots(slotOptions(type, ctx, d)).length > 0) };
}

/**
 * Throws 409 unless `start` is a genuinely bookable time. `force` (admin only) skips opening hours / notice rules
 * but still refuses to overlap another booking.
 */
export async function assertSlotAvailable(type, start, { ignoreBookingId, force = false, now = new Date() } = {}) {
  if (!(start instanceof Date) || Number.isNaN(start.getTime())) throw ApiError.badRequest('Invalid date/time');
  if (start <= now) throw ApiError.conflict('That time has already passed', { code: 'SLOT_UNAVAILABLE' });
  const unavailable = () => ApiError.conflict('That time is no longer available. Please pick another slot.', { code: 'SLOT_UNAVAILABLE' });

  if (force) {
    const from = new Date(start.getTime() - 86_400_000);
    const to = new Date(start.getTime() + 2 * 86_400_000);
    const ctx = await loadContext(from, to, ignoreBookingId);
    if (slotDates(start.getTime(), type.durationMinutes, type.bufferMinutes, STEP()).some((d) => ctx.occupied.has(d.getTime()))) throw unavailable();
    return;
  }
  const tz = (await getSettings()).timezone;
  const { slots } = await getSlotsForDate(type, utcToZoned(start, tz).date, { ignoreBookingId });
  if (!slots.includes(start.getTime())) throw unavailable();
}
