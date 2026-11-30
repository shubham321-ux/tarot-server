// Single source of truth for permissions.  Add a resource/action here and it
// becomes assignable to roles automatically.  Usage: PERMISSIONS.BLOG.CREATE
const RESOURCES = {
  user: ['read', 'update'],
  subadmin: ['create', 'read', 'update', 'delete'],
  role: ['create', 'read', 'update', 'delete'],
  upload: ['create', 'read', 'delete'],
  category: ['create', 'read', 'update', 'delete'],
  product: ['create', 'read', 'update', 'delete'],
  order: ['read', 'update', 'refund'],
  coupon: ['create', 'read', 'update', 'delete'],
  review: ['read', 'update', 'delete'],
  booking: ['read', 'update', 'delete', 'refund'],
  sessiontype: ['create', 'read', 'update', 'delete'],
  availability: ['read', 'update'],
  blog: ['create', 'read', 'update', 'delete', 'publish'],
  announcement: ['create', 'read', 'update', 'delete'],
};

export const PERMISSIONS = Object.freeze(
  Object.fromEntries(
    Object.entries(RESOURCES).map(([resource, actions]) => [
      resource.toUpperCase(),
      Object.freeze(Object.fromEntries(actions.map((a) => [a.toUpperCase(), `${resource}:${a}`]))),
    ]),
  ),
);

export const ALL_PERMISSIONS = Object.freeze(Object.values(PERMISSIONS).flatMap((o) => Object.values(o)));
export const PERMISSION_GROUPS = RESOURCES;
export const WILDCARD = '*'; // only the system super_admin role
