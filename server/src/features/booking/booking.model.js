import mongoose from 'mongoose';
import '#features/sessiontype/sessiontype.model';
import { BOOKING_STATUS, BOOKING_PAYMENT, SESSION_MODES } from '#features/booking/booking.constants';

const ref = (name, extra = {}) => ({ type: mongoose.Schema.Types.ObjectId, ref: name, ...extra });

const bookingSchema = new mongoose.Schema(
  {
    bookingNumber: { type: String, required: true, unique: true },
    user: ref('User', { required: true }),
    sessionType: ref('SessionType', { required: true }),
    idempotencyKey: { type: String, maxlength: 80 },

    // snapshot: later edits to the session type never change an existing booking
    session: {
      name: { type: String, required: true },
      mode: { type: String, enum: SESSION_MODES, required: true },
      durationMinutes: { type: Number, required: true },
      bufferMinutes: { type: Number, default: 0 },
      location: String,
    },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    slots: { type: [Date], required: true }, // every time cell the booking occupies; protected by a unique index
    holdsSlot: { type: Boolean, required: true }, // true while pending_payment / confirmed
    timezone: { type: String, maxlength: 60 }, // customer's time zone (for emails)

    pricing: { amount: { type: Number, required: true, min: 0 }, currency: { type: String, default: 'INR' } },
    payment: {
      status: { type: String, enum: Object.values(BOOKING_PAYMENT), default: BOOKING_PAYMENT.NONE },
      provider: String,
      providerOrderId: String,
      providerPaymentId: String,
      paidAt: Date,
      refundId: String,
      refundedAt: Date,
      refundedAmount: Number,
      lastError: String,
    },

    status: { type: String, enum: Object.values(BOOKING_STATUS), required: true },
    history: [{ _id: false, status: String, note: String, by: ref('User'), at: { type: Date, default: Date.now } }],
    customerNote: { type: String, maxlength: 500 },
    adminNote: { type: String, maxlength: 1000 },
    meetingLink: { type: String, maxlength: 500 },
    remindersQueued: [String], // which reminders were already queued ('24h', '1h')
    rescheduleCount: { type: Number, default: 0 },
    confirmedAt: Date,
    expiresAt: Date, // unpaid bookings release their slot after this time
    cancelReason: { type: String, maxlength: 300 },
    cancelledBy: { type: String, enum: ['customer', 'admin', 'system'] },
  },
  { timestamps: true },
);

// THE double-booking guard: no two active bookings may share a time cell. Atomic, needs no transactions.
bookingSchema.index({ slots: 1 }, { unique: true, partialFilterExpression: { holdsSlot: true }, name: 'unique_active_slot' });
bookingSchema.index({ user: 1, startAt: -1 });
bookingSchema.index({ status: 1, startAt: 1 });
bookingSchema.index({ status: 1, expiresAt: 1 });
bookingSchema.index({ 'payment.providerOrderId': 1 }, { sparse: true });
bookingSchema.index({ user: 1, idempotencyKey: 1 }, { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } });

export default mongoose.models.Booking || mongoose.model('Booking', bookingSchema);
