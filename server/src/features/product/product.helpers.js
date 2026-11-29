/** Shape returned to shoppers: no internal fields, exact stock only shown when it is running low. */
export function toPublicProduct(p) {
  const { _id, __v, createdBy, deletedAt, sku, stock, lowStockThreshold, score, ...rest } = p;
  const low = stock > 0 && stock <= lowStockThreshold;
  return {
    id: _id,
    ...rest,
    inStock: stock > 0,
    lowStock: low,
    ...(low && { stockLeft: stock }),
    discountPercent: rest.compareAtPrice > rest.price ? Math.round(((rest.compareAtPrice - rest.price) / rest.compareAtPrice) * 100) : 0,
  };
}
