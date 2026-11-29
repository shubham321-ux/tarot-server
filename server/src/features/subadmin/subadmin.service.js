import mongoose from 'mongoose';
import ApiError from '#common/utils/ApiError';
import { SYSTEM_ROLES } from '#common/constants/roles';
import { toSkip } from '#common/utils/pagination';
import { revokeUserSessions } from '#common/utils/session';
import User from '#features/user/user.model';
import Role from '#features/role/role.model';
import { hashPassword } from '#features/auth/auth.helpers';
import { loadAssignableRole, loadManageableTarget } from '#features/subadmin/subadmin.helpers';

const populateRole = (q) => q.populate('role', 'name slug permissions');

export async function createSubAdmin(data, actor) {
  const role = await loadAssignableRole(data.roleId, actor);
  if (await User.exists({ email: data.email })) throw ApiError.conflict('Email already registered', { code: 'EMAIL_TAKEN' });

  const user = await User.create({
    name: data.name,
    email: data.email,
    phone: data.phone,
    password: await hashPassword(data.password),
    role: role._id,
    mustChangePassword: true, // owner sets a temporary password; sub-admin must replace it
    isEmailVerified: true,
    createdBy: actor.user._id,
  });
  return populateRole(User.findById(user._id));
}

export async function listSubAdmins({ page, limit }) {
  const staffRoles = await Role.find({
    isStaff: true,
    slug: mongoose.trusted({ $ne: SYSTEM_ROLES.SUPER_ADMIN }),
  }).select('_id');
  const filter = { role: mongoose.trusted({ $in: staffRoles.map((r) => r._id) }) };

  const [items, total] = await Promise.all([
    populateRole(User.find(filter).sort({ createdAt: -1 }).skip(toSkip({ page, limit })).limit(limit)),
    User.countDocuments(filter),
  ]);
  return { items, total };
}

export const getSubAdmin = async (id) => {
  const user = await populateRole(User.findById(id));
  if (!user || !user.role?.isStaff || user.role.slug === SYSTEM_ROLES.SUPER_ADMIN) throw ApiError.notFound('Sub-admin not found');
  return user;
};

export async function updateSubAdmin(id, data, actor) {
  const target = await loadManageableTarget(id, actor);
  if (data.roleId) target.role = (await loadAssignableRole(data.roleId, actor))._id;
  if (data.name !== undefined) target.name = data.name;
  if (data.phone !== undefined) target.phone = data.phone;
  if (data.isActive !== undefined) target.isActive = data.isActive;
  await target.save();
  if (data.isActive === false) await revokeUserSessions(target.id);
  return populateRole(User.findById(target._id));
}

export async function resetSubAdminPassword(id, newPassword, actor) {
  const target = await loadManageableTarget(id, actor);
  await User.updateOne(
    { _id: target._id },
    { $set: { password: await hashPassword(newPassword), mustChangePassword: true, passwordChangedAt: new Date(), failedLoginAttempts: 0 }, $unset: { lockUntil: 1 } },
  );
  await revokeUserSessions(target.id);
}

export async function deleteSubAdmin(id, actor) {
  const target = await loadManageableTarget(id, actor);
  await target.deleteOne();
  await revokeUserSessions(target.id);
}
