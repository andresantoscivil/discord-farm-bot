import type Database from 'better-sqlite3';

export type AlertEventRow = {
  id: number;
  alert_id: number;
  event_type: string;
  actor_id: string | null;
  payload_json: string;
  created_at: string;
};

export class AlertEventsRepository {
  constructor(private readonly db: Database.Database) {}

  insert(event: {
    alert_id: number;
    event_type: string;
    actor_id?: string | null;
    payload_json?: string;
  }): number {
    const result = this.db
      .prepare(
        `INSERT INTO alert_events (alert_id, event_type, actor_id, payload_json)
         VALUES (@alert_id, @event_type, @actor_id, @payload_json)`,
      )
      .run({
        alert_id: event.alert_id,
        event_type: event.event_type,
        actor_id: event.actor_id ?? null,
        payload_json: event.payload_json ?? '{}',
      });
    return Number(result.lastInsertRowid);
  }

  listForAlert(alertId: number, limit = 50): AlertEventRow[] {
    return this.db
      .prepare('SELECT * FROM alert_events WHERE alert_id = ? ORDER BY id DESC LIMIT ?')
      .all(alertId, limit) as AlertEventRow[];
  }
}
