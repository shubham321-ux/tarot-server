import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, trim: true, maxlength: 500 },
    image: { url: String, key: String },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null, index: true }, // one level of nesting
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

categorySchema.index({ isActive: 1, sortOrder: 1, name: 1 });

export default mongoose.models.Category || mongoose.model('Category', categorySchema);
