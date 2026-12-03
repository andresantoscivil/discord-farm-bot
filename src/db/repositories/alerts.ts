import type Database from 'better-sqlite3';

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
  previous_alert_id: number | null;
  created_at: string;
  updated_at: string;
};

export class AlertsRepository {
  constructor(private readonly db: Database.Database) {}

  getById(id: number): AlertRow | undefined {
    return this.db.prepare('SELECT * FROM alerts WHERE id = ?').get(id) as AlertRow | undefined;
  }

  getByFingerprint(fingerprint: string): AlertRow | undefined {
    return this.db.prepare('SELECT * FROM alerts WHERE fingerprint = ?').get(fingerprint) as
      | AlertRow
      | undefined;
  }

  /** Compare-and-swap status transition. Returns true if exactly one row updated. */
  transitionStatus(id: number, from: AlertStatus, to: AlertStatus): boolean {
    const result = this.db
      .prepare(
        `UPDATE alerts SET status = ?, updated_at = datetime('now') WHERE id = ? AND status = ?`,
      )
      .run(to, id, from);
    return result.changes === 1;
  }

  resolve(id: number, resolvedBy: string): boolean {
    const result = this.db
      .prepare(
        `UPDATE alerts
         SET status = 'resolved', resolved_by = ?, resolved_at = datetime('now'), updated_at = datetime('now')
         WHERE id = ? AND status IN ('open', 'silenced')`,
      )
      .run(resolvedBy, id);
    return result.changes === 1;
  }
}
