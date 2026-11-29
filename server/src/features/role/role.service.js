import ApiError from '#common/utils/ApiError';
import { SYSTEM_ROLES } from '#common/constants/roles';
import { PERMISSION_GROUPS } from '#common/constants/permissions';
import Role from '#features/role/role.model';
import User from '#features/user/user.model';
import { slugify } from '#features/role/role.helpers';

const noEscalation = (actor, perms) => {
  if (!actor.auth.canAll(perms)) {
    throw ApiError.forbidden('You cannot grant permissions you do not hold', { code: 'PRIVILEGE_ESCALATION' });
  }
};

export async function listRoles(actor) {
  const roles = await Role.find().sort({ isSystem: -1, name: 1 });
  return actor.auth.isSuperAdmin ? roles : roles.filter((r) => r.slug !== SYSTEM_ROLES.SUPER_ADMIN);
}

/** Catalog of permissions the acting user is allowed to hand out. */
export function listGrantablePermissions(actor) {
  const out = {};
  for (const [resource, actions] of Object.entries(PERMISSION_GROUPS)) {
    const allowed = actions.filter((a) => actor.auth.can(`${resource}:${a}`));
    if (allowed.length) out[resource] = allowed;
  }
  return out;
}

export async function getRole(id) {
  const role = await Role.findById(id);
  if (!role) throw ApiError.notFound('Role not found');
  return role;
}

export async function createRole(data, actor) {
  noEscalation(actor, data.permissions);
  const slug = slugify(data.name);
  if (!slug) throw ApiError.badRequest('Invalid role name');
  return Role.create({ ...data, slug, isStaff: true, isSystem: false, createdBy: actor.user._id });
}

export async function updateRole(id, data, actor) {
  const role = await getRole(id);
  if (role.isSystem) throw ApiError.forbidden('System roles cannot be modified');
  // You must hold both the permissions being removed and the ones being added.
  noEscalation(actor, [...new Set([...role.permissions, ...(data.permissions ?? [])])]);
  role.set(data);
  await role.save();
  return role;
}

export async function deleteRole(id, actor) {
  const role = await getRole(id);
  if (role.isSystem) throw ApiError.forbidden('System roles cannot be deleted');
  noEscalation(actor, role.permissions);
  if (await User.exists({ role: role._id })) {
    throw ApiError.conflict('Role is assigned to users. Reassign them first.', { code: 'ROLE_IN_USE' });
  }
  await role.deleteOne();
}
