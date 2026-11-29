import { z } from 'zod';
import { objectId } from '#common/validators/common';
import { MAX_QTY_PER_ITEM } from '#features/product/product.constants';

const quantity = z.number().int().min(1).max(MAX_QTY_PER_ITEM);

export const addItemSchema = z.object({ productId: objectId, quantity: quantity.default(1) }).strict();
export const updateItemSchema = z.object({ quantity: z.number().int().min(0).max(MAX_QTY_PER_ITEM) }).strict(); // 0 = remove
export const productIdParam = z.object({ productId: objectId });
export const mergeCartSchema = z.object({ items: z.array(z.object({ productId: objectId, quantity }).strict()).max(50) }).strict();
export const cartQuery = z.object({ coupon: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/).optional() });
