import asyncHandler from '#common/utils/asyncHandler';
import ApiError from '#common/utils/ApiError';
import { sendSuccess } from '#common/utils/response';
import { pageMeta } from '#common/utils/pagination';
import SessionType from '#features/sessiontype/sessiontype.model';
import * as service from '#features/booking/booking.service';
import * as availability from '#features/availability/availability.service';
import { idempotencyHeader } from '#features/order/order.validation';
import { toCustomerBooking } from '#features/booking/booking.helpers';

const paged = (res, req, { items, total }) => sendSuccess(res, items, { meta: pageMeta(req.query.page, req.query.limit, total) });
const activeType = async (id) => {
  const t = await SessionType.findOne({ _id: id, isActive: true });
  if (!t) throw ApiError.notFound('Session type not found');
  return t;
};
const iso = (r) => ({ timezone: r.timezone, slots: r.slots.map((ms) => new Date(ms).toISOString()) });

// ---- public calendar ----
export const availableDays = asyncHandler(async (req, res) => sendSuccess(res, await availability.getAvailableDays(await activeType(req.query.sessionTypeId), req.query.month)));
export const slots = asyncHandler(async (req, res) => sendSuccess(res, iso(await availability.getSlotsForDate(await activeType(req.query.sessionTypeId), req.query.date))));

// ---- customer ----
export const create = asyncHandler(async (req, res) => {
  const key = idempotencyHeader.safeParse(req.get('idempotency-key') || undefined);
  if (!key.success) throw ApiError.badRequest('Invalid Idempotency-Key header (8-80 letters, digits, - or _)');
  const { booking, payment, replayed } = await service.createBooking(req.user, req.body, key.data);
  sendSuccess(res, { booking, payment }, { status: replayed ? 200 : 201 });
});
export const listMine = asyncHandler(async (req, res) => paged(res, req, await service.listMine(req.user._id, req.query)));
export const getMine = asyncHandler(async (req, res) => sendSuccess(res, await service.getMine(req.user._id, req.params.id)));
export const paymentParams = asyncHandler(async (req, res) => sendSuccess(res, await service.getMinePaymentParams(req.user._id, req.params.id)));
export const verifyPayment = asyncHandler(async (req, res) => sendSuccess(res, await service.verifyPayment(req.user._id, req.params.id, req.body)));
export const mineSlots = asyncHandler(async (req, res) => sendSuccess(res, await service.slotsForMine(req.user._id, req.params.id, req.query.date)));
export const cancelMine = asyncHandler(async (req, res) =>
  sendSuccess(res, toCustomerBooking(await service.cancelBooking(req.params.id, { by: 'customer', actorId: req.user._id, ownerId: req.user._id, reason: req.body.reason }))),
);
export const rescheduleMine = asyncHandler(async (req, res) =>
  sendSuccess(res, toCustomerBooking(await service.rescheduleBooking(req.params.id, req.body.startAt, { by: 'customer', actorId: req.user._id, ownerId: req.user._id }))),
);

// ---- admin ----
export const adminList = asyncHandler(async (req, res) => paged(res, req, await service.listAdmin(req.query)));
export const adminGet = asyncHandler(async (req, res) => sendSuccess(res, await service.getAdmin(req.params.id)));
export const summary = asyncHandler(async (req, res) => sendSuccess(res, await service.summary()));
export const adminSlots = asyncHandler(async (req, res) => {
  const { sessionTypeId, date, bookingId } = req.query;
  const type = await SessionType.findById(sessionTypeId);
  if (!type) throw ApiError.notFound('Session type not found');
  sendSuccess(res, iso(await availability.getSlotsForDate(type, date, { ignoreBookingId: bookingId })));
});
export const update = asyncHandler(async (req, res) => sendSuccess(res, await service.updateBooking(req.params.id, req.body)));
export const setStatus = asyncHandler(async (req, res) => sendSuccess(res, await service.setStatus(req.params.id, req.body, req.user._id)));
export const adminCancel = asyncHandler(async (req, res) => sendSuccess(res, await service.cancelBooking(req.params.id, { by: 'admin', actorId: req.user._id, reason: req.body.reason, refund: req.body.refund })));
export const adminReschedule = asyncHandler(async (req, res) => sendSuccess(res, await service.rescheduleBooking(req.params.id, req.body.startAt, { by: 'admin', actorId: req.user._id, force: req.body.force })));
export const refund = asyncHandler(async (req, res) => sendSuccess(res, await service.refundBooking(req.params.id, req.body.reason)));
