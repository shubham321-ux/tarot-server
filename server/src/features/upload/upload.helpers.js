import crypto from 'node:crypto';
import sharp from 'sharp';
import ApiError from '#common/utils/ApiError';

const ALLOWED_FORMATS = new Set(['jpeg', 'png', 'webp']);
const LIMITS = { limitInputPixels: 40_000_000, failOn: 'error' }; // blocks decompression bombs

/**
 * Never trust the client's mimetype/extension. sharp decodes the real bytes; we then
 * re-encode to WebP, which strips EXIF/GPS metadata and any polyglot/embedded payload.
 */
export async function processImage(buffer) {
  let meta;
  try {
    meta = await sharp(buffer, LIMITS).metadata();
  } catch {
    throw new ApiError(415, 'File is not a valid image', { code: 'INVALID_IMAGE' });
  }
  if (!ALLOWED_FORMATS.has(meta.format)) {
    throw new ApiError(415, 'Only JPEG, PNG and WebP images are allowed', { code: 'UNSUPPORTED_IMAGE_TYPE' });
  }
  const { data, info } = await sharp(buffer, LIMITS)
    .rotate() // apply EXIF orientation, then metadata is dropped
    .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });
  return { buffer: data, mimeType: 'image/webp', width: info.width, height: info.height, size: info.size };
}

export function buildKey(folder) {
  const d = new Date();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${folder}/${d.getUTCFullYear()}/${month}/${crypto.randomUUID()}.webp`; // random name: no user-controlled path
}
