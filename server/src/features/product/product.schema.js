import Product from '#features/product/product.model';
import { CHAKRAS, ZODIAC_SIGNS, ELEMENTS, MAX_IMAGES } from '#features/product/product.constants';
import { doc, object, oid, bool, str, optStr, int, num, paise, arrayOf, enumOf, nullable } from '#common/db/schemaHelpers';

export default {
  Model: Product,
  jsonSchema: doc(
    {
      name: str(140, 2),
      slug: { bsonType: 'string', maxLength: 140, pattern: '^[a-z0-9]+(-[a-z0-9]+)*$' },
      shortDescription: optStr(200),
      description: optStr(5000),
      category: oid,
      price: paise,
      compareAtPrice: nullable(paise),
      sku: nullable(str(40)),
      stock: int(0, 1_000_000),
      lowStockThreshold: int(0, 1000),
      images: arrayOf(object({ url: str(1000, 1), key: optStr(300), alt: optStr(140) }, ['url']), { maxItems: MAX_IMAGES }),
      chakras: arrayOf(enumOf(CHAKRAS), { maxItems: 7 }),
      zodiacSigns: arrayOf(enumOf(ZODIAC_SIGNS), { maxItems: 12 }),
      element: nullable(enumOf(ELEMENTS)),
      benefits: arrayOf(str(120), { maxItems: 15 }),
      tags: arrayOf(str(40), { maxItems: 20 }),
      origin: optStr(80),
      weightGrams: num(0, 1_000_000),
      dimensions: optStr(60),
      careInstructions: optStr(500),
      isActive: bool,
      isFeatured: bool,
      ratingAverage: num(0, 5),
      ratingCount: int(0),
      soldCount: int(0),
      seoTitle: optStr(70),
      seoDescription: optStr(160),
      deletedAt: nullable({ bsonType: 'date' }),
      createdBy: oid,
    },
    ['name', 'slug', 'category', 'price', 'stock', 'isActive'],
  ),
  // cross-field rule JSON Schema cannot express: the "was" price must be higher than the price
  expr: {
    $or: [
      { $in: [{ $type: '$compareAtPrice' }, ['missing', 'null']] },
      { $gt: ['$compareAtPrice', '$price'] },
    ],
  },
};
