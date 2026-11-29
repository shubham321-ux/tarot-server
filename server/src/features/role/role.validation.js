import { z } from 'zod';
import { ALL_PERMISSIONS } from '#common/constants/permissions';
import { nonEmpty } from '#common/validators/common';

const permission = z.enum([...ALL_PERMISSIONS]);
const permissions = z.array(permission).max(ALL_PERMISSIONS.length).transform((l) => [...new Set(l)]);

export const createRoleSchema = z
  .object({
    name: z.string().trim().min(2).max(50),
    description: z.string().trim().max(200).optional(),
    permissions,
  })
  .strict();

export const updateRoleSchema = z
  .object({
    name: z.string().trim().min(2).max(50),
    description: z.string().trim().max(200),
    permissions,
  })
  .partial()
  .strict()
  .refine(nonEmpty, 'Provide at least one field');
