import { z } from 'zod';
import { objectId, plainText, nonEmpty, booleanString } from '#common/validators/common';
import { paginationQuery } from '#common/utils/pagination';
import { isRealDate, isValidTimeZone } from '#common/utils/tz';
import { BOOKING_STATUS } from '#features/booking/booking.constants';

const isoDate = z.string().refine(isRealDate, 'Use YYYY-MM-DD');
const startAt = z.string().datetime({ offset: true }).transform((s) => new Date(s).toISOString());
const timezone = z.string().max(60).refine(isValidTimeZone, 'Unknown time zone');

export const createBookingSchema = z.object({ sessionTypeId: objectId, startAt, note: plainText(500).optional(), timezone: timezone.optional() }).strict();
export const slotsQuery = z.object({ sessionTypeId: objectId, date: isoDate });
export const adminSlotsQuery = slotsQuery.extend({ bookingId: objectId.optional() });
export const mineSlotsQuery = z.object({ date: isoDate });
export const availabilityQuery = z.object({ sessionTypeId: objectId, month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use YYYY-MM') });

export const customerRescheduleSchema = z.object({ startAt }).strict();
export const adminRescheduleSchema = z.object({ startAt, force: z.boolean().optional() }).strict();
export const customerCancelSchema = z.object({ reason: plainText(300).optional() }).strict();
export const adminCancelSchema = z.object({ reason: plainText(300).optional(), refund: z.boolean().optional() }).strict();
export const statusSchema = z.object({ status: z.enum([BOOKING_STATUS.COMPLETED, BOOKING_STATUS.NO_SHOW]), note: plainText(300).optional() }).strict();
export const refundSchema = z.object({ reason: plainText(200).optional() }).strict();
export const updateBookingSchema = z
  .object({ meetingLink: z.string().trim().url().max(500).startsWith('https://').nullable(), adminNote: plainText(1000) })
  .partial().strict().refine(nonEmpty, 'Provide at least one field');

export const verifyPaymentSchema = z
  .object({ razorpay_order_id: z.string().max(60), razorpay_payment_id: z.string().max(60), razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/i) })
  .strict();

export const adminListQuery = paginationQuery.extend({
  scope: z.enum(['upcoming', 'past', 'all']).default('upcoming'),
  status: z.enum(Object.values(BOOKING_STATUS)).optional(),
  bookingNumber: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{4,30}$/).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});
export const mineListQuery = paginationQuery.extend({ upcoming: booleanString.optional() });
