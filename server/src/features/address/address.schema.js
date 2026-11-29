import Address from '#features/address/address.model';
import { doc, oid, bool, str, optStr } from '#common/db/schemaHelpers';

export default {
  Model: Address,
  jsonSchema: doc(
    {
      user: oid,
      label: optStr(30),
      fullName: str(80, 1),
      phone: { bsonType: 'string', pattern: '^\\+?[0-9]{7,15}$' },
      line1: str(150, 1),
      line2: optStr(150),
      landmark: optStr(100),
      city: str(60, 1),
      state: str(60, 1),
      postalCode: { bsonType: 'string', pattern: '^[1-9][0-9]{5}$' },
      country: str(2),
      isDefault: bool,
    },
    ['user', 'fullName', 'phone', 'line1', 'city', 'state', 'postalCode'],
  ),
};
