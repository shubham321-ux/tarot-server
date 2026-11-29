import Role from '#features/role/role.model';
import { WILDCARD } from '#common/constants/permissions';
import { SYSTEM_ROLES } from '#common/constants/roles';

export const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

const SYSTEM_ROLE_DEFS = [
  { name: 'Super Admin', slug: SYSTEM_ROLES.SUPER_ADMIN, permissions: [WILDCARD], isStaff: true, description: 'Full access' },
  { name: 'Customer', slug: SYSTEM_ROLES.CUSTOMER, permissions: [], isStaff: false, description: 'Storefront customer' },
];

/** Idempotent. Called by `npm run seed`. */
export async function ensureSystemRoles() {
  for (const def of SYSTEM_ROLE_DEFS) {
    await Role.updateOne(
      { slug: def.slug },
      { $set: { ...def, isSystem: true } },
      { upsert: true, runValidators: true },
    );
  }
}
