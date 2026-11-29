import mongoose from 'mongoose';
import '#features/category/category.model';
import { CHAKRAS, ZODIAC_SIGNS, ELEMENTS, MAX_IMAGES } from '#features/product/product.constants';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 140 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    shortDescription: { type: String, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 5000 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },

    price: { type: Number, required: true, min: 0, validate: Number.isInteger }, // paise
    compareAtPrice: { type: Number, min: 0, validate: Number.isInteger }, // "was" price, paise
    sku: { type: String, trim: true, uppercase: true, maxlength: 40 },
    stock: { type: Number, required: true, default: 0, min: 0, validate: Number.isInteger },
    lowStockThreshold: { type: Number, default: 3, min: 0 },

    images: {
      type: [{ _id: false, url: { type: String, required: true }, key: String, alt: { type: String, maxlength: 140 } }],
      validate: (v) => v.length <= MAX_IMAGES,
    },

    // crystal specific
    chakras: [{ type: String, enum: CHAKRAS }],
    zodiacSigns: [{ type: String, enum: ZODIAC_SIGNS }],
    element: { type: String, enum: ELEMENTS },
    benefits: [{ type: String, trim: true, maxlength: 120 }],
    tags: [{ type: String, trim: true, lowercase: true, maxlength: 40 }],
    origin: { type: String, trim: true, maxlength: 80 },
    weightGrams: { type: Number, min: 0 },
    dimensions: { type: String, trim: true, maxlength: 60 },
    careInstructions: { type: String, trim: true, maxlength: 500 },

    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    soldCount: { type: Number, default: 0, min: 0 },
    seoTitle: { type: String, trim: true, maxlength: 70 },
    seoDescription: { type: String, trim: true, maxlength: 160 },

    deletedAt: { type: Date, default: null }, // soft delete: old orders/reviews keep their reference
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

productSchema.index({ sku: 1 }, { unique: true, partialFilterExpression: { sku: { $type: 'string' } } });
productSchema.index({ isActive: 1, deletedAt: 1, category: 1, price: 1 });
productSchema.index({ isActive: 1, deletedAt: 1, isFeatured: 1, createdAt: -1 });
productSchema.index({ isActive: 1, deletedAt: 1, soldCount: -1 });
productSchema.index({ name: 'text', tags: 'text', shortDescription: 'text', benefits: 'text' }, { weights: { name: 10, tags: 5, benefits: 3, shortDescription: 2 }, name: 'product_text' });

export default mongoose.models.Product || mongoose.model('Product', productSchema);
