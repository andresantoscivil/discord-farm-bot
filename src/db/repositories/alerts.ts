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
  previous_alert_id: number | null;
  created_at: Date | string;
  updated_at: Date | string;
};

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

  /** Compare-and-swap status transition. Returns true if exactly one row updated. */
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
          updated_at = now()
      WHERE id = ${id} AND status IN ('open', 'silenced')
    `;
    return result.count === 1;
  }
}
