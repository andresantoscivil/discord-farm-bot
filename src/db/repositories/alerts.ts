import type { ClassificationResult } from '../../features/classify/types.js';
import type { Sql } from '../sql.js';

export type AlertStatus = 'open' | 'silenced' | 'resolved';

export type AlertRow = {
  id: number;
  fingerprint: string;
  status: AlertStatus;
  guild_id: string | null;
  channel_id: string | null;
  message_id: string | null;
  detail_url: string | null;
  title: string | null;
  hive_json: string;
  silenced_until: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  hive_cleared_at: string | null;
  previous_alert_id: number | null;
  alert_group: string | null;
  category: string | null;
  subcategory: string | null;
  matched_rule: string | null;
  reminder_count: number;
  reminder_interval_ms: number | null;
  next_reminder_at: string | null;
  ignored_at: string | null;
  mentioned_user_ids: string[] | unknown;
  created_at: Date | string;
  updated_at: Date | string;
};

export type ReminderAdvance =
  | { ok: true; action: 'reminder'; newCount: number }
  | { ok: true; action: 'ignored' }
  | { ok: false };

function coerceMs(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

export class AlertsRepository {
  constructor(private readonly sql: Sql) {}

  async getById(id: number): Promise<AlertRow | undefined> {
    const rows = await this.sql<AlertRow[]>`
      SELECT * FROM alerts WHERE id = ${id}
    `;
    return rows[0];
  }

  async getByFingerprint(fingerprint: string): Promise<AlertRow | undefined> {
    const rows = await this.sql<AlertRow[]>`
      SELECT * FROM alerts WHERE fingerprint = ${fingerprint}
    `;
    return rows[0];
  }

  async transitionStatus(id: number, from: AlertStatus, to: AlertStatus): Promise<boolean> {
    const result = await this.sql`
      UPDATE alerts SET status = ${to}, updated_at = now()
      WHERE id = ${id} AND status = ${from}
    `;
    return result.count === 1;
  }

  async resolve(id: number, resolvedBy: string): Promise<boolean> {
    const result = await this.sql`
      UPDATE alerts
      SET status = 'resolved',
          resolved_by = ${resolvedBy},
          resolved_at = now(),
          ignored_at = NULL,
          next_reminder_at = NULL,
          updated_at = now()
      WHERE id = ${id} AND status IN ('open', 'silenced')
    `;
    return result.count === 1;
  }

  async listOpenOrSilenced(): Promise<AlertRow[]> {
    return this.sql<AlertRow[]>`
      SELECT * FROM alerts WHERE status IN ('open', 'silenced')
      ORDER BY id ASC
    `;
  }

  async listDueReminders(now: Date = new Date()): Promise<AlertRow[]> {
    return this.sql<AlertRow[]>`
      SELECT * FROM alerts
      WHERE status = 'open'
        AND ignored_at IS NULL
        AND next_reminder_at IS NOT NULL
        AND next_reminder_at <= ${now.toISOString()}
      ORDER BY next_reminder_at ASC
      LIMIT 20
    `;
  }

  /**
   * One reminder or ignore transition per winning CAS.
   */
  async tryAdvanceReminder(alertId: number): Promise<ReminderAdvance> {
    const row = await this.getById(alertId);
    if (!row || row.status !== 'open' || row.ignored_at) return { ok: false };
    if (!row.next_reminder_at) return { ok: false };
    if (new Date(row.next_reminder_at) > new Date()) return { ok: false };

    const count = row.reminder_count ?? 0;
    const intervalMs = coerceMs(row.reminder_interval_ms);
    const baseMs = new Date(row.next_reminder_at).getTime();

    if (count < 3 && intervalMs !== null && intervalMs > 0 && Number.isFinite(baseMs)) {
      const nextAt = new Date(baseMs + intervalMs).toISOString();
      const updated = await this.sql<{ reminder_count: number }[]>`
        UPDATE alerts
        SET reminder_count = reminder_count + 1,
            next_reminder_at = ${nextAt},
            updated_at = now()
        WHERE id = ${alertId}
          AND status = 'open'
          AND ignored_at IS NULL
          AND reminder_count = ${count}
        RETURNING reminder_count
      `;
      if (updated[0]) {
        return { ok: true, action: 'reminder', newCount: updated[0].reminder_count };
      }
      return { ok: false };
    }

    if (count === 3) {
      const updated = await this.sql<{ id: number }[]>`
        UPDATE alerts
        SET ignored_at = now(),
            next_reminder_at = NULL,
            updated_at = now()
        WHERE id = ${alertId}
          AND status = 'open'
          AND ignored_at IS NULL
          AND reminder_count = 3
        RETURNING id
      `;
      if (updated[0]) return { ok: true, action: 'ignored' };
      return { ok: false };
    }

    return { ok: false };
  }

  async openFromHive(input: {
    fingerprint: string;
    guildId: string;
    title: string;
    detailUrl: string;
    hiveJson: string;
    classification: ClassificationResult;
  }): Promise<number> {
    const reminder = input.classification.reminder;
    const nextReminderAt =
      reminder != null
        ? new Date(Date.now() + reminder.intervalMs).toISOString()
        : null;
    const reminderIntervalMs = reminder?.intervalMs ?? null;

    const existing = await this.getByFingerprint(input.fingerprint);
    if (existing?.status === 'resolved') {
      const rows = await this.sql<{ id: number }[]>`
        UPDATE alerts
        SET status = 'open',
            guild_id = ${input.guildId},
            channel_id = NULL,
            message_id = NULL,
            title = ${input.title},
            detail_url = ${input.detailUrl},
            hive_json = ${input.hiveJson},
            silenced_until = NULL,
            resolved_by = NULL,
            resolved_at = NULL,
            hive_cleared_at = NULL,
            previous_alert_id = ${existing.id},
            alert_group = ${input.classification.alertGroup},
            category = ${input.classification.category},
            subcategory = ${input.classification.subcategory},
            matched_rule = ${input.classification.matchedRule},
            reminder_count = 0,
            reminder_interval_ms = ${reminderIntervalMs},
            next_reminder_at = ${nextReminderAt},
            ignored_at = NULL,
            updated_at = now()
        WHERE id = ${existing.id}
        RETURNING id
      `;
      return rows[0]?.id ?? existing.id;
    }

    if (existing) {
      await this.sql`
        UPDATE alerts
        SET hive_json = ${input.hiveJson},
            title = ${input.title},
            detail_url = ${input.detailUrl},
            alert_group = ${input.classification.alertGroup},
            category = ${input.classification.category},
            subcategory = ${input.classification.subcategory},
            matched_rule = ${input.classification.matchedRule},
            updated_at = now()
        WHERE id = ${existing.id}
      `;
      return existing.id;
    }

    const inserted = await this.sql<{ id: number }[]>`
      INSERT INTO alerts (
        fingerprint, status, guild_id, title, detail_url, hive_json,
        alert_group, category, subcategory, matched_rule,
        reminder_count, reminder_interval_ms, next_reminder_at
      )
      VALUES (
        ${input.fingerprint},
        'open',
        ${input.guildId},
        ${input.title},
        ${input.detailUrl},
        ${input.hiveJson},
        ${input.classification.alertGroup},
        ${input.classification.category},
        ${input.classification.subcategory},
        ${input.classification.matchedRule},
        0,
        ${reminderIntervalMs},
        ${nextReminderAt}
      )
      RETURNING id
    `;
    return inserted[0]?.id ?? 0;
  }

  async setDiscordMessage(
    id: number,
    guildId: string,
    channelId: string,
    messageId: string,
  ): Promise<void> {
    await this.sql`
      UPDATE alerts
      SET guild_id = ${guildId},
          channel_id = ${channelId},
          message_id = ${messageId},
          updated_at = now()
      WHERE id = ${id}
    `;
  }

  async setMentionedUsers(id: number, userIds: string[]): Promise<void> {
    const json = JSON.stringify([...new Set(userIds)]);
    await this.sql`
      UPDATE alerts SET mentioned_user_ids = ${json}::jsonb, updated_at = now() WHERE id = ${id}
    `;
  }

  async snooze(id: number, until: Date): Promise<boolean> {
    const result = await this.sql`
      UPDATE alerts
      SET status = 'silenced',
          silenced_until = ${until.toISOString()},
          updated_at = now()
      WHERE id = ${id} AND status = 'open'
    `;
    return result.count === 1;
  }

  async markHiveCleared(fingerprint: string): Promise<void> {
    await this.sql`
      UPDATE alerts
      SET hive_cleared_at = now(), updated_at = now()
      WHERE fingerprint = ${fingerprint}
    `;
  }

  async wakeFromSnooze(id: number): Promise<boolean> {
    const result = await this.sql`
      UPDATE alerts
      SET status = 'open',
          silenced_until = NULL,
          updated_at = now()
      WHERE id = ${id} AND status = 'silenced'
    `;
    return result.count === 1;
  }
}