import ApiError from '#common/utils/ApiError';
import { uniqueSlug } from '#common/utils/text';
import Category from '#features/category/category.model';
import Product from '#features/product/product.model';
import { getMediaByIds } from '#features/upload/upload.service';

async function resolveParent(parentId, selfId) {
  if (!parentId) return null;
  if (selfId && String(parentId) === String(selfId)) throw ApiError.badRequest('A category cannot be its own parent');
  const parent = await Category.findById(parentId);
  if (!parent) throw ApiError.badRequest('Parent category not found');
  if (parent.parent) throw ApiError.badRequest('Only one level of nesting is supported');
  return parent._id;
}

async function resolveImage(imageId) {
  if (!imageId) return undefined;
  const [media] = await getMediaByIds([imageId]);
  return { url: media.url, key: media.key };
}

export async function createCategory(data) {
  return Category.create({
    name: data.name,
    slug: await uniqueSlug(Category, data.name),
    description: data.description,
    image: await resolveImage(data.imageId),
    parent: await resolveParent(data.parentId),
    sortOrder: data.sortOrder ?? 0,
    isActive: data.isActive ?? true,
  });
}

/** Public: active categories with the number of purchasable products in each. */
export async function listPublicCategories() {
  const [categories, counts] = await Promise.all([
    Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
    Product.aggregate([
      { $match: { isActive: true, deletedAt: null } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  return categories.map(({ _id, __v, ...c }) => ({ id: _id, ...c, productCount: countMap.get(String(_id)) ?? 0 }));
}

export const listAllCategories = () => Category.find().sort({ sortOrder: 1, name: 1 });

export async function getBySlug(slug) {
  const category = await Category.findOne({ slug, isActive: true });
  if (!category) throw ApiError.notFound('Category not found');
  return category;
}

export async function updateCategory(id, data) {
  const category = await Category.findById(id);
  if (!category) throw ApiError.notFound('Category not found');
  if (data.name !== undefined) category.name = data.name;
  if (data.description !== undefined) category.description = data.description;
  if (data.sortOrder !== undefined) category.sortOrder = data.sortOrder;
  if (data.isActive !== undefined) category.isActive = data.isActive;
  if (data.imageId !== undefined) category.image = await resolveImage(data.imageId);
  if (data.parentId !== undefined) category.parent = await resolveParent(data.parentId, id);
  await category.save(); // slug intentionally stays stable (SEO)
  return category;
}

export async function deleteCategory(id) {
  const category = await Category.findById(id);
  if (!category) throw ApiError.notFound('Category not found');
  const [products, children] = await Promise.all([
    Product.exists({ category: category._id, deletedAt: null }),
    Category.exists({ parent: category._id }),
  ]);
  if (products || children) throw ApiError.conflict('Category still has products or sub-categories', { code: 'CATEGORY_IN_USE' });
  await category.deleteOne();
}
