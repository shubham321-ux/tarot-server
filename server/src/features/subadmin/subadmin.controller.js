import asyncHandler from '#common/utils/asyncHandler';
import { sendSuccess } from '#common/utils/response';
import { pageMeta } from '#common/utils/pagination';
import * as service from '#features/subadmin/subadmin.service';

const actorOf = (req) => ({ user: req.user, auth: req.auth });

export const create = asyncHandler(async (req, res) =>
  sendSuccess(res, await service.createSubAdmin(req.body, actorOf(req)), { status: 201 }),
);
export const list = asyncHandler(async (req, res) => {
  const { items, total } = await service.listSubAdmins(req.query);
  sendSuccess(res, items, { meta: pageMeta(req.query.page, req.query.limit, total) });
});
export const get = asyncHandler(async (req, res) => sendSuccess(res, await service.getSubAdmin(req.params.id)));
export const update = asyncHandler(async (req, res) =>
  sendSuccess(res, await service.updateSubAdmin(req.params.id, req.body, actorOf(req))),
);
export const resetPassword = asyncHandler(async (req, res) => {
  await service.resetSubAdminPassword(req.params.id, req.body.newPassword, actorOf(req));
  sendSuccess(res, { message: 'Password reset. The user must change it at next login.' });
});
export const remove = asyncHandler(async (req, res) => {
  await service.deleteSubAdmin(req.params.id, actorOf(req));
  sendSuccess(res, { message: 'Sub-admin deleted' });
});
