import { z } from 'zod';
import { paginationQuery } from '#common/utils/pagination';

export const listUsersQuery = paginationQuery.extend({
  isActive: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
});

export const setStatusSchema = z.object({ isActive: z.boolean() }).strict();
