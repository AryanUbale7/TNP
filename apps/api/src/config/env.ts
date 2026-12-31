import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const booleanString = z
  .enum(['true', 'false'])
  .default('false')
  .transform((v) => v === 'true');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  APP_URL: z.string().url().default('http://localhost:3000'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),

  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  REDIS_MEMORY_WARN_PERCENT: z.coerce.number().min(1).max(100).default(70),
  REDIS_MEMORY_CRITICAL_PERCENT: z.coerce.number().min(1).max(100).default(85),
  EMAIL_QUEUE_MAX_WAITING: z.coerce.number().int().positive().default(1000),

  // Local vs Production Cookie & CSRF settings
  COOKIE_SECURE: booleanString,
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  COOKIE_DOMAIN: z.string().optional().default(''),
  ACCESS_COOKIE_NAME: z.string().min(1).default('tnp_access'),
  REFRESH_COOKIE_NAME: z.string().min(1).default('tnp_refresh'),
  CSRF_COOKIE_NAME: z.string().min(1).default('tnp_csrf'),
  CSRF_HEADER_NAME: z.string().min(1).default('x-csrf-token'),

  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_ACCESS_TTL: z.string().default('15m'),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(7),

  OTP_HMAC_SECRET: z.string().min(32, 'OTP_HMAC_SECRET must be at least 32 characters'),
  OTP_TTL_SECONDS: z.coerce.number().int().positive().default(600),
  OTP_MAX_ATTEMPTS: z.coerce.number().int().positive().default(5),
  OTP_RESEND_COOLDOWN_SECONDS: z.coerce.number().int().positive().default(60),

  // Placeholder allowed college domain during local dev (PENDING COLLEGE CONFIRMATION)
  INITIAL_ALLOWED_EMAIL_DOMAIN: z.string().min(1).default('student.placeholder.edu.in'),

  // Configurable visibility (PENDING COLLEGE CONFIRMATION)
  CONTENT_VISIBILITY_DEFAULT: z
    .enum(['PUBLIC', 'AUTHENTICATED_ONLY'])
    .default('AUTHENTICATED_ONLY'),

  // Provider abstractions
  STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
  LOCAL_STORAGE_PATH: z.string().default('./private_storage/uploads'),
  MAX_IMAGE_UPLOAD_MB: z.coerce.number().positive().default(5),
  MAX_DOC_UPLOAD_MB: z.coerce.number().positive().default(10),
  S3_ENDPOINT: z.string().optional().default(''),
  S3_REGION: z.string().optional().default(''),
  S3_BUCKET: z.string().optional().default(''),
  S3_ACCESS_KEY_ID: z.string().optional().default(''),
  S3_SECRET_ACCESS_KEY: z.string().optional().default(''),

  EMAIL_DRIVER: z.enum(['console', 'mailpit', 'smtp', 'resend', 'ses']).default('console'),
  EMAIL_FROM: z.string().default('noreply@local.example.invalid'),
  SMTP_HOST: z.string().optional().default('localhost'),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  EMAIL_API_KEY: z.string().optional().default(''),

  // Bootstrap guard (must remain false except during explicit one-time bootstrap)
  ALLOW_SUPER_ADMIN_BOOTSTRAP: booleanString,
  BOOTSTRAP_SUPER_ADMIN_EMAIL: z.string().email().optional(),
  BOOTSTRAP_SUPER_ADMIN_PASSWORD: z.string().min(12).optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const data = parsed.data;

if (data.NODE_ENV === 'production') {
  if (!data.COOKIE_SECURE) {
    // eslint-disable-next-line no-console
    console.error('Security error: COOKIE_SECURE must be true in production.');
    process.exit(1);
  }
  if (data.CORS_ORIGIN.includes('*')) {
    // eslint-disable-next-line no-console
    console.error('Security error: CORS_ORIGIN cannot contain wildcards with credentials enabled.');
    process.exit(1);
  }
}

export const env = {
  ...data,
  ALLOWED_ORIGINS: data.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
