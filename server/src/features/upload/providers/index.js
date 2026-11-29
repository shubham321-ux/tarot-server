import env from '#config/env';
import cloudinaryProvider from '#features/upload/providers/cloudinary.provider';
import s3Provider from '#features/upload/providers/s3.provider';

const providers = { cloudinary: cloudinaryProvider, s3: s3Provider };

/** Every provider exposes: upload({buffer,key,mimeType}) -> {key,url,bytes} and remove(key). */
export function getStorage(name = env.STORAGE_PROVIDER) {
  const provider = providers[name];
  if (!provider) throw new Error(`Unknown storage provider: ${name}`);
  return provider;
}
