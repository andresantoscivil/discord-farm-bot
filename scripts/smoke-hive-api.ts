import { HiveClient, HiveApiError } from '../src/hive/client.js';
import { loadEnvPartial } from '../src/config/env.js';
import { createLogger } from '../src/core/logger.js';

async function main() {
  const env = loadEnvPartial();
  const log = createLogger(env);
  const client = new HiveClient(env, log);

  if (!client.configured) {
    throw new Error('HIVE_USERNAME and HIVE_PASSWORD are not set');
  }

  try {
    const me = await client.fetchMe();
    console.log(`session user: ${me.username}`);
    const attention = await client.fetchAttention();
    console.log(`attention: ${attention.alertItems.length} red item(s), ${attention.stillOpenItems.length} still open`);
    for (const item of attention.alertItems.slice(0, 10)) {
      console.log(`  ${item.fingerprint} ${item.phoneName ?? '—'} ${item.errorLabel ?? item.errorType}`);
    }
    console.log('smoke:hive-api OK');
  } catch (err) {
    if (err instanceof HiveApiError) {
      console.error(`Hive API error (${err.status ?? 'n/a'}): ${err.message}`);
    }
    throw err;
  }
}

main().catch(() => process.exit(1));