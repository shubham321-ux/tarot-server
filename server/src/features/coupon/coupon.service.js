import mongoose from 'mongoose';
import ApiError from '#common/utils/ApiError';
import { toSkip } from '#common/utils/pagination';
import Coupon from '#features/coupon/coupon.model';
import Order from '#features/order/order.model';
import { evaluateCoupon } from '#features/coupon/coupon.helpers';

export async function createCoupon(data, actor) {
  if (await Coupon.exists({ code: data.code })) throw ApiError.conflict('Coupon code already exists', { code: 'DUPLICATE' });
  return Coupon.create({ ...data, createdBy: actor.user._id });
}

export async function listCoupons({ page, limit, isActive }) {
  const filter = isActive === undefined ? {} : { isActive };
  const [items, total] = await Promise.all([
    Coupon.find(filter).sort({ createdAt: -1 }).skip(toSkip({ page, limit })).limit(limit),
    Coupon.countDocuments(filter),
  ]);
  return { items, total };
}

export async function getCoupon(id) {
  const coupon = await Coupon.findById(id);
  if (!coupon) throw ApiError.notFound('Coupon not found');
  return coupon;
}

export async function updateCoupon(id, data) {
  const coupon = await getCoupon(id);
  coupon.set(data);
  if (coupon.type === 'percent' && coupon.value > 100) throw ApiError.badRequest('Percent coupons cannot exceed 100', { code: 'VALIDATION_ERROR' });
  await coupon.save();
  return coupon;
}

export async function deleteCoupon(id) {
  const coupon = await getCoupon(id);
  await coupon.deleteOne();
}

const IGNORED_STATUSES = ['cancelled', 'expired'];

/** Used by the cart preview and by checkout. */
export async function validateForUser(code, userId, subtotal) {
  const coupon = await Coupon.findOne({ code: String(code).toUpperCase() });
  const userUsageCount = coupon
    ? await Order.countDocuments({ user: userId, 'coupon.code': coupon.code, status: mongoose.trusted({ $nin: IGNORED_STATUSES }) })
    : 0;
  const discount = evaluateCoupon(coupon, { subtotal, userUsageCount });
  return { coupon, discount };
}

/** Atomically take one redemption (race-safe against usageLimit). Returns false if it was just exhausted. */
export async function reserveUsage(coupon) {
  const filter = { _id: coupon._id, ...(coupon.usageLimit && { usedCount: mongoose.trusted({ $lt: coupon.usageLimit }) }) };
  const res = await Coupon.updateOne(filter, { $inc: { usedCount: 1 } });
  return res.modifiedCount === 1;
}

export const releaseUsage = (code) => Coupon.updateOne({ code, usedCount: mongoose.trusted({ $gt: 0 }) }, { $inc: { usedCount: -1 } });
