import { loadEnvPartial } from '../src/config/env.js';

const env = loadEnvPartial();
console.log('HIVE_BASE_URL:', env.HIVE_BASE_URL);
console.log('HIVE_USERNAME:', env.HIVE_USERNAME?.length ? 'set' : '(empty — OK until Hive API)');
console.log('HIVE_PASSWORD:', env.HIVE_PASSWORD?.length ? 'set' : '(empty — OK until Hive API)');
console.log('POLL_INTERVAL_MS:', env.POLL_INTERVAL_MS);
console.log('DATABASE_URL:', env.DATABASE_URL?.length ? 'set' : '(empty)');
console.log('DISCORD_TOKEN:', env.DISCORD_TOKEN?.length ? 'set' : '(empty)');
console.log(
  'TIKHUB_API_KEY:',
  env.TIKHUB_API_KEY?.trim().length ? 'set' : '(empty — /farm-accounts disabled)',
);
console.log('ACCOUNT_CHECK_TIME:', env.ACCOUNT_CHECK_TIME, `(${env.ACCOUNT_CHECK_TZ})`);