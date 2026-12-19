import 'dotenv/config';
import { z } from 'zod';

// An empty value means the feature is off.
const optionalText = z
  .string()
  .trim()
  .transform((value) => value || undefined)
  .optional();

const GITHUB_APP_SETTINGS = [
  'GITHUB_APP_SLUG',
  'GITHUB_APP_CLIENT_ID',
  'GITHUB_APP_CLIENT_SECRET',
  'GITHUB_APP_PRIVATE_KEY',
];

const settingsSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//, 'must be a MongoDB connection string'),
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
  CLIENT_URL: z.url(),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
  LOG_DIR: optionalText,
  LOG_KEEP_DAYS: z.coerce.number().int().min(1).default(14),
  BACKUP_DIR: optionalText,
  BACKUP_EVERY_HOURS: z.coerce.number().min(1).default(24),
  BACKUP_KEEP: z.coerce.number().int().min(1).default(7),
  ...Object.fromEntries(GITHUB_APP_SETTINGS.map((name) => [name, optionalText])),
});

const countGithubSettings = (settings) =>
  GITHUB_APP_SETTINGS.filter((name) => settings[name]).length;

const envSchema = settingsSchema.refine(
  (settings) => [0, GITHUB_APP_SETTINGS.length].includes(countGithubSettings(settings)),
  { path: ['GITHUB_APP'], message: 'set all four GITHUB_APP_ values, or none of them' },
);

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
