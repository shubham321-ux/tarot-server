import crypto from 'node:crypto';
import { REMINDERS } from '#features/booking/booking.constants';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateBookingNumber() {
  const d = new Date();
  const date = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  return `BK-${date}-${Array.from(crypto.randomBytes(6), (b) => ALPHABET[b % ALPHABET.length]).join('')}`;
}

/** Free, no-account video room with an unguessable name (Jitsi). Admin can override per booking or per session type. */
export const generateMeetingLink = () => `https://meet.jit.si/TarotCrystal-${crypto.randomBytes(9).toString('hex')}`;

export const history = (status, note, by) => ({ status, note, by, at: new Date() });

/** Reminders whose trigger time has already passed when a booking is confirmed must be skipped (not sent late). */
export const pastReminderKeys = (startAt, now = new Date()) =>
  REMINDERS.filter((r) => startAt.getTime() - now.getTime() <= r.leadMs).map((r) => r.key);

/** What the customer sees (no provider ids / admin notes). */
export function toCustomerBooking(b) {
  const o = b.toJSON ? b.toJSON() : b;
  const { providerOrderId, providerPaymentId, lastError, ...payment } = o.payment ?? {};
  const { adminNote, slots, holdsSlot, remindersQueued, ...rest } = o;
  return { ...rest, payment };
}
