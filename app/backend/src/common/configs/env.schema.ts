import { z } from 'zod';

function booleanFromEnv(defaultValue: boolean) {
  return z
    .preprocess((value) => {
      if (value === undefined) return undefined;
      if (typeof value === 'boolean') return value;
      if (typeof value === 'string') return value.toLowerCase() === 'true';
      return undefined;
    }, z.boolean().optional())
    .default(defaultValue);
}

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),

  DATABASE_URL: z.string().min(1),

  JWT_SECRET: z.string().min(16),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  AUTH_COOKIE_NAME: z.string().min(1).default('auth'),
  AUTH_COOKIE_SECURE: booleanFromEnv(false),
  AUTH_COOKIE_DOMAIN: z.string().min(1).optional(),
  AUTH_COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),

  RENTAL_PAYMENT_DUE_MINUTES: z.coerce.number().int().min(1).default(24 * 60),
  PLATFORM_FEE_BPS: z.coerce.number().int().min(0).max(10_000).default(1000),

  ADMIN_EMAILS: z.string().optional(),
  CHAT_BLOCK_CONTACTS: booleanFromEnv(false),

  WEB_ORIGINS: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;
