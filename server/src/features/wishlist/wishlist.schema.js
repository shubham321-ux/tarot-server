import Wishlist from '#features/wishlist/wishlist.model';
import { doc, oid, arrayOf } from '#common/db/schemaHelpers';

export default {
  Model: Wishlist,
  jsonSchema: doc({ user: oid, products: arrayOf(oid, { uniqueItems: true, maxItems: 200 }) }, ['user', 'products']),
};
