import Coupon from '#features/coupon/coupon.model';
import { doc, oid, bool, date, optStr, int, paise, enumOf } from '#common/db/schemaHelpers';

export default {
  Model: Coupon,
  jsonSchema: {
    ...doc(
      {
        code: { bsonType: 'string', pattern: '^[A-Z0-9_-]{3,30}$' },
        description: optStr(200),
        type: enumOf(['percent', 'flat']),
        value: int(1, 1_000_000_000),
        minOrder: paise,
        maxDiscount: int(1, 1_000_000_000),
        usageLimit: int(1, 10_000_000),
        perUserLimit: int(1, 1000),
        usedCount: int(0),
        startsAt: date,
        expiresAt: date,
        isActive: bool,
        createdBy: oid,
      },
      ['code', 'type', 'value', 'perUserLimit', 'usedCount', 'isActive'],
    ),
    // percent coupons can never exceed 100
    anyOf: [
      { properties: { type: { enum: ['flat'] } } },
      { properties: { type: { enum: ['percent'] }, value: { maximum: 100 } } },
    ],
  },
  // a coupon can never be redeemed more often than its limit
  expr: {
    $or: [
      { $in: [{ $type: '$usageLimit' }, ['missing', 'null']] },
      { $lte: ['$usedCount', '$usageLimit'] },
    ],
  },
};
