import { z } from 'zod';
import { objectId, plainText, nonEmpty, booleanString } from '#common/validators/common';
import { paginationQuery } from '#common/utils/pagination';

const fields = { rating: z.number().int().min(1).max(5), title: plainText(100), comment: plainText(1500) };

export const createReviewSchema = z.object(fields).partial().required({ rating: true }).strict();
export const updateReviewSchema = z.object(fields).partial().strict().refine(nonEmpty, 'Provide at least one field');
export const visibilitySchema = z.object({ isVisible: z.boolean() }).strict();
export const productParam = z.object({ productId: objectId });
export const listReviewsQuery = paginationQuery;
export const adminReviewsQuery = paginationQuery.extend({ isVisible: booleanString.optional(), productId: objectId.optional() });
