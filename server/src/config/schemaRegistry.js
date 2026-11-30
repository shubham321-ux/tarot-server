import { buildValidator, object, date, int } from '#common/db/schemaHelpers';
import user from '#features/user/user.schema';
import role from '#features/role/role.schema';
import category from '#features/category/category.schema';
import product from '#features/product/product.schema';
import cart from '#features/cart/cart.schema';
import wishlist from '#features/wishlist/wishlist.schema';
import address from '#features/address/address.schema';
import coupon from '#features/coupon/coupon.schema';
import order from '#features/order/order.schema';
import review from '#features/review/review.schema';
import upload from '#features/upload/upload.schema';
import sessionType from '#features/sessiontype/sessiontype.schema';
import { bookingSettings, timeOff } from '#features/availability/availability.schema';
import booking from '#features/booking/booking.schema';
import emailOutbox from '#features/notification/emailOutbox.schema';

/** Rate-limit counters (no Mongoose model: written with the native driver). */
const rateLimits = {
  collection: 'ratelimits',
  jsonSchema: object({ _id: { bsonType: 'string', maxLength: 300 }, hits: int(0), expiresAt: date }, ['hits', 'expiresAt']),
};

// NOTE: the `sessions` collection belongs to connect-mongo and is intentionally NOT validated.
export const schemaEntries = [user, role, category, product, cart, wishlist, address, coupon, order, review, upload, sessionType, bookingSettings, timeOff, booking, emailOutbox, rateLimits].map((e) => ({
  ...e,
  collectionName: e.Model ? e.Model.collection.name : e.collection,
  validator: buildValidator(e),
}));
