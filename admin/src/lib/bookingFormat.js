// Time-zone helpers for the booking screens (the schedule lives in the BUSINESS time zone, set in Availability).
export const BOOKING_TONE = {
  pending_payment: 'warning', confirmed: 'success', completed: 'info', cancelled: 'danger', expired: 'neutral', no_show: 'danger',
  none: 'neutral', pending: 'warning', paid: 'success', failed: 'danger', refund_pending: 'warning', refunded: 'info',
  sent: 'success', skipped: 'neutral', sending: 'info',
};
export const MODE_LABEL = { online: 'Online', in_person: 'In person', phone: 'Phone' };

const dtf = new Map();
const parts = (date, tz) => {
  if (!dtf.has(tz)) dtf.set(tz, new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  return Object.fromEntries(dtf.get(tz).formatToParts(date).map((p) => [p.type, p.value]));
};
const offset = (date, tz) => {
  const p = parts(date, tz);
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - Math.floor(date.getTime() / 1000) * 1000;
};

/** "2026-12-03" + "16:00" in tz -> ISO UTC string */
export function zonedToUtcIso(dateStr, timeStr, tz) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [h, mi] = timeStr.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, h, mi);
  const first = guess - offset(new Date(guess), tz);
  return new Date(guess - offset(new Date(first), tz)).toISOString();
}
export const addDaysStr = (dateStr, n) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
export const todayIn = (tz) => { const p = parts(new Date(), tz); return `${p.year}-${p.month}-${p.day}`; };
export const fmtWhen = (d, tz) => (d ? new Intl.DateTimeFormat('en-IN', { timeZone: tz, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(d)) : '—');
export const fmtTime = (d, tz) => new Intl.DateTimeFormat('en-IN', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(d));
export const fromNow = (d) => {
  const mins = Math.round((new Date(d) - Date.now()) / 60000);
  const abs = Math.abs(mins);
  const txt = abs < 60 ? `${abs} min` : abs < 2880 ? `${Math.round(abs / 60)} h` : `${Math.round(abs / 1440)} days`;
  return mins >= 0 ? `in ${txt}` : `${txt} ago`;
};
