import { z } from 'zod';

const envSchema = z.object({
  DISCORD_TOKEN: z.string().min(1).optional(),
  DISCORD_CLIENT_ID: z.string().min(1).optional(),
  DISCORD_GUILD_ID: z.string().optional(),
  HIVE_BASE_URL: z.string().url().default('https://phones.hivemarketingspace.com'),
  HIVE_BOT_TOKEN: z.string().optional(),
  DATABASE_PATH: z.string().default('./data/bot.sqlite'),
  POLL_INTERVAL_MS: z.coerce.number().int().positive().default(60_000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(): Env {
  return envSchema.parse(process.env);
}

/** Validates config without requiring Discord credentials (tests / smoke). */
export function loadEnvPartial(): Env {
  return envSchema.parse({
    ...process.env,
    DISCORD_TOKEN: process.env.DISCORD_TOKEN || undefined,
    DISCORD_CLIENT_ID: process.env.DISCORD_CLIENT_ID || undefined,
  });
}
