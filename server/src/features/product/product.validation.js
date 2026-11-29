import { z } from 'zod';
import { objectId, plainText, paise, booleanString, nonEmpty } from '#common/validators/common';
import { paginationQuery } from '#common/utils/pagination';
import { CHAKRAS, ZODIAC_SIGNS, ELEMENTS, MAX_IMAGES } from '#features/product/product.constants';

const fields = {
  name: plainText(140, 2),
  shortDescription: plainText(200),
  description: plainText(5000),
  categoryId: objectId,
  price: paise,
  compareAtPrice: paise.nullable(),
  sku: z.string().trim().max(40).regex(/^[A-Za-z0-9_-]+$/).nullable(),
  stock: z.number().int().min(0).max(1_000_000),
  lowStockThreshold: z.number().int().min(0).max(1000),
  images: z.array(z.object({ mediaId: objectId, alt: plainText(140).optional() }).strict()).max(MAX_IMAGES),
  chakras: z.array(z.enum(CHAKRAS)).max(7),
  zodiacSigns: z.array(z.enum(ZODIAC_SIGNS)).max(12),
  element: z.enum(ELEMENTS).nullable(),
  benefits: z.array(plainText(120, 1)).max(15),
  tags: z.array(z.string().trim().toLowerCase().min(1).max(40)).max(20),
  origin: plainText(80),
  weightGrams: z.number().min(0).max(1_000_000),
  dimensions: plainText(60),
  careInstructions: plainText(500),
  isActive: z.boolean(),
  isFeatured: z.boolean(),
  seoTitle: plainText(70),
  seoDescription: plainText(160),
};

const priceRule = (v) => v.compareAtPrice == null || v.price == null || v.compareAtPrice > v.price;
const priceMsg = { message: 'compareAtPrice must be greater than price', path: ['compareAtPrice'] };

export const createProductSchema = z
  .object(fields)
  .partial()
  .required({ name: true, categoryId: true, price: true })
  .strict()
  .refine(priceRule, priceMsg);

export const updateProductSchema = z.object(fields).partial().strict().refine(nonEmpty, 'Provide at least one field').refine(priceRule, priceMsg);

export const stockSchema = z
  .object({ set: z.number().int().min(0).max(1_000_000), delta: z.number().int().min(-1_000_000).max(1_000_000) })
  .partial()
  .strict()
  .refine((v) => (v.set === undefined) !== (v.delta === undefined), 'Provide exactly one of "set" or "delta"');

export const SORTS = ['newest', 'price_asc', 'price_desc', 'popular', 'rating', 'relevance'];

export const listProductsQuery = paginationQuery
  .extend({
    q: z.string().trim().min(1).max(80).optional(),
    category: z.string().max(120).regex(/^[a-z0-9-]+$/).optional(), // category slug
    minPrice: z.coerce.number().int().min(0).optional(),
    maxPrice: z.coerce.number().int().min(0).optional(),
    chakra: z.enum(CHAKRAS).optional(),
    zodiac: z.enum(ZODIAC_SIGNS).optional(),
    element: z.enum(ELEMENTS).optional(),
    tag: z.string().trim().toLowerCase().max(40).optional(),
    inStock: booleanString.optional(),
    featured: booleanString.optional(),
    sort: z.enum(SORTS).optional(),
  })
  .refine((v) => v.minPrice === undefined || v.maxPrice === undefined || v.minPrice <= v.maxPrice, 'minPrice must be <= maxPrice');

export const adminListQuery = paginationQuery.extend({
  q: z.string().trim().min(1).max(80).optional(),
  categoryId: objectId.optional(),
  isActive: booleanString.optional(),
  lowStock: booleanString.optional(),
});
