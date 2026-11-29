import asyncHandler from '#common/utils/asyncHandler';
import ApiError from '#common/utils/ApiError';
import { sendSuccess } from '#common/utils/response';
import { pageMeta } from '#common/utils/pagination';
import * as service from '#features/order/order.service';
import { idempotencyHeader } from '#features/order/order.validation';

const paged = (res, req, { items, total }) => sendSuccess(res, items, { meta: pageMeta(req.query.page, req.query.limit, total) });

export const create = asyncHandler(async (req, res) => {
  const key = idempotencyHeader.safeParse(req.get('idempotency-key') || undefined);
  if (!key.success) throw ApiError.badRequest('Invalid Idempotency-Key header (8-80 letters, digits, - or _)');
  const { order, payment, replayed } = await service.createOrder(req.user, req.body, key.data);
  sendSuccess(res, { order, payment }, { status: replayed ? 200 : 201 });
});

export const listMine = asyncHandler(async (req, res) => paged(res, req, await service.listMine(req.user._id, req.query)));
export const getMine = asyncHandler(async (req, res) => sendSuccess(res, await service.getMine(req.user._id, req.params.id)));
export const paymentParams = asyncHandler(async (req, res) => sendSuccess(res, await service.getMinePaymentParams(req.user._id, req.params.id)));
export const cancelMine = asyncHandler(async (req, res) => sendSuccess(res, await service.cancelMine(req.user._id, req.params.id, req.body.reason)));

export const adminList = asyncHandler(async (req, res) => paged(res, req, await service.listAdmin(req.query)));
export const adminGet = asyncHandler(async (req, res) => sendSuccess(res, await service.getAdmin(req.params.id)));
export const stats = asyncHandler(async (req, res) => sendSuccess(res, await service.stats(req.query.days)));
export const updateStatus = asyncHandler(async (req, res) =>
  sendSuccess(res, await service.updateStatus(req.params.id, req.body, { user: req.user })),
);
export const refund = asyncHandler(async (req, res) => sendSuccess(res, await service.refundOrder(req.params.id, req.body.reason)));
