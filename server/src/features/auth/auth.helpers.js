import argon2 from 'argon2';

// argon2id: memory-hard, the current OWASP recommendation.
const OPTIONS = { type: argon2.argon2id, memoryCost: 2 ** 16, timeCost: 3, parallelism: 1 };

export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;

export const hashPassword = (plain) => argon2.hash(plain, OPTIONS);
export const needsRehash = (hash) => argon2.needsRehash(hash, OPTIONS);
export async function verifyPassword(hash, plain) {
  try {
    return await argon2.verify(hash, plain);
  } catch {
    return false;
  }
}

// Burn the same CPU time for unknown emails so response time doesn't reveal valid accounts.
let dummyHash;
export async function burnTime(plain) {
  dummyHash ??= await hashPassword('timing-equalizer-password');
  await verifyPassword(dummyHash, plain);
}

export const isLocked = (user) => Boolean(user.lockUntil && user.lockUntil > new Date());

export const authPayload = (user, auth) => ({
  user,
  permissions: auth.isSuperAdmin ? ['*'] : [...auth.permissions],
  isSuperAdmin: auth.isSuperAdmin,
  isStaff: auth.isStaff,
});
