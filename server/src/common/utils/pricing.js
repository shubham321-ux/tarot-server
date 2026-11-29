import env from '#config/env';

/** All amounts are integers in paise. No floating point money anywhere. */
export function computeTotals({ subtotal, discount = 0 }) {
  const taxable = Math.max(subtotal - discount, 0);
  const shipping = subtotal === 0 || taxable >= env.FREE_SHIPPING_THRESHOLD_PAISE ? 0 : env.SHIPPING_FLAT_PAISE;
  const tax = env.TAX_PERCENT > 0 ? Math.round((taxable * env.TAX_PERCENT) / 100) : 0;
  return { subtotal, discount, shipping, tax, total: taxable + shipping + tax, currency: env.CURRENCY };
}
