import { Router } from 'express';
import { authenticate } from '#common/middleware/authenticate';
import { requirePermission } from '#common/middleware/authorize';
import { validate } from '#common/middleware/validate';
import { sensitiveLimiter } from '#common/middleware/rateLimit';
import { idParam } from '#common/validators/common';
import { PERMISSIONS } from '#common/constants/permissions';
import * as ctl from '#features/coupon/coupon.controller';
import { createCouponSchema, updateCouponSchema, listCouponsQuery, validateCouponSchema } from '#features/coupon/coupon.validation';

const router = Router();
router.use(authenticate());

// shopper (rate limited: stops coupon-code guessing)
router.post('/validate', sensitiveLimiter, validate({ body: validateCouponSchema }), ctl.validate);

// admin
router.get('/', requirePermission(PERMISSIONS.COUPON.READ), validate({ query: listCouponsQuery }), ctl.list);
router.post('/', requirePermission(PERMISSIONS.COUPON.CREATE), validate({ body: createCouponSchema }), ctl.create);
router.get('/:id', requirePermission(PERMISSIONS.COUPON.READ), validate({ params: idParam }), ctl.get);
router.patch('/:id', requirePermission(PERMISSIONS.COUPON.UPDATE), validate({ params: idParam, body: updateCouponSchema }), ctl.update);
router.delete('/:id', requirePermission(PERMISSIONS.COUPON.DELETE), validate({ params: idParam }), ctl.remove);

export default router;
