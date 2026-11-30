import mongoose from 'mongoose';
import { SESSION_MODES } from '#features/booking/booking.constants';

const sessionTypeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, trim: true, maxlength: 2000 },
    durationMinutes: { type: Number, required: true, min: 5, max: 480 },
    bufferMinutes: { type: Number, default: 0, min: 0, max: 240 }, // rest time after the session
    price: { type: Number, required: true, min: 0, validate: Number.isInteger }, // paise; 0 = free
    mode: { type: String, enum: SESSION_MODES, required: true },
    location: { type: String, trim: true, maxlength: 300 }, // for in_person
    meetingLink: { type: String, trim: true, maxlength: 500 }, // optional fixed link for online sessions
    minNoticeHours: { type: Number, default: 12, min: 0, max: 720 },
    maxAdvanceDays: { type: Number, default: 60, min: 1, max: 365 },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);
sessionTypeSchema.index({ isActive: 1, sortOrder: 1 });

export default mongoose.models.SessionType || mongoose.model('SessionType', sessionTypeSchema);
