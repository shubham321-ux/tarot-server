import mongoose from 'mongoose';

const mediaSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    url: { type: String, required: true },
    provider: { type: String, enum: ['cloudinary', 's3'], required: true }, // so deletes still work after switching provider
    folder: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    width: Number,
    height: Number,
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

mediaSchema.index({ folder: 1, createdAt: -1 });

export default mongoose.models.Media || mongoose.model('Media', mediaSchema);
