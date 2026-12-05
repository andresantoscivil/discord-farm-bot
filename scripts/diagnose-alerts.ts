import { loadEnv } from '../src/config/env.js';
import { createLogger } from '../src/core/logger.js';
import { HiveClient } from '../src/hive/client.js';
import { openDatabase } from '../src/db/index.js';

async function main() {
  const env = loadEnv();
  console.log('HIVE_BASE_URL:', env.HIVE_BASE_URL);
  console.log('HIVE_USERNAME:', env.HIVE_USERNAME?.trim() ? 'set' : 'MISSING');
  console.log('HIVE_PASSWORD:', env.HIVE_PASSWORD?.trim() ? 'set' : 'MISSING');
  console.log('DISCORD_GUILD_ID:', env.DISCORD_GUILD_ID?.trim() || '(empty)');

  if (!env.DATABASE_URL) throw new Error('DATABASE_URL required');
  const { repos, close } = await openDatabase(env.DATABASE_URL);
  try {
    const guilds = await repos.guildSettings.listWithAlertChannel();
    console.log('\nGuilds with alert channel:', guilds.length);
    for (const g of guilds) {
      console.log(`  guild_id=${g.guild_id} alert_channel_id=${g.alert_channel_id}`);
    }
    if (guilds.length === 0) {
      console.log('  → Run /farm-panel channel in Discord to fix.');
    }

    const open = await repos.alerts.listOpenOrSilenced();
    console.log('\nOpen/silenced alerts in DB:', open.length);
    for (const a of open) {
      console.log(
        `  id=${a.id} fp=${a.fingerprint} status=${a.status} message_id=${a.message_id ?? 'none'}`,
      );
    }
  } finally {
    await close();
  }

  if (env.HIVE_USERNAME?.trim() && env.HIVE_PASSWORD?.trim()) {
    try {
      const client = new HiveClient(env, createLogger(env));
      const data = await client.fetchAttention();
      console.log('\nHive attention:', data.alertItems.length, 'red,', data.stillOpenItems.length, 'still open');
    } catch (e) {
      console.log('\nHive attention fetch FAILED:', (e as Error).message);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});