import { z } from 'zod';
import { plainText, paise, nonEmpty, booleanString } from '#common/validators/common';
import { paginationQuery } from '#common/utils/pagination';

const code = z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/, 'Code must be 3-30 letters, numbers, - or _');
const date = z.coerce.date();

const fields = {
  code,
  description: plainText(200),
  type: z.enum(['percent', 'flat']),
  value: z.number().int().min(1).max(10_000_000_00),
  minOrder: paise,
  maxDiscount: paise.min(1),
  usageLimit: z.number().int().min(1).max(10_000_000),
  perUserLimit: z.number().int().min(1).max(1000),
  startsAt: date,
  expiresAt: date,
  isActive: z.boolean(),
};

const rules = (v) => !(v.type === 'percent' && v.value > 100);

export const createCouponSchema = z
  .object(fields)
  .partial()
  .required({ code: true, type: true, value: true })
  .strict()
  .refine(rules, { message: 'Percent coupons cannot exceed 100', path: ['value'] })
  .refine((v) => !v.startsAt || !v.expiresAt || v.expiresAt > v.startsAt, { message: 'expiresAt must be after startsAt', path: ['expiresAt'] });

export const updateCouponSchema = z.object(fields).omit({ code: true }).partial().strict().refine(nonEmpty, 'Provide at least one field');
export const listCouponsQuery = paginationQuery.extend({ isActive: booleanString.optional() });
export const validateCouponSchema = z.object({ code }).strict();
