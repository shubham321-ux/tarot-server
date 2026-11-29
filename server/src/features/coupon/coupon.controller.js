import asyncHandler from '#common/utils/asyncHandler';
import { sendSuccess } from '#common/utils/response';
import { pageMeta } from '#common/utils/pagination';
import * as service from '#features/coupon/coupon.service';
import * as cartService from '#features/cart/cart.service';

export const create = asyncHandler(async (req, res) => sendSuccess(res, await service.createCoupon(req.body, { user: req.user }), { status: 201 }));
export const list = asyncHandler(async (req, res) => {
  const { items, total } = await service.listCoupons(req.query);
  sendSuccess(res, items, { meta: pageMeta(req.query.page, req.query.limit, total) });
});
export const get = asyncHandler(async (req, res) => sendSuccess(res, await service.getCoupon(req.params.id)));
export const update = asyncHandler(async (req, res) => sendSuccess(res, await service.updateCoupon(req.params.id, req.body)));
export const remove = asyncHandler(async (req, res) => {
  await service.deleteCoupon(req.params.id);
  sendSuccess(res, { message: 'Coupon deleted' });
});

/** Shopper checks a code against their own cart. */
export const validate = asyncHandler(async (req, res) => {
  const cart = await cartService.getCart(req.user._id, req.body.code);
  sendSuccess(res, { code: req.body.code, totals: cart.totals });
});
