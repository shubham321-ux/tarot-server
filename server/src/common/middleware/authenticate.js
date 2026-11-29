import asyncHandler from '#common/utils/asyncHandler';
import ApiError from '#common/utils/ApiError';
import { buildAuthContext } from '#common/utils/permissions';
import { destroySession, clearSessionCookie } from '#common/utils/session';
import User from '#features/user/user.model';

/**
 * Loads the user + role from MongoDB on EVERY request, so role/permission changes,
 * deactivation and password resets take effect immediately (true stateful auth).
 */
export const authenticate = ({ allowPasswordChange = false } = {}) =>
  asyncHandler(async (req, res, next) => {
    const userId = req.session?.userId;
    if (!userId) throw ApiError.unauthorized();

    const user = await User.findById(userId).populate('role');
    if (!user || !user.isActive) {
      await destroySession(req).catch(() => {});
      clearSessionCookie(res);
      throw ApiError.unauthorized('Session is no longer valid', { code: 'SESSION_INVALID' });
    }

    if (user.mustChangePassword && !allowPasswordChange) {
      throw ApiError.forbidden('You must change your password first', { code: 'PASSWORD_CHANGE_REQUIRED' });
    }

    req.user = user;
    req.auth = buildAuthContext(user);
    next();
  });
