import mongoose from 'mongoose';
import ApiError from '#common/utils/ApiError';
import Wishlist from '#features/wishlist/wishlist.model';
import Product from '#features/product/product.model';
import { toPublicProduct } from '#features/product/product.helpers';

const MAX_ITEMS = 200;

export async function getWishlist(userId) {
  const list = await Wishlist.findOne({ user: userId }).lean();
  const ids = list?.products ?? [];
  if (!ids.length) return [];
  const products = await Product.find({ _id: mongoose.trusted({ $in: ids }), isActive: true, deletedAt: null }).lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));
  return ids.map((id) => byId.get(String(id))).filter(Boolean).map(toPublicProduct); // hides items that were removed from the shop
}

export async function addToWishlist(userId, productId) {
  if (!(await Product.exists({ _id: productId, isActive: true, deletedAt: null }))) throw ApiError.notFound('Product not found');
  const existing = await Wishlist.findOne({ user: userId }).select('products');
  if ((existing?.products.length ?? 0) >= MAX_ITEMS) throw ApiError.badRequest('Wishlist is full', { code: 'WISHLIST_FULL' });
  await Wishlist.updateOne({ user: userId }, { $addToSet: { products: productId } }, { upsert: true }); // idempotent
  return getWishlist(userId);
}

export async function removeFromWishlist(userId, productId) {
  await Wishlist.updateOne({ user: userId }, { $pull: { products: productId } });
  return getWishlist(userId);
}
