import SessionType from '#features/sessiontype/sessiontype.model';
import { SESSION_MODES } from '#features/booking/booking.constants';
import { doc, oid, bool, str, optStr, int, paise, enumOf } from '#common/db/schemaHelpers';

export default {
  Model: SessionType,
  jsonSchema: doc(
    {
      name: str(100, 2),
      slug: { bsonType: 'string', maxLength: 140, pattern: '^[a-z0-9]+(-[a-z0-9]+)*$' },
      description: optStr(2000),
      durationMinutes: int(5, 480),
      bufferMinutes: int(0, 240),
      price: paise,
      mode: enumOf(SESSION_MODES),
      location: optStr(300),
      meetingLink: optStr(500),
      minNoticeHours: int(0, 720),
      maxAdvanceDays: int(1, 365),
      isActive: bool,
      sortOrder: int(0, 10_000),
      createdBy: oid,
    },
    ['name', 'slug', 'durationMinutes', 'price', 'mode', 'isActive'],
  ),
};
