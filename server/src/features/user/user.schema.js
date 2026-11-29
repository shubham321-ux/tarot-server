import User from '#features/user/user.model';
import { doc, oid, bool, date, str, optStr, int } from '#common/db/schemaHelpers';

export default {
  Model: User,
  jsonSchema: doc(
    {
      name: str(80, 2),
      // lowercase only, matches what Mongoose stores
      email: { bsonType: 'string', maxLength: 254, pattern: '^[^\\s@A-Z]+@[^\\s@A-Z]+$' },
      phone: optStr(20),
      // The database itself refuses anything that is not an argon2id hash (a plaintext password can never be saved).
      password: { bsonType: 'string', pattern: '^\\$argon2id\\$', maxLength: 512 },
      role: oid,
      isActive: bool,
      isEmailVerified: bool,
      mustChangePassword: bool,
      failedLoginAttempts: int(0, 1000),
      lockUntil: date,
      lastLoginAt: date,
      passwordChangedAt: date,
      createdBy: oid,
    },
    ['name', 'email', 'password', 'role', 'isActive'],
  ),
};
