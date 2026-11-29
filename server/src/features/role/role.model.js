import mongoose from 'mongoose';
import { ALL_PERMISSIONS, WILDCARD } from '#common/constants/permissions';

const roleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true, maxlength: 200 },
    permissions: {
      type: [String],
      default: [],
      validate: {
        validator: (list) => list.every((p) => p === WILDCARD || ALL_PERMISSIONS.includes(p)),
        message: 'Contains an unknown permission',
      },
    },
    isSystem: { type: Boolean, default: false }, // system roles can't be edited/deleted via API
    isStaff: { type: Boolean, default: true }, // staff roles may be assigned to sub-admins
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

export default mongoose.models.Role || mongoose.model('Role', roleSchema);
