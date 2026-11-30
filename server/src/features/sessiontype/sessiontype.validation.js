import { z } from 'zod';
import { plainText, paise, nonEmpty } from '#common/validators/common';
import { SESSION_MODES } from '#features/booking/booking.constants';

const fields = {
  name: plainText(100, 2),
  description: plainText(2000),
  durationMinutes: z.number().int().min(5).max(480),
  bufferMinutes: z.number().int().min(0).max(240),
  price: paise, // paise, 0 = free
  mode: z.enum(SESSION_MODES),
  location: plainText(300),
  meetingLink: z.string().trim().url().max(500).startsWith('https://').nullable(),
  minNoticeHours: z.number().int().min(0).max(720),
  maxAdvanceDays: z.number().int().min(1).max(365),
  isActive: z.boolean(),
  sortOrder: z.number().int().min(0).max(10_000),
};

export const createSessionTypeSchema = z.object(fields).partial().required({ name: true, durationMinutes: true, price: true, mode: true }).strict();
export const updateSessionTypeSchema = z.object(fields).partial().strict().refine(nonEmpty, 'Provide at least one field');
