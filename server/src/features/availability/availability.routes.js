import { Router } from 'express';
import { authenticate } from '#common/middleware/authenticate';
import { requirePermission } from '#common/middleware/authorize';
import { validate } from '#common/middleware/validate';
import { idParam } from '#common/validators/common';
import { PERMISSIONS } from '#common/constants/permissions';
import * as ctl from '#features/availability/availability.controller';
import { updateSettingsSchema, createTimeOffSchema } from '#features/availability/availability.validation';

// mounted at /booking-settings
const router = Router();
router.use(authenticate());

router.get('/', requirePermission(PERMISSIONS.AVAILABILITY.READ), ctl.get);
router.patch('/', requirePermission(PERMISSIONS.AVAILABILITY.UPDATE), validate({ body: updateSettingsSchema }), ctl.update);
router.get('/time-off', requirePermission(PERMISSIONS.AVAILABILITY.READ), ctl.listTimeOff);
router.post('/time-off', requirePermission(PERMISSIONS.AVAILABILITY.UPDATE), validate({ body: createTimeOffSchema }), ctl.createTimeOff);
router.delete('/time-off/:id', requirePermission(PERMISSIONS.AVAILABILITY.UPDATE), validate({ params: idParam }), ctl.deleteTimeOff);

export default router;
