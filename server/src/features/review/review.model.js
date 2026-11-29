import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true }, // proves a verified purchase
    rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
    title: { type: String, trim: true, maxlength: 100 },
    comment: { type: String, trim: true, maxlength: 1500 },
    isVisible: { type: Boolean, default: true }, // moderation switch
  },
  { timestamps: true },
);

reviewSchema.index({ product: 1, user: 1 }, { unique: true }); // one review per product per customer
reviewSchema.index({ product: 1, isVisible: 1, createdAt: -1 });

export default mongoose.models.Review || mongoose.model('Review', reviewSchema);
