import asyncHandler from '#common/utils/asyncHandler';
import { sendSuccess } from '#common/utils/response';
import { pageMeta } from '#common/utils/pagination';
import * as service from '#features/review/review.service';

export const listForProduct = asyncHandler(async (req, res) => {
  const { items, total, distribution } = await service.listForProduct(req.params.productId, req.query);
  sendSuccess(res, items, { meta: { ...pageMeta(req.query.page, req.query.limit, total), distribution } });
});
export const create = asyncHandler(async (req, res) => sendSuccess(res, await service.createReview(req.user._id, req.params.productId, req.body), { status: 201 }));
export const update = asyncHandler(async (req, res) => sendSuccess(res, await service.updateReview(req.user._id, req.params.id, req.body)));
export const remove = asyncHandler(async (req, res) => {
  await service.deleteReview({ user: req.user, auth: req.auth }, req.params.id);
  sendSuccess(res, { message: 'Review deleted' });
});
export const adminList = asyncHandler(async (req, res) => {
  const { items, total } = await service.listAdmin(req.query);
  sendSuccess(res, items, { meta: pageMeta(req.query.page, req.query.limit, total) });
});
export const setVisibility = asyncHandler(async (req, res) => sendSuccess(res, await service.setVisibility(req.params.id, req.body.isVisible)));
