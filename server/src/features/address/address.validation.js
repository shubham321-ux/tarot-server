import { z } from 'zod';
import { plainText, phone, nonEmpty } from '#common/validators/common';

const fields = {
  label: plainText(30, 1),
  fullName: plainText(80, 2),
  phone,
  line1: plainText(150, 3),
  line2: plainText(150),
  landmark: plainText(100),
  city: plainText(60, 2),
  state: plainText(60, 2),
  postalCode: z.string().trim().regex(/^[1-9][0-9]{5}$/, 'Enter a valid 6-digit PIN code'),
  isDefault: z.boolean(),
};

export const createAddressSchema = z
  .object(fields)
  .partial()
  .required({ fullName: true, phone: true, line1: true, city: true, state: true, postalCode: true })
  .strict();

export const updateAddressSchema = z.object(fields).partial().strict().refine(nonEmpty, 'Provide at least one field');
