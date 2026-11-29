import asyncHandler from '#common/utils/asyncHandler';
import { sendSuccess } from '#common/utils/response';
import * as service from '#features/category/category.service';

export const listPublic = asyncHandler(async (req, res) => sendSuccess(res, await service.listPublicCategories()));
export const getBySlug = asyncHandler(async (req, res) => sendSuccess(res, await service.getBySlug(req.params.slug)));
export const listAll = asyncHandler(async (req, res) => sendSuccess(res, await service.listAllCategories()));
export const create = asyncHandler(async (req, res) => sendSuccess(res, await service.createCategory(req.body), { status: 201 }));
export const update = asyncHandler(async (req, res) => sendSuccess(res, await service.updateCategory(req.params.id, req.body)));
export const remove = asyncHandler(async (req, res) => {
  await service.deleteCategory(req.params.id);
  sendSuccess(res, { message: 'Category deleted' });
});
