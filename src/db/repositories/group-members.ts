import type { AlertGroup } from '../../features/classify/types.js';
import type { Sql } from '../sql.js';

export type GuildGroupMemberRow = {
  guild_id: string;
  alert_group: string;
  user_id: string;
  updated_at: Date | string;
};

export class GroupMembersRepository {
  constructor(private readonly sql: Sql) {}

  async setGroupsForUser(
    guildId: string,
    userId: string,
    alertGroups: readonly AlertGroup[],
  ): Promise<void> {
    await this.removeAllForUser(guildId, userId);
    for (const alertGroup of alertGroups) {
      await this.sql`
        INSERT INTO guild_group_members (guild_id, alert_group, user_id)
        VALUES (${guildId}, ${alertGroup}, ${userId})
        ON CONFLICT (guild_id, alert_group, user_id) DO UPDATE SET updated_at = now()
      `;
    }
  }

  async removeAllForUser(guildId: string, userId: string): Promise<void> {
    await this.sql`
      DELETE FROM guild_group_members WHERE guild_id = ${guildId} AND user_id = ${userId}
    `;
  }

  async remove(guildId: string, alertGroup: AlertGroup, userId: string): Promise<boolean> {
    const result = await this.sql`
      DELETE FROM guild_group_members
      WHERE guild_id = ${guildId}
        AND alert_group = ${alertGroup}
        AND user_id = ${userId}
    `;
    return result.count > 0;
  }

  async listByGuild(guildId: string): Promise<GuildGroupMemberRow[]> {
    return this.sql<GuildGroupMemberRow[]>`
      SELECT * FROM guild_group_members
      WHERE guild_id = ${guildId}
      ORDER BY alert_group ASC, user_id ASC
    `;
  }

  async userIdsForGroup(guildId: string, alertGroup: AlertGroup): Promise<string[]> {
    const rows = await this.sql<{ user_id: string }[]>`
      SELECT user_id FROM guild_group_members
      WHERE guild_id = ${guildId} AND alert_group = ${alertGroup}
      ORDER BY user_id ASC
    `;
    return rows.map((r) => r.user_id);
  }
}