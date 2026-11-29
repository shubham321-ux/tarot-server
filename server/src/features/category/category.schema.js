import Category from '#features/category/category.model';
import { doc, object, oid, bool, str, optStr, int, nullable } from '#common/db/schemaHelpers';

export default {
  Model: Category,
  jsonSchema: doc(
    {
      name: str(80, 2),
      slug: { bsonType: 'string', maxLength: 120, pattern: '^[a-z0-9]+(-[a-z0-9]+)*$' },
      description: optStr(500),
      image: object({ url: optStr(1000), key: optStr(300) }),
      parent: nullable(oid),
      sortOrder: int(0, 10_000),
      isActive: bool,
    },
    ['name', 'slug', 'isActive'],
  ),
};
