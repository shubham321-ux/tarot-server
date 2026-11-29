import { Router } from 'express';
import multer from 'multer';
import env from '#config/env';
import ApiError from '#common/utils/ApiError';
import { authenticate } from '#common/middleware/authenticate';
import { requirePermission } from '#common/middleware/authorize';
import { validate } from '#common/middleware/validate';
import { uploadLimiter } from '#common/middleware/rateLimit';
import { idParam } from '#common/validators/common';
import { PERMISSIONS } from '#common/constants/permissions';
import * as ctl from '#features/upload/upload.controller';
import { uploadBodySchema, listMediaQuery } from '#features/upload/upload.validation';

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

const parser = multer({
  storage: multer.memoryStorage(), // processed by sharp, never written to local disk
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 1, fields: 5, parts: 8 },
  fileFilter: (req, file, cb) =>
    ALLOWED_MIME.has(file.mimetype)
      ? cb(null, true)
      : cb(new ApiError(415, 'Only JPEG, PNG and WebP images are allowed', { code: 'UNSUPPORTED_IMAGE_TYPE' })),
});

const router = Router();
router.use(authenticate()); // authenticate BEFORE buffering the upload

router.post(
  '/',
  requirePermission(PERMISSIONS.UPLOAD.CREATE),
  uploadLimiter,
  parser.single('file'),
  validate({ body: uploadBodySchema }),
  ctl.upload,
);
router.get('/', requirePermission(PERMISSIONS.UPLOAD.READ), validate({ query: listMediaQuery }), ctl.list);
router.delete('/:id', requirePermission(PERMISSIONS.UPLOAD.DELETE), validate({ params: idParam }), ctl.remove);

export default router;
