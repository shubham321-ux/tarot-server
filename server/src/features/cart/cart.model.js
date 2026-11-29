import mongoose from 'mongoose';

// Only product + quantity are stored. Prices are ALWAYS read from the product at view/checkout time,
// so a shopper can never keep an old price or tamper with one.
const cartSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: [
      {
        _id: false,
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        quantity: { type: Number, required: true, min: 1, max: 99, validate: Number.isInteger },
      },
    ],
  },
  { timestamps: true },
);

export default mongoose.models.Cart || mongoose.model('Cart', cartSchema);
