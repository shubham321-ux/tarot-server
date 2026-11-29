import asyncHandler from '#common/utils/asyncHandler';
import { sendSuccess } from '#common/utils/response';
import { pageMeta } from '#common/utils/pagination';
import * as service from '#features/product/product.service';

const actorOf = (req) => ({ user: req.user, auth: req.auth });
const paged = (res, req, { items, total }) => sendSuccess(res, items, { meta: pageMeta(req.query.page, req.query.limit, total) });

export const list = asyncHandler(async (req, res) => paged(res, req, await service.listPublic(req.query)));
export const filters = asyncHandler(async (req, res) => sendSuccess(res, await service.getFilters()));
export const getBySlug = asyncHandler(async (req, res) => sendSuccess(res, await service.getPublicBySlug(req.params.slug)));
export const related = asyncHandler(async (req, res) => sendSuccess(res, await service.listRelated(req.params.slug)));

export const adminList = asyncHandler(async (req, res) => paged(res, req, await service.listAdmin(req.query)));
export const adminGet = asyncHandler(async (req, res) => sendSuccess(res, await service.getAdmin(req.params.id)));
export const create = asyncHandler(async (req, res) => sendSuccess(res, await service.createProduct(req.body, actorOf(req)), { status: 201 }));
export const update = asyncHandler(async (req, res) => sendSuccess(res, await service.updateProduct(req.params.id, req.body)));
export const stock = asyncHandler(async (req, res) => sendSuccess(res, await service.adjustStock(req.params.id, req.body)));
export const remove = asyncHandler(async (req, res) => {
  await service.deleteProduct(req.params.id);
  sendSuccess(res, { message: 'Product deleted' });
});
