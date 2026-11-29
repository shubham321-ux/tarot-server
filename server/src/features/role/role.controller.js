import asyncHandler from '#common/utils/asyncHandler';
import { sendSuccess } from '#common/utils/response';
import * as service from '#features/role/role.service';

const actorOf = (req) => ({ user: req.user, auth: req.auth });

export const list = asyncHandler(async (req, res) => sendSuccess(res, await service.listRoles(actorOf(req))));
export const permissions = asyncHandler(async (req, res) => sendSuccess(res, service.listGrantablePermissions(actorOf(req))));
export const get = asyncHandler(async (req, res) => sendSuccess(res, await service.getRole(req.params.id)));
export const create = asyncHandler(async (req, res) =>
  sendSuccess(res, await service.createRole(req.body, actorOf(req)), { status: 201 }),
);
export const update = asyncHandler(async (req, res) =>
  sendSuccess(res, await service.updateRole(req.params.id, req.body, actorOf(req))),
);
export const remove = asyncHandler(async (req, res) => {
  await service.deleteRole(req.params.id, actorOf(req));
  sendSuccess(res, { message: 'Role deleted' });
});
