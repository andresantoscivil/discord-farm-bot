import type { Sql } from '../sql.js';

export type AlertEventRow = {
  id: number;
  alert_id: number;
  event_type: string;
  actor_id: string | null;
  payload_json: string;
  created_at: Date | string;
};

export class AlertEventsRepository {
  constructor(private readonly sql: Sql) {}

  async insert(event: {
    alert_id: number;
    event_type: string;
    actor_id?: string | null;
    payload_json?: string;
  }): Promise<number> {
    const rows = await this.sql<{ id: number }[]>`
      INSERT INTO alert_events (alert_id, event_type, actor_id, payload_json)
      VALUES (
        ${event.alert_id},
        ${event.event_type},
        ${event.actor_id ?? null},
        ${event.payload_json ?? '{}'}
      )
      RETURNING id
    `;
    return rows[0]?.id ?? 0;
  }

  async listForAlert(alertId: number, limit = 50): Promise<AlertEventRow[]> {
    return this.sql<AlertEventRow[]>`
      SELECT * FROM alert_events WHERE alert_id = ${alertId}
      ORDER BY id DESC
      LIMIT ${limit}
    `;
  }
}
