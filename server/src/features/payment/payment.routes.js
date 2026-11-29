import { Router } from 'express';
import { authenticate } from '#common/middleware/authenticate';
import { validate } from '#common/middleware/validate';
import { sensitiveLimiter } from '#common/middleware/rateLimit';
import * as ctl from '#features/payment/payment.controller';
import { verifyPaymentSchema } from '#features/payment/payment.validation';

// Authenticated + CSRF-protected (mounted under /api/v1).
const router = Router();
router.post('/razorpay/verify', authenticate(), sensitiveLimiter, validate({ body: verifyPaymentSchema }), ctl.verify);
export default router;

// Public, signature-verified. Mounted in app.js BEFORE session + CSRF (Razorpay has no cookie/token).
export const webhookRouter = Router();
webhookRouter.post('/', ctl.webhook);
