import ApiError from '#common/utils/ApiError';

const reject = (message, code) => ApiError.badRequest(message, { code });

/** Returns the discount in paise or throws a readable error. Pure function: easy to unit test. */
export function evaluateCoupon(coupon, { subtotal, userUsageCount = 0, now = new Date() }) {
  if (!coupon || !coupon.isActive) throw reject('This coupon is not valid', 'COUPON_INVALID');
  if (coupon.startsAt && coupon.startsAt > now) throw reject('This coupon is not active yet', 'COUPON_NOT_STARTED');
  if (coupon.expiresAt && coupon.expiresAt < now) throw reject('This coupon has expired', 'COUPON_EXPIRED');
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) throw reject('This coupon has been fully redeemed', 'COUPON_EXHAUSTED');
  if (userUsageCount >= coupon.perUserLimit) throw reject('You have already used this coupon', 'COUPON_ALREADY_USED');
  if (subtotal < coupon.minOrder) {
    throw reject(`Add items worth ₹${((coupon.minOrder - subtotal) / 100).toFixed(2)} more to use this coupon`, 'COUPON_MIN_ORDER');
  }

  let discount = coupon.type === 'percent' ? Math.floor((subtotal * coupon.value) / 100) : coupon.value;
  if (coupon.type === 'percent' && coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  return Math.min(discount, subtotal); // never more than the cart value
}
