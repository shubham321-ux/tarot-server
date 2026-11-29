import { z } from 'zod';
import { paginationQuery } from '#common/utils/pagination';

export const FOLDERS = ['general', 'products', 'blogs', 'announcements', 'avatars'];
export const uploadBodySchema = z.object({ folder: z.enum(FOLDERS).default('general') }).strict();
export const listMediaQuery = paginationQuery.extend({ folder: z.enum(FOLDERS).optional() });
