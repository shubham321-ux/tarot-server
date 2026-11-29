import { Router } from 'express';
import { authenticate } from '#common/middleware/authenticate';
import { requirePermission } from '#common/middleware/authorize';
import { validate } from '#common/middleware/validate';
import { sensitiveLimiter } from '#common/middleware/rateLimit';
import { idParam } from '#common/validators/common';
import { PERMISSIONS } from '#common/constants/permissions';
import * as ctl from '#features/order/order.controller';
import {
  createOrderSchema, cancelOrderSchema, updateStatusSchema, refundSchema, myOrdersQuery, adminOrdersQuery, statsQuery,
} from '#features/order/order.validation';

const router = Router();
router.use(authenticate());

// ---- customer ----
router.post('/', sensitiveLimiter, validate({ body: createOrderSchema }), ctl.create);
router.get('/mine', validate({ query: myOrdersQuery }), ctl.listMine);
router.get('/mine/:id', validate({ params: idParam }), ctl.getMine);
router.get('/mine/:id/payment', validate({ params: idParam }), ctl.paymentParams);
router.post('/mine/:id/cancel', validate({ params: idParam, body: cancelOrderSchema }), ctl.cancelMine);

// ---- admin ----
router.get('/stats', requirePermission(PERMISSIONS.ORDER.READ), validate({ query: statsQuery }), ctl.stats);
router.get('/', requirePermission(PERMISSIONS.ORDER.READ), validate({ query: adminOrdersQuery }), ctl.adminList);
router.get('/:id', requirePermission(PERMISSIONS.ORDER.READ), validate({ params: idParam }), ctl.adminGet);
router.patch('/:id/status', requirePermission(PERMISSIONS.ORDER.UPDATE), validate({ params: idParam, body: updateStatusSchema }), ctl.updateStatus);
router.post('/:id/refund', requirePermission(PERMISSIONS.ORDER.REFUND), validate({ params: idParam, body: refundSchema }), ctl.refund);

export default router;
