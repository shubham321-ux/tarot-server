import Order from '#features/order/order.model';
import { ORDER_STATUS, PAYMENT_STATUS, PAYMENT_METHODS } from '#features/order/order.constants';
import { doc, object, oid, date, str, optStr, int, paise, arrayOf, enumOf, nullable } from '#common/db/schemaHelpers';

export default {
  Model: Order,
  jsonSchema: doc(
    {
      orderNumber: { bsonType: 'string', pattern: '^TC-[0-9]{8}-[A-HJ-NP-Z2-9]{6}$' },
      user: oid,
      idempotencyKey: optStr(80),
      items: arrayOf(
        object(
          { product: oid, name: str(140, 1), slug: optStr(140), sku: optStr(40), image: optStr(1000), unitPrice: paise, quantity: int(1, 99), lineTotal: paise },
          ['product', 'name', 'unitPrice', 'quantity', 'lineTotal'],
        ),
        { minItems: 1, maxItems: 50 },
      ),
      shippingAddress: object(
        {
          fullName: str(80, 1), phone: str(20, 1), line1: str(150, 1), line2: optStr(150), landmark: optStr(100),
          city: str(60, 1), state: str(60, 1), postalCode: str(10, 1), country: optStr(2),
        },
        ['fullName', 'phone', 'line1', 'city', 'state', 'postalCode'],
      ),
      pricing: object(
        { subtotal: paise, discount: paise, shipping: paise, tax: paise, total: paise, currency: str(3, 3) },
        ['subtotal', 'discount', 'shipping', 'tax', 'total'],
      ),
      coupon: object({ code: str(30, 1), discount: paise }),
      payment: object(
        {
          method: enumOf(PAYMENT_METHODS),
          status: enumOf(Object.values(PAYMENT_STATUS)),
          provider: optStr(30),
          providerOrderId: optStr(80),
          providerPaymentId: optStr(80),
          paidAt: date,
          refundId: optStr(80),
          refundedAt: date,
          refundedAmount: paise,
          lastError: optStr(300),
        },
        ['method', 'status'],
      ),
      status: enumOf(Object.values(ORDER_STATUS)),
      statusHistory: arrayOf(
        object({ status: str(30), note: optStr(500), by: nullable(oid), at: date }, ['status']),
        { maxItems: 100 },
      ),
      shipment: object({ carrier: optStr(60), trackingNumber: optStr(60), trackingUrl: optStr(300), shippedAt: date, deliveredAt: date }),
      expiresAt: date,
      cancelReason: optStr(500),
      customerNote: optStr(300),
    },
    ['orderNumber', 'user', 'items', 'shippingAddress', 'pricing', 'payment', 'status'],
  ),
  // Tamper-proofing: the money must add up, otherwise the database refuses the order.
  //   total = subtotal - discount + shipping + tax     and     subtotal = sum(lineTotal) = sum(unitPrice * quantity)
  expr: {
    $and: [
      { $eq: ['$pricing.total', { $add: [{ $subtract: ['$pricing.subtotal', '$pricing.discount'] }, '$pricing.shipping', '$pricing.tax'] }] },
      { $eq: ['$pricing.subtotal', { $sum: '$items.lineTotal' }] },
      { $eq: [{ $sum: '$items.lineTotal' }, { $sum: { $map: { input: '$items', in: { $multiply: ['$$this.unitPrice', '$$this.quantity'] } } } }] },
    ],
  },
};
