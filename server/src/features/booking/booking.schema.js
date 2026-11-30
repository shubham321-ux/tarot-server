import Booking from '#features/booking/booking.model';
import { BOOKING_STATUS, BOOKING_PAYMENT, SESSION_MODES } from '#features/booking/booking.constants';
import { doc, object, oid, bool, date, str, optStr, int, paise, arrayOf, enumOf, nullable } from '#common/db/schemaHelpers';

export default {
  Model: Booking,
  jsonSchema: doc(
    {
      bookingNumber: { bsonType: 'string', pattern: '^BK-[0-9]{8}-[A-HJ-NP-Z2-9]{6}$' },
      user: oid,
      sessionType: oid,
      idempotencyKey: optStr(80),
      session: object({ name: str(100, 1), mode: enumOf(SESSION_MODES), durationMinutes: int(5, 480), bufferMinutes: int(0, 240), location: optStr(300) }, ['name', 'mode', 'durationMinutes']),
      startAt: date,
      endAt: date,
      slots: arrayOf(date, { minItems: 1, maxItems: 200, uniqueItems: true }),
      holdsSlot: bool,
      timezone: optStr(60),
      pricing: object({ amount: paise, currency: str(3, 3) }, ['amount']),
      payment: object(
        {
          status: enumOf(Object.values(BOOKING_PAYMENT)), provider: optStr(30), providerOrderId: optStr(80), providerPaymentId: optStr(80),
          paidAt: date, refundId: optStr(80), refundedAt: date, refundedAmount: paise, lastError: optStr(300),
        },
        ['status'],
      ),
      status: enumOf(Object.values(BOOKING_STATUS)),
      history: arrayOf(object({ status: str(30), note: optStr(500), by: nullable(oid), at: date }, ['status']), { maxItems: 100 }),
      customerNote: optStr(500),
      adminNote: optStr(1000),
      meetingLink: optStr(500),
      remindersQueued: arrayOf(str(10), { maxItems: 10 }),
      rescheduleCount: int(0, 100),
      confirmedAt: date,
      expiresAt: date,
      cancelReason: optStr(300),
      cancelledBy: nullable(enumOf(['customer', 'admin', 'system'])),
    },
    ['bookingNumber', 'user', 'sessionType', 'session', 'startAt', 'endAt', 'slots', 'holdsSlot', 'pricing', 'payment', 'status'],
  ),
  expr: { $gt: ['$endAt', '$startAt'] }, // a session must end after it starts
};
