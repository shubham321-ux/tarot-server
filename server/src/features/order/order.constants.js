export const ORDER_STATUS = Object.freeze({
  PENDING_PAYMENT: 'pending_payment', PLACED: 'placed', CONFIRMED: 'confirmed', PROCESSING: 'processing',
  SHIPPED: 'shipped', DELIVERED: 'delivered', CANCELLED: 'cancelled', EXPIRED: 'expired', RETURNED: 'returned',
});
export const PAYMENT_STATUS = Object.freeze({
  PENDING: 'pending', PAID: 'paid', FAILED: 'failed', COD_PENDING: 'cod_pending',
  REFUND_PENDING: 'refund_pending', REFUNDED: 'refunded',
});
export const PAYMENT_METHODS = ['razorpay', 'cod'];

const S = ORDER_STATUS;
/** Allowed admin transitions. Payment moves pending_payment -> placed; cancel/expire are handled separately. */
export const TRANSITIONS = {
  [S.PENDING_PAYMENT]: [S.CANCELLED, S.EXPIRED],
  [S.PLACED]: [S.CONFIRMED, S.CANCELLED],
  [S.CONFIRMED]: [S.PROCESSING, S.CANCELLED],
  [S.PROCESSING]: [S.SHIPPED, S.CANCELLED],
  [S.SHIPPED]: [S.DELIVERED],
  [S.DELIVERED]: [S.RETURNED],
  [S.CANCELLED]: [], [S.EXPIRED]: [], [S.RETURNED]: [],
};
export const CUSTOMER_CANCELLABLE = [S.PENDING_PAYMENT, S.PLACED, S.CONFIRMED];
