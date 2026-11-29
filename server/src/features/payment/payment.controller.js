import asyncHandler from '#common/utils/asyncHandler';
import ApiError from '#common/utils/ApiError';
import { sendSuccess } from '#common/utils/response';
import * as service from '#features/payment/payment.service';
import * as razorpay from '#features/payment/razorpay.provider';

export const verify = asyncHandler(async (req, res) => sendSuccess(res, await service.verifyCheckoutPayment(req.user._id, req.body)));

export const webhook = asyncHandler(async (req, res) => {
  if (!razorpay.verifyWebhookSignature(req.rawBody, req.get('x-razorpay-signature'))) {
    throw ApiError.badRequest('Invalid webhook signature', { code: 'INVALID_SIGNATURE' });
  }
  await service.handleWebhook(req.body);
  res.json({ received: true });
});
