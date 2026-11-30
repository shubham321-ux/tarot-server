import asyncHandler from '#common/utils/asyncHandler';
import { sendSuccess } from '#common/utils/response';
import { pageMeta } from '#common/utils/pagination';
import * as service from '#features/notification/notification.service';

export const list = asyncHandler(async (req, res) => {
  const { items, total } = await service.listOutbox(req.query);
  sendSuccess(res, items, { meta: pageMeta(req.query.page, req.query.limit, total) });
});
export const retry = asyncHandler(async (req, res) => sendSuccess(res, await service.retryEmail(req.params.id)));
export const test = asyncHandler(async (req, res) => sendSuccess(res, await service.sendTestEmail(req.body.to)));
