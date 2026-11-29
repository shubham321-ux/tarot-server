import mongoose from 'mongoose';
import ApiError from '#common/utils/ApiError';
import { computeTotals } from '#common/utils/pricing';
import { withVersionRetry } from '#common/utils/retry';
import Cart from '#features/cart/cart.model';
import Product from '#features/product/product.model';
import { MAX_QTY_PER_ITEM } from '#features/product/product.constants';
import * as couponService from '#features/coupon/coupon.service';

const MAX_DISTINCT_ITEMS = 50;

async function loadLiveProducts(ids) {
  if (!ids.length) return new Map();
  const products = await Product.find({ _id: mongoose.trusted({ $in: ids }), isActive: true, deletedAt: null }).lean();
  return new Map(products.map((p) => [String(p._id), p]));
}

/** Cart with live prices, availability warnings and totals (optionally previewing a coupon). */
export async function getCart(userId, couponCode) {
  const cart = await Cart.findOne({ user: userId }).lean();
  const items = cart?.items ?? [];
  const products = await loadLiveProducts(items.map((i) => i.product));

  const lines = items.map((item) => {
    const p = products.get(String(item.product));
    if (!p) return { productId: item.product, quantity: item.quantity, available: false, issue: 'PRODUCT_UNAVAILABLE' };
    const issue = p.stock === 0 ? 'OUT_OF_STOCK' : item.quantity > p.stock ? 'INSUFFICIENT_STOCK' : null;
    return {
      productId: p._id,
      slug: p.slug,
      name: p.name,
      image: p.images?.[0]?.url ?? null,
      unitPrice: p.price,
      quantity: item.quantity,
      lineTotal: p.price * item.quantity,
      available: !issue,
      stockLeft: p.stock,
      issue,
    };
  });

  const subtotal = lines.filter((l) => l.available).reduce((sum, l) => sum + l.lineTotal, 0);
  let discount = 0;
  let appliedCoupon = null;
  if (couponCode) {
    ({ discount } = await couponService.validateForUser(couponCode, userId, subtotal));
    appliedCoupon = couponCode;
  }
  return {
    lines,
    itemCount: lines.reduce((n, l) => n + l.quantity, 0),
    coupon: appliedCoupon,
    totals: computeTotals({ subtotal, discount }),
    hasIssues: lines.some((l) => !l.available),
  };
}

async function assertPurchasable(productId, wantedQty) {
  const product = await Product.findOne({ _id: productId, isActive: true, deletedAt: null }).select('name stock');
  if (!product) throw ApiError.notFound('Product not found');
  if (product.stock < 1) throw ApiError.conflict(`${product.name} is out of stock`, { code: 'OUT_OF_STOCK' });
  if (wantedQty > product.stock) throw ApiError.conflict(`Only ${product.stock} of ${product.name} available`, { code: 'INSUFFICIENT_STOCK' });
}

export const addItem = (userId, productId, quantity) =>
  withVersionRetry(async () => {
    const cart = (await Cart.findOne({ user: userId })) ?? new Cart({ user: userId, items: [] });
    const existing = cart.items.find((i) => String(i.product) === String(productId));
    const wanted = (existing?.quantity ?? 0) + quantity;
    if (wanted > MAX_QTY_PER_ITEM) throw ApiError.badRequest(`You can buy at most ${MAX_QTY_PER_ITEM} of one item`, { code: 'MAX_QUANTITY' });
    if (!existing && cart.items.length >= MAX_DISTINCT_ITEMS) throw ApiError.badRequest('Your cart is full', { code: 'CART_FULL' });
    await assertPurchasable(productId, wanted);
    if (existing) existing.quantity = wanted;
    else cart.items.push({ product: productId, quantity });
    await cart.save();
    return getCart(userId);
  });

export const setQuantity = (userId, productId, quantity) =>
  withVersionRetry(async () => {
    const cart = await Cart.findOne({ user: userId });
    const item = cart?.items.find((i) => String(i.product) === String(productId));
    if (!item) throw ApiError.notFound('Item is not in your cart');
    if (quantity === 0) cart.items = cart.items.filter((i) => i !== item);
    else {
      await assertPurchasable(productId, quantity);
      item.quantity = quantity;
    }
    await cart.save();
    return getCart(userId);
  });

export async function removeItem(userId, productId) {
  await Cart.updateOne({ user: userId }, { $pull: { items: { product: productId } } });
  return getCart(userId);
}

export async function clearCart(userId) {
  await Cart.deleteOne({ user: userId });
}

/** After login: merge a guest (localStorage) cart. Unavailable items are skipped, quantities are clamped. */
export const mergeCart = (userId, guestItems) =>
  withVersionRetry(async () => {
    const cart = (await Cart.findOne({ user: userId })) ?? new Cart({ user: userId, items: [] });
    const products = await loadLiveProducts(guestItems.map((i) => i.productId));
    for (const { productId, quantity } of guestItems) {
      const p = products.get(String(productId));
      if (!p || p.stock < 1) continue;
      const existing = cart.items.find((i) => String(i.product) === String(productId));
      const qty = Math.min((existing?.quantity ?? 0) + quantity, MAX_QTY_PER_ITEM, p.stock);
      if (existing) existing.quantity = qty;
      else if (cart.items.length < MAX_DISTINCT_ITEMS) cart.items.push({ product: productId, quantity: qty });
    }
    if (cart.items.length) await cart.save();
    return getCart(userId);
  });
