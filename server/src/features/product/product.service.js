import mongoose from 'mongoose';
import ApiError from '#common/utils/ApiError';
import { uniqueSlug } from '#common/utils/text';
import { toSkip } from '#common/utils/pagination';
import Product from '#features/product/product.model';
import Category from '#features/category/category.model';
import { getMediaByIds } from '#features/upload/upload.service';
import { toPublicProduct } from '#features/product/product.helpers';

const trusted = mongoose.trusted;
const LIVE = { isActive: true, deletedAt: null };

async function assertCategory(categoryId) {
  if (!(await Category.exists({ _id: categoryId }))) throw ApiError.badRequest('Category not found', { code: 'INVALID_CATEGORY' });
}

async function resolveImages(images = []) {
  const media = await getMediaByIds(images.map((i) => i.mediaId));
  return media.map((m, i) => ({ url: m.url, key: m.key, alt: images[i].alt }));
}

async function toDoc(data) {
  const { categoryId, images, ...rest } = data;
  const doc = { ...rest };
  if (categoryId) {
    await assertCategory(categoryId);
    doc.category = categoryId;
  }
  if (images) doc.images = await resolveImages(images);
  return doc;
}

// ---------------------------------------------------------------- public
export async function listPublic(query) {
  const { page, limit, q, category, minPrice, maxPrice, chakra, zodiac, element, tag, inStock, featured } = query;
  const filter = { ...LIVE };

  if (category) {
    const root = await Category.findOne({ slug: category, isActive: true }).select('_id');
    if (!root) return { items: [], total: 0 };
    const children = await Category.find({ parent: root._id }).select('_id');
    filter.category = trusted({ $in: [root._id, ...children.map((c) => c._id)] });
  }
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = trusted({ ...(minPrice !== undefined && { $gte: minPrice }), ...(maxPrice !== undefined && { $lte: maxPrice }) });
  }
  if (chakra) filter.chakras = chakra;
  if (zodiac) filter.zodiacSigns = zodiac;
  if (element) filter.element = element;
  if (tag) filter.tags = tag;
  if (inStock) filter.stock = trusted({ $gt: 0 });
  if (featured) filter.isFeatured = true;
  if (q) filter.$text = trusted({ $search: q });

  const sortKey = query.sort ?? (q ? 'relevance' : 'newest');
  const useScore = Boolean(q) && sortKey === 'relevance';
  const sorts = {
    newest: { createdAt: -1 },
    price_asc: { price: 1, _id: 1 },
    price_desc: { price: -1, _id: 1 },
    popular: { soldCount: -1, _id: 1 },
    rating: { ratingAverage: -1, ratingCount: -1, _id: 1 },
    relevance: useScore ? { score: { $meta: 'textScore' } } : { createdAt: -1 },
  };

  const [items, total] = await Promise.all([
    Product.find(filter, useScore ? { score: { $meta: 'textScore' } } : undefined)
      .sort(sorts[sortKey]).skip(toSkip({ page, limit })).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);
  return { items: items.map(toPublicProduct), total };
}

export async function getPublicBySlug(slug) {
  const product = await Product.findOne({ slug, ...LIVE }).populate('category', 'name slug').lean();
  if (!product) throw ApiError.notFound('Product not found');
  return toPublicProduct(product);
}

export async function listRelated(slug, limit = 8) {
  const product = await Product.findOne({ slug, ...LIVE }).select('category');
  if (!product) throw ApiError.notFound('Product not found');
  const items = await Product.find({ ...LIVE, _id: trusted({ $ne: product._id }), category: product.category })
    .sort({ soldCount: -1, createdAt: -1 }).limit(limit).lean();
  return items.map(toPublicProduct);
}

/** Data for the filter sidebar: price bounds + attribute values that actually exist. */
export async function getFilters() {
  const [agg] = await Product.aggregate([
    { $match: LIVE },
    { $group: { _id: null, minPrice: { $min: '$price' }, maxPrice: { $max: '$price' }, chakras: { $addToSet: '$chakras' }, zodiac: { $addToSet: '$zodiacSigns' }, elements: { $addToSet: '$element' } } },
  ]);
  const flat = (a = []) => [...new Set(a.flat().filter(Boolean))].sort();
  return { minPrice: agg?.minPrice ?? 0, maxPrice: agg?.maxPrice ?? 0, chakras: flat(agg?.chakras), zodiacSigns: flat(agg?.zodiac), elements: flat(agg?.elements) };
}

// ---------------------------------------------------------------- admin
export async function listAdmin({ page, limit, q, categoryId, isActive, lowStock }) {
  const filter = { deletedAt: null };
  if (categoryId) filter.category = categoryId;
  if (isActive !== undefined) filter.isActive = isActive;
  if (q) filter.$text = trusted({ $search: q });
  if (lowStock) filter.$expr = trusted({ $lte: ['$stock', '$lowStockThreshold'] });
  const [items, total] = await Promise.all([
    Product.find(filter).populate('category', 'name slug').sort({ updatedAt: -1 }).skip(toSkip({ page, limit })).limit(limit),
    Product.countDocuments(filter),
  ]);
  return { items, total };
}

export async function getAdmin(id) {
  const product = await Product.findOne({ _id: id, deletedAt: null }).populate('category', 'name slug');
  if (!product) throw ApiError.notFound('Product not found');
  return product;
}

export async function createProduct(data, actor) {
  const doc = await toDoc(data);
  doc.slug = await uniqueSlug(Product, data.name);
  doc.createdBy = actor.user._id;
  return Product.create(doc);
}

export async function updateProduct(id, data) {
  const product = await getAdmin(id);
  const doc = await toDoc(data);
  for (const k of ['compareAtPrice', 'sku', 'element']) if (doc[k] === null) doc[k] = undefined;
  product.set(doc);
  if (product.compareAtPrice != null && product.compareAtPrice <= product.price) {
    throw ApiError.badRequest('compareAtPrice must be greater than price', { code: 'VALIDATION_ERROR' });
  }
  await product.save(); // slug stays stable
  return product;
}

/** Atomic: concurrent orders can never push stock below 0. */
export async function adjustStock(id, { set, delta }) {
  const filter = { _id: id, deletedAt: null, ...(delta !== undefined && delta < 0 && { stock: trusted({ $gte: -delta }) }) };
  const update = set !== undefined ? { $set: { stock: set } } : { $inc: { stock: delta } };
  const product = await Product.findOneAndUpdate(filter, update, { new: true });
  if (!product) {
    if (await Product.exists({ _id: id, deletedAt: null })) throw ApiError.conflict('Not enough stock for that adjustment', { code: 'INSUFFICIENT_STOCK' });
    throw ApiError.notFound('Product not found');
  }
  return product;
}

export async function deleteProduct(id) {
  const product = await getAdmin(id);
  product.deletedAt = new Date();
  product.isActive = false;
  await product.save();
}
