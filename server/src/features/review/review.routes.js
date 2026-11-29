import { Router } from 'express';
import { authenticate } from '#common/middleware/authenticate';
import { requirePermission } from '#common/middleware/authorize';
import { validate } from '#common/middleware/validate';
import { publicCache } from '#common/middleware/cache';
import { idParam } from '#common/validators/common';
import { PERMISSIONS } from '#common/constants/permissions';
import * as ctl from '#features/review/review.controller';
import {
  createReviewSchema, updateReviewSchema, visibilitySchema, productParam, listReviewsQuery, adminReviewsQuery,
} from '#features/review/review.validation';

const router = Router();
const auth = authenticate();

// public
router.get('/product/:productId', publicCache(30), validate({ params: productParam, query: listReviewsQuery }), ctl.listForProduct);

// customer (verified purchase enforced in the service)
router.post('/product/:productId', auth, validate({ params: productParam, body: createReviewSchema }), ctl.create);
router.patch('/:id', auth, validate({ params: idParam, body: updateReviewSchema }), ctl.update);
router.delete('/:id', auth, validate({ params: idParam }), ctl.remove); // owner, or review:delete permission

// moderation
router.get('/', auth, requirePermission(PERMISSIONS.REVIEW.READ), validate({ query: adminReviewsQuery }), ctl.adminList);
router.patch('/:id/visibility', auth, requirePermission(PERMISSIONS.REVIEW.UPDATE), validate({ params: idParam, body: visibilitySchema }), ctl.setVisibility);

export default router;
