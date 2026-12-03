import { describe, expect, it } from 'vitest';
import { runMigrations } from '../src/db/migrate.js';
import { createRepositories } from '../src/db/repositories/index.js';
import { createPgliteSql } from './helpers/pglite-sql.js';

describe('database', () => {
  it('applies migration 001 and supports alert CAS resolve', async () => {
    const { sql, close } = await createPgliteSql();
    try {
      await runMigrations(sql);
      const repos = createRepositories(sql);

      await sql`
        INSERT INTO alerts (fingerprint, status, hive_json) VALUES ('fp1', 'open', '{}')
      `;
      const alert = await repos.alerts.getByFingerprint('fp1');
      expect(alert?.status).toBe('open');
      expect(alert?.id).toBeTypeOf('number');
      const alertId = alert?.id as number;

      const ok = await repos.alerts.resolve(alertId, 'user-1');
      expect(ok).toBe(true);

      const again = await repos.alerts.resolve(alertId, 'user-2');
      expect(again).toBe(false);
    } finally {
      await close();
    }
  });

  it('stores guild settings and routing rules', async () => {
    const { sql, close } = await createPgliteSql();
    try {
      await runMigrations(sql);
      const repos = createRepositories(sql);

      await repos.guildSettings.upsert('guild-1', { alert_channel_id: 'chan-1' });
      const settings = await repos.guildSettings.get('guild-1');
      expect(settings?.alert_channel_id).toBe('chan-1');

      await repos.routingRules.upsert({
        guild_id: 'guild-1',
        match_type: 'farm',
        match_value: 'box-a',
        target_type: 'role',
        target_id: 'role-1',
        priority: 10,
      });
      const rules = await repos.routingRules.listByGuild('guild-1');
      expect(rules).toHaveLength(1);
    } finally {
      await close();
    }
  });
});
