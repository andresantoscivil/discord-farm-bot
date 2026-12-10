import { z } from 'zod';

const envSchema = z.object({
  DISCORD_TOKEN: z.string().min(1).optional(),
  DISCORD_CLIENT_ID: z.string().min(1).optional(),
  DISCORD_GUILD_ID: z.string().optional(),
  HIVE_BASE_URL: z.string().url().default('https://phones.hivemarketingspace.com'),
  HIVE_USERNAME: z.string().optional(),
  HIVE_PASSWORD: z.string().optional(),
  DATABASE_URL: z.string().min(1).optional(),
  POLL_INTERVAL_MS: z.coerce.number().int().min(10_000).default(60_000),
  SNOOZE_MINUTES: z.coerce.number().int().positive().default(60),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  TIKHUB_API_KEY: z.string().optional(),
  TIKHUB_BASE_URL: z.string().url().optional(),
  ACCOUNT_CHECK_TIME: z
    .string()
    .regex(/^\d{1,2}:\d{2}$/, 'ACCOUNT_CHECK_TIME must be HH:MM')
    .default('09:00'),
  ACCOUNT_CHECK_TZ: z.string().min(1).default('America/Sao_Paulo'),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(): Env {
  const parsed = envSchema.parse(process.env);
  if (!parsed.DATABASE_URL) {
    throw new Error('DATABASE_URL is required (Neon or Supabase Postgres connection string)');
  }
  return parsed as Env & { DATABASE_URL: string };
}

/** Validates config without requiring Discord or database credentials (unit tests). */
export function loadEnvPartial(): Env {
  return envSchema.parse({
    ...process.env,
    DISCORD_TOKEN: process.env.DISCORD_TOKEN || undefined,
    DISCORD_CLIENT_ID: process.env.DISCORD_CLIENT_ID || undefined,
    DATABASE_URL: process.env.DATABASE_URL || undefined,
  });
}