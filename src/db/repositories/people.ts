import type { Sql } from '../sql.js';

export type GuildPersonRow = {
  guild_id: string;
  user_id: string;
  label: string;
  updated_at: Date | string;
};

export class PeopleRepository {
  constructor(private readonly sql: Sql) {}

  async upsert(guildId: string, userId: string, label: string): Promise<void> {
    await this.sql`
      INSERT INTO guild_people (guild_id, user_id, label)
      VALUES (${guildId}, ${userId}, ${label})
      ON CONFLICT (guild_id, user_id)
      DO UPDATE SET label = EXCLUDED.label, updated_at = now()
    `;
  }

  async listByGuild(guildId: string): Promise<GuildPersonRow[]> {
    return this.sql<GuildPersonRow[]>`
      SELECT * FROM guild_people WHERE guild_id = ${guildId} ORDER BY label ASC
    `;
  }

  async deleteByUserId(guildId: string, userId: string): Promise<boolean> {
    const result = await this.sql`
      DELETE FROM guild_people WHERE guild_id = ${guildId} AND user_id = ${userId}
    `;
    return result.count > 0;
  }
}