import { z } from 'zod';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
export const idParam = z.object({ id: objectId });
export const email = z.string().trim().toLowerCase().email().max(254);
export const name = z.string().trim().min(2).max(80);
export const phone = z.string().trim().regex(/^\+?[0-9]{7,15}$/, 'Invalid phone number');
export const passwordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(128)
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');
export const nonEmpty = (o) => Object.keys(o).length > 0;

// Plain-text field: strips HTML tags + control chars (React escapes on render, this is defence in depth).
const strip = (s) => s.replace(/<[^>]*>/g, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
export const plainText = (max, min = 0) => z.string().max(max * 2).transform(strip).pipe(z.string().min(min).max(max));
export const slugParam = z.object({ slug: z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) });
export const paise = z.number().int().min(0).max(10_000_000_00); // up to ₹1 crore
export const booleanString = z.enum(['true', 'false']).transform((v) => v === 'true');
