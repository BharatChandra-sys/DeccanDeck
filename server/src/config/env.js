import 'dotenv/config';
import { z } from 'zod';

// An empty value means the feature is off.
const folder = z
  .string()
  .trim()
  .transform((value) => value || undefined)
  .optional();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//, 'must be a MongoDB connection string'),
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
  CLIENT_URL: z.url(),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
  LOG_DIR: folder,
  LOG_KEEP_DAYS: z.coerce.number().int().min(1).default(14),
  BACKUP_DIR: folder,
  BACKUP_EVERY_HOURS: z.coerce.number().min(1).default(24),
  BACKUP_KEEP: z.coerce.number().int().min(1).default(7),
});

export function parseEnv(source) {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration - ${details}`);
  }
  return Object.freeze(result.data);
}

export const env = parseEnv(process.env);
