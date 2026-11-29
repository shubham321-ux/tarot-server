import asyncHandler from '#common/utils/asyncHandler';
import { sendSuccess } from '#common/utils/response';
import { pageMeta } from '#common/utils/pagination';
import * as service from '#features/user/user.service';

export const list = asyncHandler(async (req, res) => {
  const { items, total } = await service.listCustomers(req.query);
  sendSuccess(res, items, { meta: pageMeta(req.query.page, req.query.limit, total) });
});
export const get = asyncHandler(async (req, res) => sendSuccess(res, await service.getCustomer(req.params.id)));
export const setStatus = asyncHandler(async (req, res) =>
  sendSuccess(res, await service.setCustomerStatus(req.params.id, req.body.isActive)),
);
