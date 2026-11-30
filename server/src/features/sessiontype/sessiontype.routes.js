import { Router } from 'express';
import { authenticate } from '#common/middleware/authenticate';
import { requirePermission } from '#common/middleware/authorize';
import { validate } from '#common/middleware/validate';
import { publicCache } from '#common/middleware/cache';
import { idParam } from '#common/validators/common';
import { PERMISSIONS } from '#common/constants/permissions';
import * as ctl from '#features/sessiontype/sessiontype.controller';
import { createSessionTypeSchema, updateSessionTypeSchema } from '#features/sessiontype/sessiontype.validation';

const router = Router();
const auth = authenticate();

router.get('/', publicCache(60), ctl.listPublic); // what customers can book
router.get('/admin/all', auth, requirePermission(PERMISSIONS.SESSIONTYPE.READ), ctl.listAll);
router.post('/', auth, requirePermission(PERMISSIONS.SESSIONTYPE.CREATE), validate({ body: createSessionTypeSchema }), ctl.create);
router.patch('/:id', auth, requirePermission(PERMISSIONS.SESSIONTYPE.UPDATE), validate({ params: idParam, body: updateSessionTypeSchema }), ctl.update);
router.delete('/:id', auth, requirePermission(PERMISSIONS.SESSIONTYPE.DELETE), validate({ params: idParam }), ctl.remove);

export default router;
