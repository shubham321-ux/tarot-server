import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '#common/middleware/authenticate';
import { validate } from '#common/middleware/validate';
import { objectId } from '#common/validators/common';
import * as ctl from '#features/wishlist/wishlist.controller';

const router = Router();
const productParam = z.object({ productId: objectId });
router.use(authenticate());

router.get('/', ctl.list);
router.put('/:productId', validate({ params: productParam }), ctl.add);
router.delete('/:productId', validate({ params: productParam }), ctl.remove);

export default router;
