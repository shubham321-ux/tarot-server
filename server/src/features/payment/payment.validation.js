import { z } from 'zod';
import { objectId } from '#common/validators/common';

export const verifyPaymentSchema = z
  .object({
    orderId: objectId, // our order id
    razorpay_order_id: z.string().max(60),
    razorpay_payment_id: z.string().max(60),
    razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/i),
  })
  .strict();
