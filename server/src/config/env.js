import { z } from 'zod';
import { isValidTimeZone } from '#common/utils/tz';

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(5000),
    MONGO_URI: z.string().min(1),
    DB_POOL_SIZE: z.coerce.number().int().min(1).max(100).default(10),
    CLUSTER_WORKERS: z.coerce.number().int().min(1).optional(),
    TRUST_PROXY: z.coerce.number().int().min(0).default(1),
    CLIENT_ORIGINS: z.string().min(1).default('http://localhost:3000'),

    SESSION_SECRETS: z.string().min(32),
    SESSION_COOKIE_NAME: z.string().regex(/^[A-Za-z0-9_-]+$/).default('sid'),
    SESSION_TTL_HOURS: z.coerce.number().positive().default(168),
    COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
    COOKIE_DOMAIN: z.string().optional(),

    STORAGE_PROVIDER: z.enum(['cloudinary', 's3']).default('cloudinary'),
    MAX_UPLOAD_MB: z.coerce.number().positive().max(25).default(5),
    CLOUDINARY_CLOUD_NAME: z.string().optional(),
    CLOUDINARY_API_KEY: z.string().optional(),
    CLOUDINARY_API_SECRET: z.string().optional(),
    AWS_REGION: z.string().optional(),
    AWS_ACCESS_KEY_ID: z.string().optional(),
    AWS_SECRET_ACCESS_KEY: z.string().optional(),
    S3_BUCKET: z.string().optional(),
    S3_PUBLIC_BASE_URL: z.string().url().optional(),

    // ---- shop ----
    CURRENCY: z.string().length(3).default('INR'),
    SHIPPING_FLAT_PAISE: z.coerce.number().int().min(0).default(6000),
    FREE_SHIPPING_THRESHOLD_PAISE: z.coerce.number().int().min(0).default(100000),
    TAX_PERCENT: z.coerce.number().min(0).max(50).default(0), // 0 = listed prices already include tax
    COD_ENABLED: z.enum(['true', 'false']).default('true').transform((v) => v === 'true'),
    COD_MAX_PAISE: z.coerce.number().int().min(0).default(500000),
    ORDER_PAYMENT_WINDOW_MINUTES: z.coerce.number().int().min(5).max(1440).default(30),
    RAZORPAY_KEY_ID: z.string().optional(),
    RAZORPAY_KEY_SECRET: z.string().optional(),
    RAZORPAY_WEBHOOK_SECRET: z.string().optional(),

    // ---- bookings & email (Resend) ----
    BUSINESS_TIMEZONE: z.string().default('Asia/Kolkata').refine(isValidTimeZone, 'Unknown time zone, e.g. Asia/Kolkata'),
    SLOT_STEP_MINUTES: z.coerce.number().int().refine((n) => [5, 10, 15, 20, 30, 60].includes(n), 'Use 5, 10, 15, 20, 30 or 60').default(30),
    BOOKING_PAYMENT_WINDOW_MINUTES: z.coerce.number().int().min(5).max(120).default(15), // unpaid slot hold
    BOOKING_CANCEL_HOURS: z.coerce.number().int().min(0).max(720).default(24), // full refund if cancelled at least this early
    BOOKING_CHANGE_HOURS: z.coerce.number().int().min(0).max(720).default(24), // customers can reschedule at least this early
    BOOKING_MAX_RESCHEDULES: z.coerce.number().int().min(0).max(20).default(2),
    RESEND_API_KEY: z.string().optional(),
    MAIL_FROM: z.string().optional(), // e.g. Tarot & Crystal <bookings@yourdomain.com>
    MAIL_REPLY_TO: z.string().email().optional(),
    ADMIN_NOTIFY_EMAILS: z.string().optional(), // comma separated; defaults to SEED_SUPER_ADMIN_EMAIL
    APP_NAME: z.string().default('Tarot & Crystal'),
    CLIENT_URL: z.string().url().default('http://localhost:3000'),
    ADMIN_PANEL_URL: z.string().url().default('http://localhost:5173'),

    SEED_SUPER_ADMIN_NAME: z.string().optional(),
    SEED_SUPER_ADMIN_EMAIL: z.string().email().optional(),
    SEED_SUPER_ADMIN_PASSWORD: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    const need = (keys) =>
      keys
        .filter((k) => !v[k])
        .forEach((k) =>
          ctx.addIssue({ code: 'custom', path: [k], message: `required when STORAGE_PROVIDER=${v.STORAGE_PROVIDER}` }),
        );
    if (v.STORAGE_PROVIDER === 'cloudinary') need(['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']);
    if (v.STORAGE_PROVIDER === 's3') need(['AWS_REGION', 'S3_BUCKET']);
    v.SESSION_SECRETS.split(',').forEach((s) => {
      if (s.trim().length < 32) ctx.addIssue({ code: 'custom', path: ['SESSION_SECRETS'], message: 'each secret must be >= 32 chars' });
    });
  });

// Treat empty strings in .env (KEY=) as "not set"
const raw = Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== ''));
const parsed = schema.safeParse(raw);

if (!parsed.success) {
  console.error('❌ Invalid environment configuration:');
  for (const i of parsed.error.issues) console.error(`  - ${i.path.join('.')}: ${i.message}`);
  process.exit(1);
}

const e = parsed.data;

const env = Object.freeze({
  ...e,
  isProd: e.NODE_ENV === 'production',
  sessionSecrets: e.SESSION_SECRETS.split(',').map((s) => s.trim()).filter(Boolean),
  clientOrigins: e.CLIENT_ORIGINS.split(',').map((s) => s.trim().replace(/\/$/, '')),
  adminEmails: (e.ADMIN_NOTIFY_EMAILS || e.SEED_SUPER_ADMIN_EMAIL || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
});

export default env;
