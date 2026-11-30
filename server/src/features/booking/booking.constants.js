export const BOOKING_STATUS = Object.freeze({
  PENDING_PAYMENT: 'pending_payment', CONFIRMED: 'confirmed', COMPLETED: 'completed',
  CANCELLED: 'cancelled', EXPIRED: 'expired', NO_SHOW: 'no_show',
});
export const HOLDING_STATUSES = [BOOKING_STATUS.PENDING_PAYMENT, BOOKING_STATUS.CONFIRMED]; // statuses that block the calendar
export const BOOKING_PAYMENT = Object.freeze({
  NONE: 'none', PENDING: 'pending', PAID: 'paid', FAILED: 'failed', REFUND_PENDING: 'refund_pending', REFUNDED: 'refunded',
});
export const SESSION_MODES = ['online', 'in_person', 'phone'];
/** Reminders: sent when the session is this close. Add another line to add another reminder. */
export const REMINDERS = [
  { kind: 'reminder_24h', key: '24h', leadMs: 24 * 3_600_000 },
  { kind: 'reminder_1h', key: '1h', leadMs: 3_600_000 },
];
export const EMAIL_KINDS = ['confirmed', 'reminder_24h', 'reminder_1h', 'cancelled', 'rescheduled', 'updated'];
