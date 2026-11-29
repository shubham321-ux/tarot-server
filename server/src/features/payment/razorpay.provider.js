import crypto from 'node:crypto';
import env from '#config/env';
import logger from '#config/logger';
import ApiError from '#common/utils/ApiError';

const BASE = 'https://api.razorpay.com/v1';

export const isConfigured = () => Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
export const publicKeyId = () => env.RAZORPAY_KEY_ID;

async function call(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      Authorization: `Basic ${Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64')}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10_000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    logger.error({ status: res.status, razorpay: data?.error }, 'razorpay request failed');
    throw new ApiError(502, 'Payment provider error. Please try again.', { code: 'PAYMENT_PROVIDER_ERROR' });
  }
  return data;
}

export const createOrder = ({ amount, receipt, notes }) =>
  call('POST', '/orders', { amount, currency: env.CURRENCY, receipt, notes });

export const refund = (paymentId, { amount, notes } = {}) =>
  call('POST', `/payments/${encodeURIComponent(paymentId)}/refund`, { ...(amount && { amount }), speed: 'normal', notes });

const safeEqualHex = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
};

/** Checkout callback: HMAC_SHA256(order_id|payment_id, key_secret) */
export function verifyPaymentSignature({ orderId, paymentId, signature }) {
  const expected = crypto.createHmac('sha256', env.RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest('hex');
  return safeEqualHex(expected, signature);
}

/** Webhook: HMAC_SHA256(raw request body, webhook_secret) */
export function verifyWebhookSignature(rawBody, signature) {
  if (!env.RAZORPAY_WEBHOOK_SECRET || !rawBody) return false;
  const expected = crypto.createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest('hex');
  return safeEqualHex(expected, signature);
}
