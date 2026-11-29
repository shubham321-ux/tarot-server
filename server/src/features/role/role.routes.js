import { Router } from 'express';
import { authenticate } from '#common/middleware/authenticate';
import { requirePermission } from '#common/middleware/authorize';
import { validate } from '#common/middleware/validate';
import { idParam } from '#common/validators/common';
import { PERMISSIONS } from '#common/constants/permissions';
import * as ctl from '#features/role/role.controller';
import { createRoleSchema, updateRoleSchema } from '#features/role/role.validation';

const router = Router();
router.use(authenticate());

router.get('/', requirePermission(PERMISSIONS.ROLE.READ), ctl.list);
router.get('/permissions', requirePermission(PERMISSIONS.ROLE.READ), ctl.permissions);
router.get('/:id', requirePermission(PERMISSIONS.ROLE.READ), validate({ params: idParam }), ctl.get);
router.post('/', requirePermission(PERMISSIONS.ROLE.CREATE), validate({ body: createRoleSchema }), ctl.create);
router.patch('/:id', requirePermission(PERMISSIONS.ROLE.UPDATE), validate({ params: idParam, body: updateRoleSchema }), ctl.update);
router.delete('/:id', requirePermission(PERMISSIONS.ROLE.DELETE), validate({ params: idParam }), ctl.remove);

export default router;
