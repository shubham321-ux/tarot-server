import { Router } from 'express';
import { validate } from '#common/middleware/validate';
import { authenticate } from '#common/middleware/authenticate';
import { loginLimiter, registerLimiter, sensitiveLimiter } from '#common/middleware/rateLimit';
import * as ctl from '#features/auth/auth.controller';
import { registerSchema, loginSchema, changePasswordSchema, sessionIdParam } from '#features/auth/auth.validation';

const router = Router();
const authed = authenticate({ allowPasswordChange: true });

router.get('/csrf', ctl.csrf);
router.post('/register', registerLimiter, validate({ body: registerSchema }), ctl.register);
router.post('/login', loginLimiter, validate({ body: loginSchema }), ctl.login);

router.post('/logout', authed, ctl.logout);
router.post('/logout-all', authed, ctl.logoutAll);
router.get('/me', authed, ctl.me);
router.post('/change-password', authed, sensitiveLimiter, validate({ body: changePasswordSchema }), ctl.changePassword);
router.get('/sessions', authed, ctl.sessions);
router.delete('/sessions/:id', authed, validate({ params: sessionIdParam }), ctl.revokeSession);

export default router;
