import { Router } from 'express';
import { authenticate } from '#common/middleware/authenticate';
import { validate } from '#common/middleware/validate';
import { idParam } from '#common/validators/common';
import * as ctl from '#features/address/address.controller';
import { createAddressSchema, updateAddressSchema } from '#features/address/address.validation';

const router = Router();
router.use(authenticate());

router.get('/', ctl.list);
router.post('/', validate({ body: createAddressSchema }), ctl.create);
router.get('/:id', validate({ params: idParam }), ctl.get);
router.patch('/:id', validate({ params: idParam, body: updateAddressSchema }), ctl.update);
router.delete('/:id', validate({ params: idParam }), ctl.remove);

export default router;
