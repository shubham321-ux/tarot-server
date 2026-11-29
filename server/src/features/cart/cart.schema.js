import Cart from '#features/cart/cart.model';
import { doc, object, oid, int, arrayOf } from '#common/db/schemaHelpers';

export default {
  Model: Cart,
  jsonSchema: doc(
    {
      user: oid,
      items: arrayOf(object({ product: oid, quantity: int(1, 99) }, ['product', 'quantity']), { maxItems: 50 }),
    },
    ['user', 'items'],
  ),
};
