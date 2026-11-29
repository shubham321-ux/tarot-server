import { Router } from 'express';
import { authenticate } from '#common/middleware/authenticate';
import { requirePermission } from '#common/middleware/authorize';
import { validate } from '#common/middleware/validate';
import { idParam } from '#common/validators/common';
import { PERMISSIONS } from '#common/constants/permissions';
import * as ctl from '#features/user/user.controller';
import { listUsersQuery, setStatusSchema } from '#features/user/user.validation';

const router = Router();
router.use(authenticate());

router.get('/', requirePermission(PERMISSIONS.USER.READ), validate({ query: listUsersQuery }), ctl.list);
router.get('/:id', requirePermission(PERMISSIONS.USER.READ), validate({ params: idParam }), ctl.get);
router.patch(
  '/:id/status',
  requirePermission(PERMISSIONS.USER.UPDATE),
  validate({ params: idParam, body: setStatusSchema }),
  ctl.setStatus,
);

export default router;
