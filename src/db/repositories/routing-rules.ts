import type Database from 'better-sqlite3';

export type RoutingRuleRow = {
  id: number;
  guild_id: string;
  match_type: 'farm' | 'error_type';
  match_value: string;
  target_type: 'user' | 'role';
  target_id: string;
  priority: number;
  created_at: string;
};

export class RoutingRulesRepository {
  constructor(private readonly db: Database.Database) {}

  listByGuild(guildId: string): RoutingRuleRow[] {
    return this.db
      .prepare('SELECT * FROM routing_rules WHERE guild_id = ? ORDER BY priority DESC, id ASC')
      .all(guildId) as RoutingRuleRow[];
  }

  upsert(rule: Omit<RoutingRuleRow, 'id' | 'created_at'>): number {
    const result = this.db
      .prepare(
        `INSERT INTO routing_rules (guild_id, match_type, match_value, target_type, target_id, priority)
         VALUES (@guild_id, @match_type, @match_value, @target_type, @target_id, @priority)
         ON CONFLICT(guild_id, match_type, match_value, target_type, target_id)
         DO UPDATE SET priority = excluded.priority`,
      )
      .run(rule);
    return Number(result.lastInsertRowid);
  }
}
