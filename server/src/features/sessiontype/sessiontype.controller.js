import asyncHandler from '#common/utils/asyncHandler';
import { sendSuccess } from '#common/utils/response';
import * as service from '#features/sessiontype/sessiontype.service';

export const listPublic = asyncHandler(async (req, res) => sendSuccess(res, await service.listPublic()));
export const listAll = asyncHandler(async (req, res) => sendSuccess(res, await service.listAll()));
export const create = asyncHandler(async (req, res) => sendSuccess(res, await service.createType(req.body, { user: req.user }), { status: 201 }));
export const update = asyncHandler(async (req, res) => sendSuccess(res, await service.updateType(req.params.id, req.body)));
export const remove = asyncHandler(async (req, res) => {
  await service.deleteType(req.params.id);
  sendSuccess(res, { message: 'Session type deleted' });
});
