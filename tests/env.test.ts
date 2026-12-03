import { describe, expect, it } from 'vitest';
import { loadEnvPartial } from '../src/config/env.js';

describe('loadEnvPartial', () => {
  it('applies defaults without Discord token', () => {
    const env = loadEnvPartial();
    expect(env.HIVE_BASE_URL).toMatch(/^https?:\/\//);
    expect(env.POLL_INTERVAL_MS).toBe(60_000);
    expect(env.DATABASE_PATH).toBe('./data/bot.sqlite');
  });
});
