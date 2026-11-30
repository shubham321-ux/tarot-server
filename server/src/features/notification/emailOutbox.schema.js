import EmailOutbox from '#features/notification/emailOutbox.model';
import { EMAIL_KINDS } from '#features/booking/booking.constants';
import { doc, oid, date, str, optStr, int, enumOf } from '#common/db/schemaHelpers';

export default {
  Model: EmailOutbox,
  jsonSchema: doc(
    {
      kind: enumOf(EMAIL_KINDS),
      role: enumOf(['customer', 'admin']),
      to: str(254, 3),
      booking: oid,
      bookingStartAt: date,
      idempotencyKey: str(200, 1),
      status: enumOf(['pending', 'sending', 'sent', 'failed', 'skipped', 'cancelled']),
      attempts: int(0, 100),
      nextAttemptAt: date,
      lockedAt: date,
      sentAt: date,
      providerId: optStr(100),
      subject: optStr(300),
      lastError: optStr(300),
      purgeAt: date,
    },
    ['kind', 'role', 'to', 'booking', 'bookingStartAt', 'idempotencyKey', 'status'],
  ),
};
