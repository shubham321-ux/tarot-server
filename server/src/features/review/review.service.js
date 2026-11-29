import mongoose from 'mongoose';
import ApiError from '#common/utils/ApiError';
import { toSkip } from '#common/utils/pagination';
import Review from '#features/review/review.model';
import Order from '#features/order/order.model';
import Product from '#features/product/product.model';

const toPublicReview = (r) => ({
  id: r._id,
  rating: r.rating,
  title: r.title,
  comment: r.comment,
  createdAt: r.createdAt,
  verifiedPurchase: true,
  author: r.user?.name ? `${r.user.name.split(' ')[0]} ${(r.user.name.split(' ')[1]?.[0] ?? '')}`.trim() : 'Customer', // "Priya S" - no full names / emails
});

/** Keeps Product.ratingAverage / ratingCount in sync (only visible reviews count). */
async function recomputeRating(productId) {
  const [agg] = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(String(productId)), isVisible: true } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Product.updateOne({ _id: productId }, { $set: { ratingAverage: agg ? Math.round(agg.avg * 10) / 10 : 0, ratingCount: agg?.count ?? 0 } });
}

export async function listForProduct(productId, { page, limit }) {
  const filter = { product: productId, isVisible: true };
  const [items, total, dist] = await Promise.all([
    Review.find(filter).populate('user', 'name').sort({ createdAt: -1 }).skip(toSkip({ page, limit })).limit(limit).lean(),
    Review.countDocuments(filter),
    Review.aggregate([{ $match: { product: new mongoose.Types.ObjectId(String(productId)), isVisible: true } }, { $group: { _id: '$rating', count: { $sum: 1 } } }]),
  ]);
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, ...Object.fromEntries(dist.map((d) => [d._id, d.count])) };
  return { items: items.map(toPublicReview), total, distribution };
}

export async function createReview(userId, productId, data) {
  const product = await Product.exists({ _id: productId, deletedAt: null });
  if (!product) throw ApiError.notFound('Product not found');

  // Only customers who actually received the product can review it.
  const order = await Order.findOne({ user: userId, status: 'delivered', 'items.product': productId }).select('_id').sort({ createdAt: -1 });
  if (!order) throw ApiError.forbidden('Only customers who received this product can review it', { code: 'NOT_VERIFIED_PURCHASE' });

  const review = await Review.create({ ...data, product: productId, user: userId, order: order._id });
  await recomputeRating(productId);
  return review;
}

async function loadOwn(userId, id) {
  const review = await Review.findOne({ _id: id, user: userId });
  if (!review) throw ApiError.notFound('Review not found');
  return review;
}

export async function updateReview(userId, id, data) {
  const review = await loadOwn(userId, id);
  review.set(data);
  await review.save();
  await recomputeRating(review.product);
  return review;
}

export async function deleteReview(actor, id) {
  const review = actor.auth.can('review:delete') ? await Review.findById(id) : await loadOwn(actor.user._id, id);
  if (!review) throw ApiError.notFound('Review not found');
  await review.deleteOne();
  await recomputeRating(review.product);
}

// ---- moderation ----
export async function listAdmin({ page, limit, isVisible, productId }) {
  const filter = { ...(isVisible !== undefined && { isVisible }), ...(productId && { product: productId }) };
  const [items, total] = await Promise.all([
    Review.find(filter).populate('user', 'name email').populate('product', 'name slug').sort({ createdAt: -1 }).skip(toSkip({ page, limit })).limit(limit),
    Review.countDocuments(filter),
  ]);
  return { items, total };
}

export async function setVisibility(id, isVisible) {
  const review = await Review.findByIdAndUpdate(id, { $set: { isVisible } }, { new: true });
  if (!review) throw ApiError.notFound('Review not found');
  await recomputeRating(review.product);
  return review;
}
