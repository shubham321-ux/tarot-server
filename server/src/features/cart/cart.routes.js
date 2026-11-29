import { Router } from 'express';
import { authenticate } from '#common/middleware/authenticate';
import { validate } from '#common/middleware/validate';
import * as ctl from '#features/cart/cart.controller';
import { addItemSchema, updateItemSchema, productIdParam, mergeCartSchema, cartQuery } from '#features/cart/cart.validation';

const router = Router();
router.use(authenticate());

router.get('/', validate({ query: cartQuery }), ctl.get);
router.post('/items', validate({ body: addItemSchema }), ctl.add);
router.post('/merge', validate({ body: mergeCartSchema }), ctl.merge);
router.patch('/items/:productId', validate({ params: productIdParam, body: updateItemSchema }), ctl.update);
router.delete('/items/:productId', validate({ params: productIdParam }), ctl.remove);
router.delete('/', ctl.clear);

export default router;
