import Role from '#features/role/role.model';
import { ALL_PERMISSIONS, WILDCARD } from '#common/constants/permissions';
import { doc, oid, bool, str, optStr, arrayOf, enumOf } from '#common/db/schemaHelpers';

export default {
  Model: Role,
  jsonSchema: doc(
    {
      name: str(50, 2),
      slug: { bsonType: 'string', maxLength: 60, pattern: '^[a-z0-9_]+$' },
      description: optStr(200),
      permissions: arrayOf(enumOf([...ALL_PERMISSIONS, WILDCARD]), { uniqueItems: true, maxItems: ALL_PERMISSIONS.length + 1 }),
      isSystem: bool,
      isStaff: bool,
      createdBy: oid,
    },
    ['name', 'slug', 'permissions', 'isSystem', 'isStaff'],
  ),
};
