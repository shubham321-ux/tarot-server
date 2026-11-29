import { z } from 'zod';
import { email, name, phone, passwordSchema, objectId, nonEmpty } from '#common/validators/common';
import { paginationQuery } from '#common/utils/pagination';

export const createSubAdminSchema = z
  .object({ name, email, phone: phone.optional(), password: passwordSchema, roleId: objectId })
  .strict();

export const updateSubAdminSchema = z
  .object({ name, phone, roleId: objectId, isActive: z.boolean() })
  .partial()
  .strict()
  .refine(nonEmpty, 'Provide at least one field');

export const resetPasswordSchema = z.object({ newPassword: passwordSchema }).strict();
export const listSubAdminsQuery = paginationQuery;
