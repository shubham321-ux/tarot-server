import asyncHandler from '#common/utils/asyncHandler';
import { sendSuccess } from '#common/utils/response';
import * as service from '#features/availability/availability.service';

export const get = asyncHandler(async (req, res) => sendSuccess(res, { ...(await service.getSettings()).toJSON(), stepMinutes: service.STEP() }));
export const update = asyncHandler(async (req, res) => sendSuccess(res, await service.updateSettings(req.body, { user: req.user })));
export const listTimeOff = asyncHandler(async (req, res) => sendSuccess(res, await service.listTimeOff()));
export const createTimeOff = asyncHandler(async (req, res) => sendSuccess(res, await service.createTimeOff(req.body, { user: req.user }), { status: 201 }));
export const deleteTimeOff = asyncHandler(async (req, res) => {
  await service.deleteTimeOff(req.params.id);
  sendSuccess(res, { message: 'Time off removed' });
});
