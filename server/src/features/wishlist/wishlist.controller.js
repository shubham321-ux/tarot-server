import asyncHandler from '#common/utils/asyncHandler';
import { sendSuccess } from '#common/utils/response';
import * as service from '#features/wishlist/wishlist.service';

export const list = asyncHandler(async (req, res) => sendSuccess(res, await service.getWishlist(req.user._id)));
export const add = asyncHandler(async (req, res) => sendSuccess(res, await service.addToWishlist(req.user._id, req.params.productId), { status: 201 }));
export const remove = asyncHandler(async (req, res) => sendSuccess(res, await service.removeFromWishlist(req.user._id, req.params.productId)));
