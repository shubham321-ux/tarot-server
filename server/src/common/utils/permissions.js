import { WILDCARD } from '#common/constants/permissions';

/** Build a request-scoped auth context from a user whose `role` is populated. */
export function buildAuthContext(user) {
  const perms = user.role?.permissions ?? [];
  const isSuperAdmin = perms.includes(WILDCARD);
  const permissions = new Set(perms);
  return {
    isSuperAdmin,
    isStaff: Boolean(user.role?.isStaff),
    permissions,
    can: (p) => isSuperAdmin || permissions.has(p),
    canAll(list) {
      return list.every((p) => this.can(p));
    },
  };
}
