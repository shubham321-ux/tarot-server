// Time-zone helpers using only Intl (no extra dependency). All stored times are UTC Dates;
// "business" times like 10:00 are converted with these functions.
const cache = new Map();
const fmt = (tz) => {
  if (!cache.has(tz)) {
    cache.set(tz, new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  }
  return cache.get(tz);
};

export function isValidTimeZone(tz) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return typeof tz === 'string' && tz.length > 0;
  } catch {
    return false;
  }
}

const partsOf = (date, tz) => Object.fromEntries(fmt(tz).formatToParts(date).map((p) => [p.type, p.value]));

/** Offset (ms) of `tz` from UTC at the given instant. */
export function tzOffsetMs(date, tz) {
  const p = partsOf(date, tz);
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** "2026-12-03" + "16:00" in `tz`  ->  the UTC Date. Handles DST changes with a second pass. */
export function zonedTimeToUtc(dateStr, timeStr, tz) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [h, mi] = timeStr.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, h, mi);
  const first = guess - tzOffsetMs(new Date(guess), tz);
  return new Date(guess - tzOffsetMs(new Date(first), tz));
}

/** UTC Date -> { date: 'YYYY-MM-DD', time: 'HH:mm', weekday: 0-6 (Sun=0) } as seen in `tz`. */
export function utcToZoned(date, tz) {
  const p = partsOf(date, tz);
  const dateStr = `${p.year}-${p.month}-${p.day}`;
  return { date: dateStr, time: `${String(+p.hour % 24).padStart(2, '0')}:${p.minute}`, weekday: weekdayOf(dateStr) };
}

/** Day of week of a calendar date (independent of any time zone). */
export const weekdayOf = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};

export const addDays = (dateStr, n) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

export const daysInMonth = (monthStr) => {
  const [y, m] = monthStr.split('-').map(Number);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: count }, (_, i) => `${monthStr}-${String(i + 1).padStart(2, '0')}`);
};

export const isRealDate = (dateStr) => /^\d{4}-\d{2}-\d{2}$/.test(dateStr) && new Date(`${dateStr}T00:00:00Z`).toISOString().slice(0, 10) === dateStr;

export const formatInTz = (date, tz, options = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }) =>
  new Intl.DateTimeFormat('en-IN', { timeZone: tz, ...options }).format(date);
