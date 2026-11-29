import ApiError from '#common/utils/ApiError';

/** Requires ALL listed permissions. Super admin (wildcard) always passes. */
export const requirePermission =
  (...perms) =>
  (req, res, next) => {
    if (!req.auth) return next(ApiError.unauthorized());
    if (!req.auth.canAll(perms)) return next(ApiError.forbidden('You do not have permission to do this', { code: 'FORBIDDEN' }));
    next();
  };

/** Requires at least ONE of the listed permissions. */
export const requireAnyPermission =
  (...perms) =>
  (req, res, next) => {
    if (!req.auth) return next(ApiError.unauthorized());
    if (!perms.some((p) => req.auth.can(p))) return next(ApiError.forbidden('You do not have permission to do this', { code: 'FORBIDDEN' }));
    next();
  };

export const requireStaff = (req, res, next) =>
  req.auth?.isStaff ? next() : next(ApiError.forbidden('Staff access only', { code: 'FORBIDDEN' }));
