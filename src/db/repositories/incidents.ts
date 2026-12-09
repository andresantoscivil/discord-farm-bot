import type { ClassificationResult } from '../../features/classify/types.js';
import type { AttentionItem } from '../../hive/schemas.js';
import type { Sql } from '../sql.js';

export type HiveIncidentRow = {
  fingerprint: string;
  hive_id: number;
  kind: string;
  list: string;
  alert_group: string | null;
  category: string | null;
  subcategory: string | null;
  matched_rule: string | null;
  house: string | null;
  tag: string | null;
  phone_id: number | null;
  app: string | null;
  job_id: string | null;
  hive_created_at: string | null;
  first_seen_at: string;
  last_seen_at: string;
  cleared_at: string | null;
  discord_alert_id: number | null;
  reminder_count: number;
  ignored_at: string | null;
  mentioned_user_ids: string[] | unknown;
  discord_resolved_by: string | null;
  discord_resolved_at: string | null;
};

export type IncidentAnalyticsRow = {
  fingerprint: string;
  subcategory: string | null;
  category: string | null;
  cleared_at: string | null;
  ignored_at: string | null;
  hive_created_at: string | null;
  first_seen_at: string;
};

export class IncidentsRepository {
  constructor(private readonly sql: Sql) {}

  async upsertOpen(
    item: AttentionItem,
    classification: ClassificationResult,
    discordAlertId?: number,
  ): Promise<void> {
    const fp = item.fingerprint;
    const hiveCreated = item.firstSeenAt ? new Date(item.firstSeenAt).toISOString() : null;
    await this.sql`
      INSERT INTO hive_incidents (
        fingerprint, hive_id, kind, list, alert_group, category, subcategory, matched_rule,
        house, tag, phone_id, app, job_id, hive_created_at, discord_alert_id
      ) VALUES (
        ${fp},
        ${item.hiveId ?? 0},
        ${item.kind ?? item.errorType},
        ${item.list ?? 'red'},
        ${classification.alertGroup},
        ${classification.category},
        ${classification.subcategory},
        ${classification.matchedRule},
        ${item.house ?? item.farmId},
        ${item.tag ?? item.phoneName ?? null},
        ${item.phoneId ?? null},
        ${item.app ?? null},
        ${item.jobId ?? null},
        ${hiveCreated},
        ${discordAlertId ?? null}
      )
      ON CONFLICT (fingerprint) DO UPDATE SET
        kind = EXCLUDED.kind,
        list = EXCLUDED.list,
        alert_group = EXCLUDED.alert_group,
        category = EXCLUDED.category,
        subcategory = EXCLUDED.subcategory,
        matched_rule = EXCLUDED.matched_rule,
        house = EXCLUDED.house,
        tag = EXCLUDED.tag,
        phone_id = EXCLUDED.phone_id,
        app = EXCLUDED.app,
        job_id = EXCLUDED.job_id,
        last_seen_at = now(),
        cleared_at = NULL,
        discord_alert_id = COALESCE(EXCLUDED.discord_alert_id, hive_incidents.discord_alert_id)
    `;
  }

  async markClearedExcept(activeFingerprints: string[]): Promise<number> {
    if (activeFingerprints.length === 0) {
      const result = await this.sql`
        UPDATE hive_incidents SET cleared_at = now()
        WHERE cleared_at IS NULL
      `;
      return result.count;
    }
    const result = await this.sql`
      UPDATE hive_incidents SET cleared_at = now()
      WHERE cleared_at IS NULL
        AND fingerprint NOT IN ${this.sql(activeFingerprints)}
    `;
    return result.count;
  }

  async syncReminderState(fingerprint: string, reminderCount: number, ignoredAt: Date | null): Promise<void> {
    await this.sql`
      UPDATE hive_incidents
      SET reminder_count = ${reminderCount},
          ignored_at = ${ignoredAt?.toISOString() ?? null}
      WHERE fingerprint = ${fingerprint}
    `;
  }

  async setMentionedUsers(fingerprint: string, userIds: string[]): Promise<void> {
    const json = JSON.stringify([...new Set(userIds)]);
    await this.sql`
      UPDATE hive_incidents
      SET mentioned_user_ids = ${json}::jsonb
      WHERE fingerprint = ${fingerprint}
    `;
  }

  async markDiscordResolved(fingerprint: string, userId: string): Promise<void> {
    await this.sql`
      UPDATE hive_incidents
      SET discord_resolved_by = ${userId},
          discord_resolved_at = now(),
          cleared_at = COALESCE(cleared_at, now()),
          ignored_at = NULL
      WHERE fingerprint = ${fingerprint}
    `;
  }

  async listForAnalytics(
    guildId: string,
    since: Date,
    filterUserId?: string,
  ): Promise<IncidentAnalyticsRow[]> {
    if (filterUserId) {
      return this.sql<IncidentAnalyticsRow[]>`
        SELECT i.fingerprint, i.subcategory, i.category, i.cleared_at, i.ignored_at,
               i.hive_created_at, i.first_seen_at
        FROM hive_incidents i
        INNER JOIN alerts a ON a.id = i.discord_alert_id
        WHERE a.guild_id = ${guildId}
          AND i.first_seen_at >= ${since.toISOString()}
          AND (
            i.mentioned_user_ids @> ${JSON.stringify([filterUserId])}::jsonb
            OR i.discord_resolved_by = ${filterUserId}
          )
        ORDER BY i.first_seen_at DESC
        LIMIT 200
      `;
    }
    return this.sql<IncidentAnalyticsRow[]>`
      SELECT i.fingerprint, i.subcategory, i.category, i.cleared_at, i.ignored_at,
             i.hive_created_at, i.first_seen_at
      FROM hive_incidents i
      LEFT JOIN alerts a ON a.id = i.discord_alert_id
      WHERE i.first_seen_at >= ${since.toISOString()}
        AND (i.discord_alert_id IS NULL OR a.guild_id = ${guildId})
      ORDER BY i.first_seen_at DESC
      LIMIT 200
    `;
  }
}