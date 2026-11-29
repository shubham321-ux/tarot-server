import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 30 },
    description: { type: String, trim: true, maxlength: 200 },
    type: { type: String, enum: ['percent', 'flat'], required: true },
    value: { type: Number, required: true, min: 1 }, // percent: 1-100, flat: paise
    minOrder: { type: Number, default: 0, min: 0 }, // paise
    maxDiscount: { type: Number, min: 1 }, // paise cap (percent coupons)
    usageLimit: { type: Number, min: 1 }, // total redemptions; unset = unlimited
    perUserLimit: { type: Number, default: 1, min: 1 },
    usedCount: { type: Number, default: 0, min: 0 },
    startsAt: Date,
    expiresAt: Date,
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

export default mongoose.models.Coupon || mongoose.model('Coupon', couponSchema);
