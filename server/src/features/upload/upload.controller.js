import asyncHandler from '#common/utils/asyncHandler';
import ApiError from '#common/utils/ApiError';
import { sendSuccess } from '#common/utils/response';
import { pageMeta } from '#common/utils/pagination';
import * as service from '#features/upload/upload.service';

export const upload = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('Attach an image in the "file" field', { code: 'NO_FILE' });
  sendSuccess(res, await service.saveImage(req.file, req.body, req.user), { status: 201 });
});

export const list = asyncHandler(async (req, res) => {
  const { items, total } = await service.listMedia(req.query);
  sendSuccess(res, items, { meta: pageMeta(req.query.page, req.query.limit, total) });
});

export const remove = asyncHandler(async (req, res) => {
  await service.deleteMedia(req.params.id);
  sendSuccess(res, { message: 'File deleted' });
});
