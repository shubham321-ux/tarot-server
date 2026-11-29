import asyncHandler from '#common/utils/asyncHandler';
import { sendSuccess } from '#common/utils/response';
import * as service from '#features/cart/cart.service';

export const get = asyncHandler(async (req, res) => sendSuccess(res, await service.getCart(req.user._id, req.query.coupon)));
export const add = asyncHandler(async (req, res) => sendSuccess(res, await service.addItem(req.user._id, req.body.productId, req.body.quantity)));
export const update = asyncHandler(async (req, res) => sendSuccess(res, await service.setQuantity(req.user._id, req.params.productId, req.body.quantity)));
export const remove = asyncHandler(async (req, res) => sendSuccess(res, await service.removeItem(req.user._id, req.params.productId)));
export const merge = asyncHandler(async (req, res) => sendSuccess(res, await service.mergeCart(req.user._id, req.body.items)));
export const clear = asyncHandler(async (req, res) => {
  await service.clearCart(req.user._id);
  sendSuccess(res, { message: 'Cart cleared' });
});
