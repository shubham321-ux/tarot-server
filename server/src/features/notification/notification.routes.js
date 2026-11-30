import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '#common/middleware/authenticate';
import { requirePermission } from '#common/middleware/authorize';
import { validate } from '#common/middleware/validate';
import { sensitiveLimiter } from '#common/middleware/rateLimit';
import { idParam, email } from '#common/validators/common';
import { paginationQuery } from '#common/utils/pagination';
import { PERMISSIONS } from '#common/constants/permissions';
import * as ctl from '#features/notification/notification.controller';

const router = Router();
router.use(authenticate());

const listQuery = paginationQuery.extend({ status: z.enum(['pending', 'sending', 'sent', 'failed', 'skipped', 'cancelled']).optional() });

router.get('/emails', requirePermission(PERMISSIONS.BOOKING.READ), validate({ query: listQuery }), ctl.list);
router.post('/emails/:id/retry', requirePermission(PERMISSIONS.BOOKING.UPDATE), validate({ params: idParam }), ctl.retry);
router.post('/test', requirePermission(PERMISSIONS.BOOKING.UPDATE), sensitiveLimiter, validate({ body: z.object({ to: email }).strict() }), ctl.test);

export default router;
