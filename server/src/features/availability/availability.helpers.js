import { zonedTimeToUtc, weekdayOf } from '#common/utils/tz';

const MIN = 60_000;
export const DEFAULT_WEEKLY = Array.from({ length: 7 }, (_, day) => ({
  day,
  windows: day >= 1 && day <= 5 ? [{ start: '10:00', end: '18:00' }] : [], // Mon-Fri 10:00-18:00 until the owner edits it
}));

export const toMinutes = (hm) => {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
};

/** The slot "cells" a booking occupies (session + buffer) - these are what the unique index protects. */
export function slotDates(startMs, durationMinutes, bufferMinutes, stepMinutes) {
  const out = [];
  const end = startMs + (durationMinutes + bufferMinutes) * MIN;
  for (let t = startMs; t < end; t += stepMinutes * MIN) out.push(new Date(t));
  return out;
}

/**
 * Pure function: every bookable start time (ms) on one calendar day (in the business time zone).
 * occupied: Set of ms (cells already taken)   timeOff: [{start,end}] in ms
 */
export function generateSlots({
  weekly, timezone, dateStr, durationMinutes, bufferMinutes = 0, stepMinutes,
  minNoticeHours = 0, maxAdvanceDays = 60, now = new Date(), occupied = new Set(), timeOff = [],
}) {
  const windows = weekly.find((w) => w.day === weekdayOf(dateStr))?.windows ?? [];
  const earliest = now.getTime() + minNoticeHours * 3_600_000;
  const latest = now.getTime() + maxAdvanceDays * 86_400_000;
  const step = stepMinutes * MIN;
  const duration = durationMinutes * MIN;
  const buffer = bufferMinutes * MIN;
  const out = [];

  for (const { start, end } of windows) {
    const wStart = zonedTimeToUtc(dateStr, start, timezone).getTime();
    const wEnd = zonedTimeToUtc(dateStr, end, timezone).getTime();
    for (let t = wStart; t + duration <= wEnd; t += step) {
      if (t < earliest || t > latest) continue;
      const sessionEnd = t + duration;
      if (timeOff.some((r) => r.start < sessionEnd && r.end > t)) continue;
      let free = true;
      for (let k = t; k < sessionEnd + buffer; k += step) if (occupied.has(k)) { free = false; break; }
      if (free) out.push(t);
    }
  }
  return out;
}

/** Returns an error message or null. */
export function validateWeekly(weekly, stepMinutes) {
  if (!Array.isArray(weekly) || weekly.length !== 7) return 'Provide all 7 days';
  const days = new Set();
  for (const d of weekly) {
    if (days.has(d.day)) return 'Duplicate day';
    days.add(d.day);
    let prevEnd = -1;
    const sorted = [...d.windows].sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
    for (const w of sorted) {
      const s = toMinutes(w.start);
      const e = toMinutes(w.end);
      if (s >= e) return `Start must be before end (${w.start}-${w.end})`;
      if (s % stepMinutes || e % stepMinutes) return `Times must be multiples of ${stepMinutes} minutes (${w.start}-${w.end})`;
      if (s < prevEnd) return 'Time windows on the same day cannot overlap';
      prevEnd = e;
    }
  }
  return null;
}
