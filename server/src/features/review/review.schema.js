import Review from '#features/review/review.model';
import { doc, oid, bool, optStr, int } from '#common/db/schemaHelpers';

export default {
  Model: Review,
  jsonSchema: doc(
    {
      product: oid,
      user: oid,
      order: oid,
      rating: int(1, 5),
      title: optStr(100),
      comment: optStr(1500),
      isVisible: bool,
    },
    ['product', 'user', 'order', 'rating', 'isVisible'],
  ),
};
