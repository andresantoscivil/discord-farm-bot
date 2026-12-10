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

  it('clears ignored_at when operator resolves an ignored alert', async () => {
    const { sql, close } = await createPgliteSql();
    try {
      await runMigrations(sql);
      const repos = createRepositories(sql);
      await sql`
        INSERT INTO alerts (fingerprint, status, hive_json, ignored_at, reminder_count)
        VALUES ('fp-ignored', 'open', '{}', now(), 3)
      `;
      const alert = await repos.alerts.getByFingerprint('fp-ignored');
      const id = alert?.id as number;
      expect(alert?.ignored_at).toBeTruthy();

      expect(await repos.alerts.resolve(id, 'operator-1')).toBe(true);
      const row = await repos.alerts.getById(id);
      expect(row?.status).toBe('resolved');
      expect(row?.ignored_at).toBeNull();
    } finally {
      await close();
    }
  });

  it('snoozes and wakes alerts with CAS', async () => {
    const { sql, close } = await createPgliteSql();
    try {
      await runMigrations(sql);
      const repos = createRepositories(sql);
      await sql`
        INSERT INTO alerts (fingerprint, status, hive_json) VALUES ('fp2', 'open', '{}')
      `;
      const alert = await repos.alerts.getByFingerprint('fp2');
      const id = alert?.id as number;

      const until = new Date(Date.now() + 60_000);
      expect(await repos.alerts.snooze(id, until)).toBe(true);
      expect(await repos.alerts.snooze(id, until)).toBe(false);

      expect(await repos.alerts.wakeFromSnooze(id)).toBe(true);
      const woke = await repos.alerts.getById(id);
      expect(woke?.status).toBe('open');
      expect(woke?.silenced_until).toBeNull();
    } finally {
      await close();
    }
  });

  it('allows only one concurrent resolve winner (CAS)', async () => {
    const { sql, close } = await createPgliteSql();
    try {
      await runMigrations(sql);
      const repos = createRepositories(sql);
      await sql`
        INSERT INTO alerts (fingerprint, status, hive_json) VALUES ('fp-cas', 'open', '{}')
      `;
      const alert = await repos.alerts.getByFingerprint('fp-cas');
      const id = alert?.id as number;

      const results = await Promise.all([
        repos.alerts.resolve(id, 'user-a'),
        repos.alerts.resolve(id, 'user-b'),
        repos.alerts.resolve(id, 'user-c'),
      ]);
      expect(results.filter(Boolean)).toHaveLength(1);

      const row = await repos.alerts.getById(id);
      expect(row?.status).toBe('resolved');
    } finally {
      await close();
    }
  });

  it('seeds monitoring baseline once', async () => {
    const { sql, close } = await createPgliteSql();
    try {
      await runMigrations(sql);
      const repos = createRepositories(sql);

      expect(await repos.monitoringBaseline.isBaselineSeeded()).toBe(false);
      await repos.monitoringBaseline.seedBaseline(['attn:1', 'attn:2', 'attn:1']);
      expect(await repos.monitoringBaseline.isBaselineSeeded()).toBe(true);

      const meta = await repos.monitoringBaseline.getMeta();
      expect(meta.fingerprintCount).toBe(2);

      const set = await repos.monitoringBaseline.loadBaselineSet();
      expect(set.has('attn:1')).toBe(true);
      expect(set.has('attn:2')).toBe(true);

      await repos.monitoringBaseline.seedBaseline(['attn:99']);
      const metaAgain = await repos.monitoringBaseline.getMeta();
      expect(metaAgain.fingerprintCount).toBe(2);
    } finally {
      await close();
    }
  });

  it('stores guild people and advances reminders with CAS', async () => {
    const { sql, close } = await createPgliteSql();
    try {
      await runMigrations(sql);
      const repos = createRepositories(sql);

      await repos.people.upsert('g1', '111', 'venomvb');
      const people = await repos.people.listByGuild('g1');
      expect(people[0]?.label).toBe('venomvb');

      const interval = 30 * 60_000;
      const next = new Date(Date.now() - 1000).toISOString();
      const inserted = await sql<{ id: number }[]>`
        INSERT INTO alerts (
          fingerprint, status, hive_json, reminder_count, reminder_interval_ms, next_reminder_at
        ) VALUES ('fp-rem', 'open', '{}', 0, ${interval}, ${next})
        RETURNING id
      `;
      const id = inserted[0]?.id as number;

      const a1 = await repos.alerts.tryAdvanceReminder(id);
      expect(a1).toEqual({ ok: true, action: 'reminder', newCount: 1 });

      await sql`UPDATE alerts SET next_reminder_at = ${next} WHERE id = ${id}`;
      const a2 = await repos.alerts.tryAdvanceReminder(id);
      expect(a2).toEqual({ ok: true, action: 'reminder', newCount: 2 });

      await sql`UPDATE alerts SET reminder_count = 3, next_reminder_at = ${next} WHERE id = ${id}`;
      const ign = await repos.alerts.tryAdvanceReminder(id);
      expect(ign).toEqual({ ok: true, action: 'ignored' });
    } finally {
      await close();
    }
  });

  it('advances reminders when interval_ms is a string (Postgres BIGINT)', async () => {
    const { sql, close } = await createPgliteSql();
    try {
      await runMigrations(sql);
      const repos = createRepositories(sql);

      const next = new Date(Date.now() - 1000).toISOString();
      const inserted = await sql<{ id: number }[]>`
        INSERT INTO alerts (
          fingerprint, status, hive_json, reminder_count, reminder_interval_ms, next_reminder_at
        ) VALUES ('fp-rem-str', 'open', '{}', 0, ${String(30 * 60_000)}, ${next})
        RETURNING id
      `;
      const id = inserted[0]?.id as number;

      const a1 = await repos.alerts.tryAdvanceReminder(id);
      expect(a1).toEqual({ ok: true, action: 'reminder', newCount: 1 });
    } finally {
      await close();
    }
  });

  it('stores guild group members', async () => {
    const { sql, close } = await createPgliteSql();
    try {
      await runMigrations(sql);
      const repos = createRepositories(sql);

      await repos.groupMembers.setGroupsForUser('guild-1', 'user-extra', [
        'g4_other',
        'g5_media',
      ]);
      expect(await repos.groupMembers.userIdsForGroup('guild-1', 'g4_other')).toEqual([
        'user-extra',
      ]);
      await repos.groupMembers.setGroupsForUser('guild-1', 'user-extra', ['g5_media']);
      expect(await repos.groupMembers.userIdsForGroup('guild-1', 'g4_other')).toEqual([]);
    } finally {
      await close();
    }
  });

  it('claims daily job run once per day (CAS)', async () => {
    const { sql, close } = await createPgliteSql();
    try {
      await runMigrations(sql);
      const repos = createRepositories(sql);
      expect(await repos.dailyJobRuns.tryClaim('instagram_inactivity_check', '2026-12-09')).toBe(
        true,
      );
      expect(await repos.dailyJobRuns.tryClaim('instagram_inactivity_check', '2026-12-09')).toBe(
        false,
      );
    } finally {
      await close();
    }
  });

  it('stores Instagram account roster per guild', async () => {
    const { sql, close } = await createPgliteSql();
    try {
      await runMigrations(sql);
      const repos = createRepositories(sql);
      expect(await repos.instagramAccounts.add('g1', 'SomeUser')).toEqual({ ok: true });
      expect(await repos.instagramAccounts.add('g1', '@someuser')).toEqual({
        ok: false,
        reason: 'duplicate',
      });
      const list = await repos.instagramAccounts.listByGuild('g1');
      expect(list[0]?.username).toBe('someuser');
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
