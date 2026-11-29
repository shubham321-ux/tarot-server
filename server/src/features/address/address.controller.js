import asyncHandler from '#common/utils/asyncHandler';
import { sendSuccess } from '#common/utils/response';
import * as service from '#features/address/address.service';

export const list = asyncHandler(async (req, res) => sendSuccess(res, await service.listAddresses(req.user._id)));
export const get = asyncHandler(async (req, res) => sendSuccess(res, await service.getAddress(req.user._id, req.params.id)));
export const create = asyncHandler(async (req, res) => sendSuccess(res, await service.createAddress(req.user._id, req.body), { status: 201 }));
export const update = asyncHandler(async (req, res) => sendSuccess(res, await service.updateAddress(req.user._id, req.params.id, req.body)));
export const remove = asyncHandler(async (req, res) => {
  await service.deleteAddress(req.user._id, req.params.id);
  sendSuccess(res, { message: 'Address deleted' });
});
