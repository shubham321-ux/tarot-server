import { Router } from 'express';
import { authenticate } from '#common/middleware/authenticate';
import { requirePermission } from '#common/middleware/authorize';
import { validate } from '#common/middleware/validate';
import { publicCache } from '#common/middleware/cache';
import { idParam, slugParam } from '#common/validators/common';
import { PERMISSIONS } from '#common/constants/permissions';
import * as ctl from '#features/product/product.controller';
import { createProductSchema, updateProductSchema, stockSchema, listProductsQuery, adminListQuery } from '#features/product/product.validation';

const router = Router();
const auth = authenticate();

// ---- admin (declared first so "/admin/..." is never read as a :slug) ----
router.get('/admin/list', auth, requirePermission(PERMISSIONS.PRODUCT.READ), validate({ query: adminListQuery }), ctl.adminList);
router.get('/admin/:id', auth, requirePermission(PERMISSIONS.PRODUCT.READ), validate({ params: idParam }), ctl.adminGet);
router.post('/', auth, requirePermission(PERMISSIONS.PRODUCT.CREATE), validate({ body: createProductSchema }), ctl.create);
router.patch('/:id', auth, requirePermission(PERMISSIONS.PRODUCT.UPDATE), validate({ params: idParam, body: updateProductSchema }), ctl.update);
router.patch('/:id/stock', auth, requirePermission(PERMISSIONS.PRODUCT.UPDATE), validate({ params: idParam, body: stockSchema }), ctl.stock);
router.delete('/:id', auth, requirePermission(PERMISSIONS.PRODUCT.DELETE), validate({ params: idParam }), ctl.remove);

// ---- public ----
router.get('/', publicCache(30), validate({ query: listProductsQuery }), ctl.list);
router.get('/filters', publicCache(), ctl.filters);
router.get('/:slug', publicCache(), validate({ params: slugParam }), ctl.getBySlug);
router.get('/:slug/related', publicCache(), validate({ params: slugParam }), ctl.related);

export default router;
