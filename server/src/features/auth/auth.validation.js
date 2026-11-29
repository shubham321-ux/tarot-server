import { z } from 'zod';
import { email, name, phone, passwordSchema } from '#common/validators/common';

export const registerSchema = z.object({ name, email, phone: phone.optional(), password: passwordSchema }).strict();

export const loginSchema = z.object({ email, password: z.string().min(1).max(128) }).strict();

export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1).max(128), newPassword: passwordSchema })
  .strict()
  .refine((v) => v.currentPassword !== v.newPassword, { message: 'New password must differ from the current one', path: ['newPassword'] });

export const sessionIdParam = z.object({ id: z.string().regex(/^[a-f0-9]{16}$/) });
