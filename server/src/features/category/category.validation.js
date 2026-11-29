import { z } from 'zod';
import { objectId, plainText, nonEmpty } from '#common/validators/common';

const base = {
  name: plainText(80, 2),
  description: plainText(500),
  imageId: objectId.nullable(),
  parentId: objectId.nullable(),
  sortOrder: z.number().int().min(0).max(10_000),
  isActive: z.boolean(),
};

export const createCategorySchema = z
  .object({ name: base.name, description: base.description.optional(), imageId: base.imageId.optional(), parentId: base.parentId.optional(), sortOrder: base.sortOrder.optional(), isActive: base.isActive.optional() })
  .strict();

export const updateCategorySchema = z.object(base).partial().strict().refine(nonEmpty, 'Provide at least one field');
