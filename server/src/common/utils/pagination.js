import { z } from 'zod';

export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const toSkip = ({ page, limit }) => (page - 1) * limit;
export const pageMeta = (page, limit, total) => ({ page, limit, total, totalPages: Math.ceil(total / limit) });
