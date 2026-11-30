import mongoose from 'mongoose';
import { DEFAULT_WEEKLY } from '#features/availability/availability.helpers';

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' }, // single settings document
    timezone: { type: String, required: true },
    weekly: {
      type: [{ _id: false, day: { type: Number, min: 0, max: 6, required: true }, windows: [{ _id: false, start: { type: String, required: true }, end: { type: String, required: true } }] }],
      default: DEFAULT_WEEKLY,
    },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

const timeOffSchema = new mongoose.Schema(
  {
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    reason: { type: String, trim: true, maxlength: 200 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);
timeOffSchema.index({ startAt: 1, endAt: 1 });

export const BookingSettings = mongoose.models.BookingSettings || mongoose.model('BookingSettings', settingsSchema);
export const TimeOff = mongoose.models.TimeOff || mongoose.model('TimeOff', timeOffSchema);
