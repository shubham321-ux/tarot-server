import mongoose from 'mongoose';
import '#features/product/product.model';
import { ORDER_STATUS, PAYMENT_STATUS, PAYMENT_METHODS } from '#features/order/order.constants';

const money = { type: Number, required: true, min: 0 };

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    idempotencyKey: { type: String, maxlength: 80 },

    // Snapshots: later price/name/address edits never change a placed order.
    items: [
      {
        _id: false,
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        name: { type: String, required: true },
        slug: String,
        sku: String,
        image: String,
        unitPrice: money,
        quantity: { type: Number, required: true, min: 1 },
        lineTotal: money,
      },
    ],
    shippingAddress: {
      fullName: String, phone: String, line1: String, line2: String, landmark: String,
      city: String, state: String, postalCode: String, country: String,
    },
    pricing: { subtotal: money, discount: money, shipping: money, tax: money, total: money, currency: { type: String, default: 'INR' } },
    coupon: { code: String, discount: Number },

    payment: {
      method: { type: String, enum: PAYMENT_METHODS, required: true },
      status: { type: String, enum: Object.values(PAYMENT_STATUS), default: PAYMENT_STATUS.PENDING },
      provider: String,
      providerOrderId: String,
      providerPaymentId: String,
      paidAt: Date,
      refundId: String,
      refundedAt: Date,
      refundedAmount: Number,
      lastError: String,
    },

    status: { type: String, enum: Object.values(ORDER_STATUS), required: true },
    statusHistory: [{ _id: false, status: String, note: String, by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, at: { type: Date, default: Date.now } }],
    shipment: { carrier: String, trackingNumber: String, trackingUrl: String, shippedAt: Date, deliveredAt: Date },
    expiresAt: Date, // pending online-payment orders are auto-expired and their stock released
    cancelReason: String,
    customerNote: { type: String, maxlength: 300 },
  },
  { timestamps: true },
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ 'payment.providerOrderId': 1 }, { sparse: true });
orderSchema.index({ 'payment.providerPaymentId': 1 }, { sparse: true });
orderSchema.index({ status: 1, expiresAt: 1 });
orderSchema.index({ user: 1, 'items.product': 1, status: 1 }); // review eligibility
orderSchema.index({ user: 1, idempotencyKey: 1 }, { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } });

export default mongoose.models.Order || mongoose.model('Order', orderSchema);
