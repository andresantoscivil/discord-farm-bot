import type { Sql } from '../sql.js';

export type RoutingRuleRow = {
  id: number;
  guild_id: string;
  match_type: 'farm' | 'error_type';
  match_value: string;
  target_type: 'user' | 'role';
  target_id: string;
  priority: number;
  created_at: Date | string;
};

export class RoutingRulesRepository {
  constructor(private readonly sql: Sql) {}

  async listByGuild(guildId: string): Promise<RoutingRuleRow[]> {
    return this.sql<RoutingRuleRow[]>`
      SELECT * FROM routing_rules WHERE guild_id = ${guildId}
      ORDER BY priority DESC, id ASC
    `;
  }

  async deleteById(guildId: string, ruleId: number): Promise<boolean> {
    const result = await this.sql`
      DELETE FROM routing_rules WHERE id = ${ruleId} AND guild_id = ${guildId}
    `;
    return result.count === 1;
  }

  async upsert(rule: Omit<RoutingRuleRow, 'id' | 'created_at'>): Promise<number> {
    const rows = await this.sql<{ id: number }[]>`
      INSERT INTO routing_rules (guild_id, match_type, match_value, target_type, target_id, priority)
      VALUES (
        ${rule.guild_id},
        ${rule.match_type},
        ${rule.match_value},
        ${rule.target_type},
        ${rule.target_id},
        ${rule.priority}
      )
      ON CONFLICT (guild_id, match_type, match_value, target_type, target_id)
      DO UPDATE SET priority = EXCLUDED.priority
      RETURNING id
    `;
    return rows[0]?.id ?? 0;
  }
}
