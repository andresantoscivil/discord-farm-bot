import Database from 'better-sqlite3';
import { describe, expect, it } from 'vitest';
import { runMigrations } from '../src/db/migrate.js';
import { createRepositories } from '../src/db/repositories/index.js';

describe('database', () => {
  it('applies migration 001 and supports alert CAS resolve', () => {
    const db = new Database(':memory:');
    runMigrations(db);
    const repos = createRepositories(db);

    db.prepare(
      `INSERT INTO alerts (fingerprint, status, hive_json) VALUES ('fp1', 'open', '{}')`,
    ).run();
    const alert = repos.alerts.getByFingerprint('fp1');
    expect(alert?.status).toBe('open');
    expect(alert?.id).toBeTypeOf('number');
    const alertId = alert?.id as number;

    const ok = repos.alerts.resolve(alertId, 'user-1');
    expect(ok).toBe(true);

    const again = repos.alerts.resolve(alertId, 'user-2');
    expect(again).toBe(false);
  });

  it('stores guild settings and routing rules', () => {
    const db = new Database(':memory:');
    runMigrations(db);
    const repos = createRepositories(db);

    repos.guildSettings.upsert('guild-1', { alert_channel_id: 'chan-1' });
    expect(repos.guildSettings.get('guild-1')?.alert_channel_id).toBe('chan-1');

    repos.routingRules.upsert({
      guild_id: 'guild-1',
      match_type: 'farm',
      match_value: 'box-a',
      target_type: 'role',
      target_id: 'role-1',
      priority: 10,
    });
    expect(repos.routingRules.listByGuild('guild-1')).toHaveLength(1);
  });
});
