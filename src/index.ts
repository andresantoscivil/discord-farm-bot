import type { AppContext } from './app/context.js';
import { loadEnv, loadEnvPartial } from './config/env.js';
import { createDiscordClient } from './core/client.js';
import { createLogger } from './core/logger.js';
import { onShutdown, registerShutdownSignals } from './core/shutdown.js';
import { openDatabase } from './db/index.js';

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

  const { db, repos } = openDatabase(env.DATABASE_PATH);
  onShutdown(() => {
    try {
      db.close();
    } catch (err) {
      log.error({ err }, 'Database close failed');
    }
  });

  if (!env.DISCORD_TOKEN) {
    log.warn('DISCORD_TOKEN not set; exiting (set SKIP_DISCORD_LOGIN=1 for config-only smoke).');
    return;
  }

  const ctx: AppContext = {
    env,
    log,
    db,
    repos,
    startedAt: Date.now(),
  };

  const client = createDiscordClient(env, log, ctx);
  onShutdown(() => client.destroy());

  await client.login(env.DISCORD_TOKEN);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
