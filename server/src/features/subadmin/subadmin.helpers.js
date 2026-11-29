import ApiError from '#common/utils/ApiError';
import { SYSTEM_ROLES } from '#common/constants/roles';
import User from '#features/user/user.model';
import Role from '#features/role/role.model';

/** A role a sub-admin may be given: staff, not super_admin, and ⊆ the actor's own permissions. */
export async function loadAssignableRole(roleId, actor) {
  const role = await Role.findById(roleId);
  if (!role || !role.isStaff) throw ApiError.badRequest('Invalid role', { code: 'INVALID_ROLE' });
  if (role.slug === SYSTEM_ROLES.SUPER_ADMIN) throw ApiError.forbidden('The super admin role cannot be assigned');
  if (!actor.auth.canAll(role.permissions)) {
    throw ApiError.forbidden('You cannot assign a role with permissions you do not hold', { code: 'PRIVILEGE_ESCALATION' });
  }
  return role;
}

/** Target must be a staff user the actor is allowed to manage. */
export async function loadManageableTarget(id, actor) {
  const target = await User.findById(id).populate('role');
  if (!target || !target.role?.isStaff) throw ApiError.notFound('Sub-admin not found');
  if (target.id === actor.user.id) throw ApiError.forbidden('You cannot manage your own account here');
  if (target.role.slug === SYSTEM_ROLES.SUPER_ADMIN) throw ApiError.forbidden('The super admin cannot be modified');
  if (!actor.auth.canAll(target.role.permissions)) {
    throw ApiError.forbidden('This user has permissions you do not hold', { code: 'PRIVILEGE_ESCALATION' });
  }
  return target;
}
