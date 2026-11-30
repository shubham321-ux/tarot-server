import mongoose from 'mongoose';
import { EMAIL_KINDS } from '#features/booking/booking.constants';

// Every email goes through this "outbox": it survives crashes, retries with back-off, and the unique
// idempotencyKey guarantees the same email is never queued (or sent) twice.
const outboxSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: EMAIL_KINDS, required: true },
    role: { type: String, enum: ['customer', 'admin'], required: true },
    to: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    bookingStartAt: { type: Date, required: true }, // reminders are dropped if the booking moved/cancelled since
    idempotencyKey: { type: String, required: true, unique: true, maxlength: 200 },
    status: { type: String, enum: ['pending', 'sending', 'sent', 'failed', 'skipped', 'cancelled'], default: 'pending' },
    attempts: { type: Number, default: 0 },
    nextAttemptAt: { type: Date, default: Date.now },
    lockedAt: Date,
    sentAt: Date,
    providerId: String,
    subject: String,
    lastError: { type: String, maxlength: 300 },
    purgeAt: { type: Date, default: () => new Date(Date.now() + 120 * 86_400_000) }, // auto-delete after 120 days
  },
  { timestamps: true },
);
outboxSchema.index({ status: 1, nextAttemptAt: 1 });
outboxSchema.index({ booking: 1, status: 1 });
outboxSchema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.models.EmailOutbox || mongoose.model('EmailOutbox', outboxSchema);
