import { Router } from 'express';
import { authenticate } from '#common/middleware/authenticate';
import { requirePermission } from '#common/middleware/authorize';
import { validate } from '#common/middleware/validate';
import { sensitiveLimiter } from '#common/middleware/rateLimit';
import { idParam } from '#common/validators/common';
import { PERMISSIONS } from '#common/constants/permissions';
import * as ctl from '#features/subadmin/subadmin.controller';
import {
  createSubAdminSchema, updateSubAdminSchema, resetPasswordSchema, listSubAdminsQuery,
} from '#features/subadmin/subadmin.validation';

const router = Router();
router.use(authenticate());

router.post('/', requirePermission(PERMISSIONS.SUBADMIN.CREATE), sensitiveLimiter, validate({ body: createSubAdminSchema }), ctl.create);
router.get('/', requirePermission(PERMISSIONS.SUBADMIN.READ), validate({ query: listSubAdminsQuery }), ctl.list);
router.get('/:id', requirePermission(PERMISSIONS.SUBADMIN.READ), validate({ params: idParam }), ctl.get);
router.patch('/:id', requirePermission(PERMISSIONS.SUBADMIN.UPDATE), validate({ params: idParam, body: updateSubAdminSchema }), ctl.update);
router.post(
  '/:id/reset-password',
  requirePermission(PERMISSIONS.SUBADMIN.UPDATE),
  sensitiveLimiter,
  validate({ params: idParam, body: resetPasswordSchema }),
  ctl.resetPassword,
);
router.delete('/:id', requirePermission(PERMISSIONS.SUBADMIN.DELETE), validate({ params: idParam }), ctl.remove);

export default router;
