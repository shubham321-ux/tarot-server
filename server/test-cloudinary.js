
import { v2 as cloudinary } from 'cloudinary';
import env from '#config/env';

// 1. Configure Cloudinary
cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});

// 2. Check environment variables
console.log('Configuration check:', {
  cloudNamePresent: Boolean(env.CLOUDINARY_CLOUD_NAME),
  apiKeyPresent: Boolean(env.CLOUDINARY_API_KEY),
  apiSecretPresent: Boolean(env.CLOUDINARY_API_SECRET),
});

// 3. Create a tiny PNG image buffer
const imageBuffer = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADUlEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC',
  'base64'
);

// 4. Test direct buffer upload
try {
  console.log('\nTesting Cloudinary buffer upload...');

  const result = await new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          resource_type: 'image',
          public_id: `debug_upload_${Date.now()}`,
          overwrite: false,
        },
        (error, response) => {
          if (error) {
            return reject(error);
          }

          resolve(response);
        }
      )
      .end(imageBuffer);
  });

  console.log('\nBUFFER UPLOAD SUCCESS!');
  console.log({
    publicId: result.public_id,
    secureUrl: result.secure_url,
    bytes: result.bytes,
    format: result.format,
  });

} catch (error) {
  console.error('\nBUFFER UPLOAD FAILED!');
  console.dir({
    message: error.message,
    name: error.name,
    http_code: error.http_code,
    error: error.error,
    properties: Object.getOwnPropertyNames(error),
  }, { depth: 5 });
}
