import Media from '#features/upload/upload.model';
import { FOLDERS } from '#features/upload/upload.validation';
import { doc, oid, str, int, enumOf } from '#common/db/schemaHelpers';

export default {
  Model: Media,
  jsonSchema: doc(
    {
      key: str(300, 1),
      url: str(1000, 1),
      provider: enumOf(['cloudinary', 's3']),
      folder: enumOf(FOLDERS),
      mimeType: { bsonType: 'string', pattern: '^image/(webp|jpeg|png)$' },
      size: int(0),
      width: int(0),
      height: int(0),
      uploadedBy: oid,
    },
    ['key', 'url', 'provider', 'folder', 'mimeType', 'size', 'uploadedBy'],
  ),
};
