import ApiError from '#common/utils/ApiError';
import { SYSTEM_ROLES } from '#common/constants/roles';
import { toSkip } from '#common/utils/pagination';
import { revokeUserSessions } from '#common/utils/session';
import User from '#features/user/user.model';
import Role from '#features/role/role.model';

export async function listCustomers({ page, limit, isActive }) {
  const role = await Role.findOne({ slug: SYSTEM_ROLES.CUSTOMER }).select('_id');
  const filter = { role: role._id, ...(isActive !== undefined && { isActive }) };
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(toSkip({ page, limit })).limit(limit),
    User.countDocuments(filter),
  ]);
  return { items, total };
}

async function loadCustomer(id) {
  const user = await User.findById(id).populate('role');
  if (!user || user.role?.isStaff) throw ApiError.notFound('Customer not found');
  return user;
}

export const getCustomer = loadCustomer;

export async function setCustomerStatus(id, isActive) {
  const user = await loadCustomer(id);
  user.isActive = isActive;
  await user.save();
  if (!isActive) await revokeUserSessions(user.id);
  return user;
}
