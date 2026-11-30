import { BookingSettings, TimeOff } from '#features/availability/availability.model';
import { doc, object, oid, date, str, optStr, int, arrayOf } from '#common/db/schemaHelpers';

const hm = { bsonType: 'string', pattern: '^([01][0-9]|2[0-3]):[0-5][0-9]$' };

export const bookingSettings = {
  Model: BookingSettings,
  jsonSchema: doc(
    {
      key: str(40, 1),
      timezone: str(60, 1),
      weekly: arrayOf(object({ day: int(0, 6), windows: arrayOf(object({ start: hm, end: hm }, ['start', 'end']), { maxItems: 4 }) }, ['day', 'windows']), { minItems: 7, maxItems: 7 }),
      updatedBy: oid,
    },
    ['key', 'timezone', 'weekly'],
  ),
};

export const timeOff = {
  Model: TimeOff,
  jsonSchema: doc({ startAt: date, endAt: date, reason: optStr(200), createdBy: oid }, ['startAt', 'endAt']),
  expr: { $gt: ['$endAt', '$startAt'] },
};
