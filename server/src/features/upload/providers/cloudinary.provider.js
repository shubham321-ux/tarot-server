
import { v2 as cloudinary } from 'cloudinary';
import env from '#config/env';
import logger from '#config/logger';

let configured = false;

const configure = () => {
  if (configured) return;

  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });

  configured = true;
};

export default {
  name: 'cloudinary',

  async upload({ buffer, key }) {
    configure();

    const publicId = key.replace(/\.[^/.]+$/, '');

    try {
      const result = await new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          {
            public_id: publicId,
            resource_type: 'image',
            overwrite: false,
          },
          (err, result) => {
            if (err) return reject(err);
            resolve(result);
          }
        ).end(buffer);
      });

      return {
        key: result.public_id,
        url: result.secure_url,
        bytes: result.bytes,
      };
    } catch (err) {
      logger.error({
        message: err.message,
        name: err.name,
        http_code: err.http_code,
        error: err.error,
        cloudinaryMessage: err.message,
      }, 'Cloudinary upload failed');

      throw err;
    }
  },

  async remove(key) {
    configure();

    const result = await cloudinary.uploader.destroy(key, {
      resource_type: 'image',
      invalidate: true,
    });

    return result;
  },
};
