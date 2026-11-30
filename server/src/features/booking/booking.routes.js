import { Router } from 'express';
import { authenticate } from '#common/middleware/authenticate';
import { requirePermission } from '#common/middleware/authorize';
import { validate } from '#common/middleware/validate';
import { publicCache } from '#common/middleware/cache';
import { sensitiveLimiter } from '#common/middleware/rateLimit';
import { idParam } from '#common/validators/common';
import { PERMISSIONS } from '#common/constants/permissions';
import * as ctl from '#features/booking/booking.controller';
import * as v from '#features/booking/booking.validation';

const router = Router();
const auth = authenticate();

// ---------- public calendar (what the customer sees before logging in) ----------
router.get('/availability', publicCache(30, 60), validate({ query: v.availabilityQuery }), ctl.availableDays);
router.get('/slots', publicCache(15, 30), validate({ query: v.slotsQuery }), ctl.slots);

// ---------- customer ----------
router.post('/', auth, sensitiveLimiter, validate({ body: v.createBookingSchema }), ctl.create);
router.get('/mine', auth, validate({ query: v.mineListQuery }), ctl.listMine);
router.get('/mine/:id', auth, validate({ params: idParam }), ctl.getMine);
router.get('/mine/:id/slots', auth, validate({ params: idParam, query: v.mineSlotsQuery }), ctl.mineSlots);
router.get('/mine/:id/payment', auth, validate({ params: idParam }), ctl.paymentParams);
router.post('/mine/:id/payment/verify', auth, sensitiveLimiter, validate({ params: idParam, body: v.verifyPaymentSchema }), ctl.verifyPayment);
router.post('/mine/:id/cancel', auth, validate({ params: idParam, body: v.customerCancelSchema }), ctl.cancelMine);
router.post('/mine/:id/reschedule', auth, sensitiveLimiter, validate({ params: idParam, body: v.customerRescheduleSchema }), ctl.rescheduleMine);

// ---------- admin (static paths first, then /:id) ----------
router.get('/summary', auth, requirePermission(PERMISSIONS.BOOKING.READ), ctl.summary);
router.get('/admin/slots', auth, requirePermission(PERMISSIONS.BOOKING.READ), validate({ query: v.adminSlotsQuery }), ctl.adminSlots);
router.get('/', auth, requirePermission(PERMISSIONS.BOOKING.READ), validate({ query: v.adminListQuery }), ctl.adminList);
router.get('/:id', auth, requirePermission(PERMISSIONS.BOOKING.READ), validate({ params: idParam }), ctl.adminGet);
router.patch('/:id', auth, requirePermission(PERMISSIONS.BOOKING.UPDATE), validate({ params: idParam, body: v.updateBookingSchema }), ctl.update);
router.post('/:id/status', auth, requirePermission(PERMISSIONS.BOOKING.UPDATE), validate({ params: idParam, body: v.statusSchema }), ctl.setStatus);
router.post('/:id/cancel', auth, requirePermission(PERMISSIONS.BOOKING.UPDATE), validate({ params: idParam, body: v.adminCancelSchema }), ctl.adminCancel);
router.post('/:id/reschedule', auth, requirePermission(PERMISSIONS.BOOKING.UPDATE), validate({ params: idParam, body: v.adminRescheduleSchema }), ctl.adminReschedule);
router.post('/:id/refund', auth, requirePermission(PERMISSIONS.BOOKING.REFUND), validate({ params: idParam, body: v.refundSchema }), ctl.refund);

export default router;
