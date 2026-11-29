import { z } from 'zod';
import { objectId, plainText } from '#common/validators/common';
import { paginationQuery } from '#common/utils/pagination';
import { PAYMENT_METHODS, ORDER_STATUS, PAYMENT_STATUS } from '#features/order/order.constants';

export const createOrderSchema = z
  .object({
    addressId: objectId,
    paymentMethod: z.enum(PAYMENT_METHODS),
    couponCode: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/).optional(),
    note: plainText(300).optional(),
  })
  .strict();

export const idempotencyHeader = z.string().trim().regex(/^[A-Za-z0-9_-]{8,80}$/).optional();
export const cancelOrderSchema = z.object({ reason: plainText(200).optional() }).strict();

export const updateStatusSchema = z
  .object({
    status: z.enum(Object.values(ORDER_STATUS)),
    note: plainText(300).optional(),
    shipment: z
      .object({ carrier: plainText(60, 2), trackingNumber: plainText(60, 2), trackingUrl: z.string().url().max(300).startsWith('https://').optional() })
      .strict()
      .optional(),
    restock: z.boolean().optional(), // only for "returned"
  })
  .strict();

export const refundSchema = z.object({ reason: plainText(200).optional() }).strict();

export const myOrdersQuery = paginationQuery;
export const adminOrdersQuery = paginationQuery.extend({
  status: z.enum(Object.values(ORDER_STATUS)).optional(),
  paymentStatus: z.enum(Object.values(PAYMENT_STATUS)).optional(),
  orderNumber: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{4,30}$/).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});
export const statsQuery = z.object({ days: z.coerce.number().int().min(1).max(365).default(30) });
