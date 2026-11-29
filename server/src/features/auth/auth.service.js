import ApiError from '#common/utils/ApiError';
import { SYSTEM_ROLES } from '#common/constants/roles';
import User from '#features/user/user.model';
import Role from '#features/role/role.model';
import {
  hashPassword, verifyPassword, needsRehash, burnTime, isLocked, MAX_FAILED_ATTEMPTS, LOCK_MINUTES,
} from '#features/auth/auth.helpers';

export async function register(data) {
  const role = await Role.findOne({ slug: SYSTEM_ROLES.CUSTOMER });
  if (!role) throw new ApiError(500, 'System roles are not seeded. Run: npm run seed');
  if (await User.exists({ email: data.email })) {
    throw ApiError.conflict('Email already registered', { code: 'EMAIL_TAKEN' });
  }
  return User.create({ ...data, password: await hashPassword(data.password), role: role._id });
}

export async function verifyCredentials({ email, password }) {
  const invalid = () => ApiError.unauthorized('Invalid email or password', { code: 'INVALID_CREDENTIALS' });

  const user = await User.findOne({ email }).select('+password +failedLoginAttempts +lockUntil');
  if (!user) {
    await burnTime(password);
    throw invalid();
  }
  if (isLocked(user)) {
    throw new ApiError(423, 'Account temporarily locked. Try again later.', { code: 'ACCOUNT_LOCKED' });
  }

  if (!(await verifyPassword(user.password, password))) {
    const updated = await User.findByIdAndUpdate(user._id, { $inc: { failedLoginAttempts: 1 } }, { new: true }).select('+failedLoginAttempts');
    if (updated.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
      await User.updateOne({ _id: user._id }, { $set: { failedLoginAttempts: 0, lockUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) } });
    }
    throw invalid();
  }

  if (!user.isActive) throw ApiError.forbidden('This account has been disabled', { code: 'ACCOUNT_DISABLED' });

  const set = { failedLoginAttempts: 0, lastLoginAt: new Date() };
  if (needsRehash(user.password)) set.password = await hashPassword(password);
  await User.updateOne({ _id: user._id }, { $set: set, $unset: { lockUntil: 1 } });

  return User.findById(user._id).populate('role');
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+password');
  if (!(await verifyPassword(user.password, currentPassword))) {
    throw ApiError.badRequest('Current password is incorrect', { code: 'WRONG_PASSWORD' });
  }
  user.password = await hashPassword(newPassword);
  user.passwordChangedAt = new Date();
  user.mustChangePassword = false;
  await user.save();
}
