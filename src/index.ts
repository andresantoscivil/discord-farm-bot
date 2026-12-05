import type { AppContext } from './app/context.js';
import { loadEnv, loadEnvPartial } from './config/env.js';
import { createDiscordClient } from './core/client.js';
import { createLogger } from './core/logger.js';
import { onShutdown, registerShutdownSignals } from './core/shutdown.js';
import { openDatabase } from './db/index.js';
import { createPollerState } from './features/monitor/poller-state.js';

async function main() {
  const env = process.env.SKIP_DISCORD_LOGIN === '1' ? loadEnvPartial() : loadEnv();
  const log = createLogger(env);

  process.on('unhandledRejection', (reason) => {
    log.error({ reason }, 'Unhandled rejection');
  });

  process.on('uncaughtException', (err) => {
    log.fatal({ err }, 'Uncaught exception');
    process.exit(1);
  });

  registerShutdownSignals(log);

  if (!env.DATABASE_URL) {
    log.warn('DATABASE_URL not set; exiting (not required for vitest env-only smoke).');
    return;
  }

  const { sql, repos, close } = await openDatabase(env.DATABASE_URL);
  onShutdown(() => close());

  if (!env.DISCORD_TOKEN) {
    log.warn('DISCORD_TOKEN not set; exiting (set SKIP_DISCORD_LOGIN=1 for config-only smoke).');
    await close();
    return;
  }

  const ctx: AppContext = {
    env,
    log,
    sql,
    repos,
    startedAt: Date.now(),
    poller: createPollerState(),
  };

  const client = createDiscordClient(env, log, ctx);
  onShutdown(() => client.destroy());

  await client.login(env.DISCORD_TOKEN);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
