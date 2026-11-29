import crypto from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I confusion

export function generateOrderNumber() {
  const d = new Date();
  const date = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  const rand = Array.from(crypto.randomBytes(6), (b) => ALPHABET[b % ALPHABET.length]).join('');
  return `TC-${date}-${rand}`;
}

export const history = (status, note, by) => ({ status, note, by, at: new Date() });

/** What the customer sees: no internal payment ids. */
export function toCustomerOrder(order) {
  const o = order.toJSON ? order.toJSON() : order;
  const { providerOrderId, providerPaymentId, lastError, ...payment } = o.payment ?? {};
  return { ...o, payment };
}
