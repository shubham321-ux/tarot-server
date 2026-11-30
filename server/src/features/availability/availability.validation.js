import { z } from 'zod';
import { plainText } from '#common/validators/common';
import { isValidTimeZone } from '#common/utils/tz';

const hm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm');
export const updateSettingsSchema = z
  .object({
    timezone: z.string().max(60).refine(isValidTimeZone, 'Unknown time zone (e.g. Asia/Kolkata)'),
    weekly: z.array(z.object({ day: z.number().int().min(0).max(6), windows: z.array(z.object({ start: hm, end: hm }).strict()).max(4) }).strict()).length(7),
  })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, 'Provide timezone and/or weekly');

export const createTimeOffSchema = z
  .object({ startAt: z.coerce.date(), endAt: z.coerce.date(), reason: plainText(200).optional() })
  .strict()
  .refine((v) => v.endAt > v.startAt, { message: 'End must be after start', path: ['endAt'] })
  .refine((v) => v.endAt.getTime() - v.startAt.getTime() <= 366 * 86_400_000, { message: 'Maximum 366 days', path: ['endAt'] });
