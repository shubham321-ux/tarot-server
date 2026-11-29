import { Router } from 'express';
import { authenticate } from '#common/middleware/authenticate';
import { requirePermission } from '#common/middleware/authorize';
import { validate } from '#common/middleware/validate';
import { publicCache } from '#common/middleware/cache';
import { idParam, slugParam } from '#common/validators/common';
import { PERMISSIONS } from '#common/constants/permissions';
import * as ctl from '#features/category/category.controller';
import { createCategorySchema, updateCategorySchema } from '#features/category/category.validation';

const router = Router();
const auth = authenticate();

// public
router.get('/', publicCache(), ctl.listPublic);
router.get('/slug/:slug', publicCache(), validate({ params: slugParam }), ctl.getBySlug);

// admin
router.get('/admin/all', auth, requirePermission(PERMISSIONS.CATEGORY.READ), ctl.listAll);
router.post('/', auth, requirePermission(PERMISSIONS.CATEGORY.CREATE), validate({ body: createCategorySchema }), ctl.create);
router.patch('/:id', auth, requirePermission(PERMISSIONS.CATEGORY.UPDATE), validate({ params: idParam, body: updateCategorySchema }), ctl.update);
router.delete('/:id', auth, requirePermission(PERMISSIONS.CATEGORY.DELETE), validate({ params: idParam }), ctl.remove);

export default router;
