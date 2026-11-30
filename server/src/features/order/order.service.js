import mongoose from 'mongoose';
import env from '#config/env';
import logger from '#config/logger';
import ApiError from '#common/utils/ApiError';
import { computeTotals } from '#common/utils/pricing';
import { toSkip } from '#common/utils/pagination';
import Order from '#features/order/order.model';
import Cart from '#features/cart/cart.model';
import Address from '#features/address/address.model';
import Product from '#features/product/product.model';
import * as couponService from '#features/coupon/coupon.service';
import * as razorpay from '#features/payment/razorpay.provider';
import { generateOrderNumber, history, toCustomerOrder } from '#features/order/order.helpers';
import { ORDER_STATUS as S, PAYMENT_STATUS as P, TRANSITIONS, CUSTOMER_CANCELLABLE } from '#features/order/order.constants';

const trusted = mongoose.trusted;

// ------------------------------------------------------------------ helpers
export function checkoutParams(order) {
  if (order.payment.method !== 'razorpay' || order.status !== S.PENDING_PAYMENT || !order.payment.providerOrderId) return null;
  if (order.expiresAt && order.expiresAt < new Date()) return null;
  return {
    provider: 'razorpay',
    keyId: razorpay.publicKeyId(),
    razorpayOrderId: order.payment.providerOrderId,
    amount: order.pricing.total,
    currency: order.pricing.currency,
    expiresAt: order.expiresAt,
  };
}

async function releaseInventory(order) {
  await Product.bulkWrite(order.items.map((i) => ({ updateOne: { filter: { _id: i.product }, update: { $inc: { stock: i.quantity } } } })));
  if (order.coupon?.code) await couponService.releaseUsage(order.coupon.code);
}

async function removeFromCart(userId, items) {
  await Cart.updateOne({ user: userId }, { $pull: { items: { product: { $in: items.map((i) => i.product) } } } });
}

// ------------------------------------------------------------------ checkout
export async function createOrder(user, input, idempotencyKey) {
  if (idempotencyKey) {
    const existing = await Order.findOne({ user: user._id, idempotencyKey });
    if (existing) return { order: toCustomerOrder(existing), payment: checkoutParams(existing), replayed: true };
  }
  if (input.paymentMethod === 'cod' && !env.COD_ENABLED) throw ApiError.badRequest('Cash on delivery is not available', { code: 'COD_DISABLED' });
  if (input.paymentMethod === 'razorpay' && !razorpay.isConfigured()) throw new ApiError(503, 'Online payments are not available right now', { code: 'PAYMENTS_UNAVAILABLE' });

  const [cart, address] = await Promise.all([
    Cart.findOne({ user: user._id }),
    Address.findOne({ _id: input.addressId, user: user._id }),
  ]);
  if (!cart?.items.length) throw ApiError.badRequest('Your cart is empty', { code: 'CART_EMPTY' });
  if (!address) throw ApiError.badRequest('Choose a valid delivery address', { code: 'INVALID_ADDRESS' });

  // Prices, names and availability come from the DB, never from the client.
  const products = await Product.find({ _id: trusted({ $in: cart.items.map((i) => i.product) }), isActive: true, deletedAt: null });
  const byId = new Map(products.map((p) => [p.id, p]));
  const lines = cart.items.map((item) => {
    const p = byId.get(String(item.product));
    if (!p) throw ApiError.conflict('An item in your cart is no longer available. Please review your cart.', { code: 'PRODUCT_UNAVAILABLE' });
    if (p.stock < item.quantity) throw ApiError.conflict(`Only ${p.stock} of "${p.name}" left`, { code: 'INSUFFICIENT_STOCK', details: { productId: p.id, stockLeft: p.stock } });
    return {
      product: p._id, name: p.name, slug: p.slug, sku: p.sku, image: p.images?.[0]?.url,
      unitPrice: p.price, quantity: item.quantity, lineTotal: p.price * item.quantity,
    };
  });

  const subtotal = lines.reduce((n, l) => n + l.lineTotal, 0);
  let coupon = null;
  let discount = 0;
  if (input.couponCode) ({ coupon, discount } = await couponService.validateForUser(input.couponCode, user._id, subtotal));
  const pricing = computeTotals({ subtotal, discount });

  if (input.paymentMethod === 'cod' && pricing.total > env.COD_MAX_PAISE) {
    throw ApiError.badRequest(`Cash on delivery is available up to ₹${env.COD_MAX_PAISE / 100}. Please pay online.`, { code: 'COD_LIMIT' });
  }
  if (input.paymentMethod === 'razorpay' && pricing.total < 100) throw ApiError.badRequest('Order total is too low for online payment', { code: 'AMOUNT_TOO_LOW' });

  // ---- reserve inventory atomically (conditional decrement: stock can never go negative) ----
  const reserved = [];
  let couponReserved = false;
  const rollback = async () => {
    if (reserved.length) await Product.bulkWrite(reserved.map((l) => ({ updateOne: { filter: { _id: l.product }, update: { $inc: { stock: l.quantity } } } })));
    if (couponReserved) await couponService.releaseUsage(coupon.code);
  };

  let order;
  try {
    for (const l of lines) {
      const r = await Product.updateOne({ _id: l.product, stock: trusted({ $gte: l.quantity }) }, { $inc: { stock: -l.quantity } });
      if (r.modifiedCount !== 1) throw ApiError.conflict(`"${l.name}" just went out of stock`, { code: 'INSUFFICIENT_STOCK' });
      reserved.push(l);
    }
    if (coupon) {
      if (!(await couponService.reserveUsage(coupon))) throw ApiError.badRequest('This coupon has been fully redeemed', { code: 'COUPON_EXHAUSTED' });
      couponReserved = true;
    }

    const online = input.paymentMethod === 'razorpay';
    const base = {
      user: user._id,
      idempotencyKey,
      items: lines,
      shippingAddress: Object.fromEntries(['fullName', 'phone', 'line1', 'line2', 'landmark', 'city', 'state', 'postalCode', 'country'].map((k) => [k, address[k]])),
      pricing,
      ...(coupon && { coupon: { code: coupon.code, discount } }),
      payment: { method: input.paymentMethod, provider: online ? 'razorpay' : undefined, status: online ? P.PENDING : P.COD_PENDING },
      status: online ? S.PENDING_PAYMENT : S.PLACED,
      statusHistory: [history(online ? S.PENDING_PAYMENT : S.PLACED, online ? 'Awaiting payment' : 'Order placed (cash on delivery)')],
      expiresAt: online ? new Date(Date.now() + env.ORDER_PAYMENT_WINDOW_MINUTES * 60_000) : undefined,
      customerNote: input.note,
    };

    for (let attempt = 0; ; attempt++) {
      try {
        order = await Order.create({ ...base, orderNumber: generateOrderNumber() });
        break;
      } catch (err) {
        if (err?.code !== 11000) throw err;
        if (err.keyPattern?.idempotencyKey) { // double-click race: the other request won
          await rollback();
          reserved.length = 0;
          couponReserved = false;
          const winner = await Order.findOne({ user: user._id, idempotencyKey });
          return { order: toCustomerOrder(winner), payment: checkoutParams(winner), replayed: true };
        }
        if (attempt >= 3) throw err; // orderNumber collision: retry with a new number
      }
    }
  } catch (err) {
    await rollback();
    throw err;
  }

  if (input.paymentMethod === 'razorpay') {
    try {
      const rp = await razorpay.createOrder({ amount: order.pricing.total, receipt: order.orderNumber, notes: { orderId: order.id } });
      order.payment.providerOrderId = rp.id;
      await order.save();
    } catch (err) {
      await cancelOrder(order.id, { by: null, reason: 'Payment initiation failed', allowed: [S.PENDING_PAYMENT] }).catch(() => {});
      throw err;
    }
  } else {
    await removeFromCart(user._id, order.items);
  }
  return { order: toCustomerOrder(order), payment: checkoutParams(order) };
}

// ------------------------------------------------------------------ cancel / expire / refund
async function transition(orderId, from, set, entry, unset = {}) {
  return Order.findOneAndUpdate(
    { _id: orderId, status: trusted({ $in: from }) },
    { $set: set, $unset: { expiresAt: 1, ...unset }, $push: { statusHistory: entry } },
    { new: true },
  );
}

export async function cancelOrder(orderId, { by, reason, allowed, status = S.CANCELLED }) {
  const order = await transition(orderId, allowed, { status, cancelReason: reason }, history(status, reason, by));
  if (!order) throw ApiError.conflict('This order can no longer be cancelled', { code: 'INVALID_TRANSITION' });
  await releaseInventory(order);
  if (order.payment.status === P.PAID && order.payment.method === 'razorpay') return issueRefund(order, reason);
  return order;
}

async function issueRefund(order, reason) {
  if (!order.payment.providerPaymentId) return order;
  try {
    const r = await razorpay.refund(order.payment.providerPaymentId, {
      amount: order.pricing.total,
      notes: { orderNumber: order.orderNumber, reason: (reason ?? '').slice(0, 100) },
    });
    const processed = r.status === 'processed';
    return await Order.findByIdAndUpdate(
      order._id,
      { $set: { 'payment.status': processed ? P.REFUNDED : P.REFUND_PENDING, 'payment.refundId': r.id, 'payment.refundedAmount': r.amount, ...(processed && { 'payment.refundedAt': new Date() }) } },
      { new: true },
    );
  } catch (err) {
    logger.error({ err, orderId: order.id }, 'refund failed');
    return Order.findByIdAndUpdate(order._id, { $set: { 'payment.status': P.REFUND_PENDING, 'payment.lastError': 'Refund failed. Retry from the admin panel.' } }, { new: true });
  }
}

export async function refundOrder(id, reason) {
  const order = await Order.findById(id);
  if (!order) throw ApiError.notFound('Order not found');
  const ok = order.payment.method === 'razorpay' && [P.PAID, P.REFUND_PENDING].includes(order.payment.status) && !order.payment.refundId;
  if (!ok) throw ApiError.conflict('This order has no refundable payment', { code: 'NOT_REFUNDABLE' });
  return issueRefund(order, reason);
}

/** Sweeper: releases stock held by online orders that were never paid. Safe to run in every worker. */
export async function expirePendingOrders(limit = 50) {
  const now = new Date();
  const due = await Order.find({ status: S.PENDING_PAYMENT, expiresAt: trusted({ $lt: now }) }).select('_id').limit(limit).lean();
  let expired = 0;
  for (const { _id } of due) {
    const order = await Order.findOneAndUpdate(
      { _id, status: S.PENDING_PAYMENT, expiresAt: trusted({ $lt: now }) }, // atomic claim: only one worker wins
      { $set: { status: S.EXPIRED, cancelReason: 'Payment window expired' }, $unset: { expiresAt: 1 }, $push: { statusHistory: history(S.EXPIRED, 'Payment window expired') } },
      { new: true },
    );
    if (order) {
      await releaseInventory(order);
      expired++;
    }
  }
  return expired;
}

// ------------------------------------------------------------------ payment results
export async function markOrderPaid({ providerOrderId, paymentId, amount }) {
  const order = await Order.findOne({ 'payment.providerOrderId': providerOrderId });
  if (!order) {
    logger.warn({ providerOrderId }, 'payment for unknown order');
    return null;
  }
  if (amount !== undefined && amount !== order.pricing.total) {
    logger.error({ orderId: order.id, amount, expected: order.pricing.total }, 'payment amount mismatch');
    await Order.updateOne({ _id: order._id }, { $set: { 'payment.lastError': 'Amount mismatch - review manually' } });
    return order;
  }
  if ([P.PAID, P.REFUND_PENDING, P.REFUNDED].includes(order.payment.status)) return order; // idempotent (webhook + callback both arrive)

  const paid = { 'payment.status': P.PAID, 'payment.providerPaymentId': paymentId, 'payment.paidAt': new Date() };
  const placed = await Order.findOneAndUpdate(
    { _id: order._id, status: S.PENDING_PAYMENT },
    { $set: { ...paid, status: S.PLACED }, $unset: { expiresAt: 1, 'payment.lastError': 1 }, $push: { statusHistory: history(S.PLACED, 'Payment received') } },
    { new: true },
  );
  if (placed) {
    await removeFromCart(placed.user, placed.items);
    return placed;
  }

  // The webhook and the browser callback can arrive at the same moment: if the other one already processed it, we are done (won the race).
  const current = await Order.findById(order._id);
  if ([P.PAID, P.REFUND_PENDING, P.REFUNDED].includes(current.payment.status)) return current;

  // Money arrived for an order we already closed (expired/cancelled, stock released) -> give it back.
  logger.warn({ orderId: order.id, status: order.status }, 'late payment on closed order, refunding');
  await Order.updateOne({ _id: order._id }, { $set: paid });
  return issueRefund(await Order.findById(order._id), 'Order was closed before payment arrived');
}

export const recordPaymentFailure = (providerOrderId, message) =>
  Order.updateOne(
    { 'payment.providerOrderId': providerOrderId, status: S.PENDING_PAYMENT },
    { $set: { 'payment.lastError': String(message ?? 'Payment failed').slice(0, 200) } }, // order stays open so the customer can retry
  );

export const recordRefundProcessed = ({ paymentId, refundId, amount }) =>
  Order.updateOne(
    { 'payment.providerPaymentId': paymentId },
    { $set: { 'payment.status': P.REFUNDED, 'payment.refundId': refundId, 'payment.refundedAmount': amount, 'payment.refundedAt': new Date() } },
  );

// ------------------------------------------------------------------ customer reads
export async function listMine(userId, { page, limit }) {
  const [items, total] = await Promise.all([
    Order.find({ user: userId }).sort({ createdAt: -1 }).skip(toSkip({ page, limit })).limit(limit),
    Order.countDocuments({ user: userId }),
  ]);
  return { items: items.map(toCustomerOrder), total };
}

async function loadMine(userId, id) {
  const order = await Order.findOne({ _id: id, user: userId }); // scoped to owner (no IDOR)
  if (!order) throw ApiError.notFound('Order not found');
  return order;
}
export const getMine = async (userId, id) => toCustomerOrder(await loadMine(userId, id));

export async function getMinePaymentParams(userId, id) {
  const params = checkoutParams(await loadMine(userId, id));
  if (!params) throw ApiError.conflict('This order is not awaiting payment', { code: 'NOT_PAYABLE' });
  return params;
}

export async function cancelMine(userId, id, reason) {
  const order = await loadMine(userId, id);
  return toCustomerOrder(await cancelOrder(order.id, { by: userId, reason, allowed: CUSTOMER_CANCELLABLE }));
}

// ------------------------------------------------------------------ admin
export async function listAdmin({ page, limit, status, paymentStatus, orderNumber, from, to }) {
  const filter = {};
  if (status) filter.status = status;
  if (paymentStatus) filter['payment.status'] = paymentStatus;
  if (orderNumber) filter.orderNumber = orderNumber;
  if (from || to) filter.createdAt = trusted({ ...(from && { $gte: from }), ...(to && { $lte: to }) });
  const [items, total] = await Promise.all([
    Order.find(filter).populate('user', 'name email phone').sort({ createdAt: -1 }).skip(toSkip({ page, limit })).limit(limit),
    Order.countDocuments(filter),
  ]);
  return { items, total };
}

export async function getAdmin(id) {
  const order = await Order.findById(id).populate('user', 'name email phone');
  if (!order) throw ApiError.notFound('Order not found');
  return order;
}

export async function updateStatus(id, { status, note, shipment, restock }, actor) {
  const order = await Order.findById(id);
  if (!order) throw ApiError.notFound('Order not found');
  if (!(TRANSITIONS[order.status] ?? []).includes(status)) {
    throw ApiError.conflict(`Cannot change an order from "${order.status}" to "${status}"`, { code: 'INVALID_TRANSITION' });
  }
  const by = actor.user._id;
  if (status === S.CANCELLED || status === S.EXPIRED) return cancelOrder(id, { by, reason: note, allowed: [order.status], status });

  const set = { status };
  if (status === S.SHIPPED) {
    set['shipment.shippedAt'] = new Date();
    if (shipment) Object.entries(shipment).forEach(([k, v]) => (set[`shipment.${k}`] = v));
  }
  if (status === S.DELIVERED) {
    set['shipment.deliveredAt'] = new Date();
    if (order.payment.method === 'cod') Object.assign(set, { 'payment.status': P.PAID, 'payment.paidAt': new Date() }); // cash collected
  }

  const updated = await transition(id, [order.status], set, history(status, note, by));
  if (!updated) throw ApiError.conflict('The order was changed by someone else. Reload and try again.', { code: 'CONFLICT' });

  if (status === S.DELIVERED) {
    await Product.bulkWrite(updated.items.map((i) => ({ updateOne: { filter: { _id: i.product }, update: { $inc: { soldCount: i.quantity } } } })));
  }
  if (status === S.RETURNED && restock) await releaseInventory({ ...updated.toObject(), coupon: undefined });
  return updated;
}

export async function stats(days) {
  const since = new Date(Date.now() - days * 86_400_000);
  const paid = { createdAt: { $gte: since }, 'payment.status': P.PAID };
  const [byStatus, [revenue], daily, topProducts] = await Promise.all([
    Order.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([{ $match: paid }, { $group: { _id: null, revenue: { $sum: '$pricing.total' }, orders: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: paid },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenue: { $sum: '$pricing.total' }, orders: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: paid },
      { $unwind: '$items' },
      { $group: { _id: '$items.product', name: { $first: '$items.name' }, units: { $sum: '$items.quantity' }, revenue: { $sum: '$items.lineTotal' } } },
      { $sort: { units: -1 } },
      { $limit: 5 },
    ]),
  ]);
  const [lowStock, awaitingShipment] = await Promise.all([
    Product.countDocuments({ deletedAt: null, isActive: true, $expr: trusted({ $lte: ['$stock', '$lowStockThreshold'] }) }),
    Order.countDocuments({ status: trusted({ $in: [S.PLACED, S.CONFIRMED, S.PROCESSING] }) }),
  ]);
  return {
    days,
    revenue: revenue?.revenue ?? 0,
    paidOrders: revenue?.orders ?? 0,
    byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
    daily: daily.map((d) => ({ date: d._id, revenue: d.revenue, orders: d.orders })),
    topProducts: topProducts.map(({ _id, ...t }) => ({ productId: _id, ...t })),
    lowStockProducts: lowStock,
    awaitingShipment,
  };
}
