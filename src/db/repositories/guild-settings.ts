import type { Sql } from '../sql.js';

export type GuildSettingsRow = {
  guild_id: string;
  alert_channel_id: string | null;
  fallback_role_id: string | null;
  admin_role_id: string | null;
  updated_at: Date | string;
};

export class GuildSettingsRepository {
  constructor(private readonly sql: Sql) {}

  async get(guildId: string): Promise<GuildSettingsRow | undefined> {
    const rows = await this.sql<GuildSettingsRow[]>`
      SELECT * FROM guild_settings WHERE guild_id = ${guildId}
    `;
    return rows[0];
  }

  async listWithAlertChannel(): Promise<GuildSettingsRow[]> {
    return this.sql<GuildSettingsRow[]>`
      SELECT * FROM guild_settings
      WHERE alert_channel_id IS NOT NULL
      ORDER BY guild_id ASC
    `;
  }

  async upsert(
    guildId: string,
    patch: Partial<
      Pick<GuildSettingsRow, 'alert_channel_id' | 'fallback_role_id' | 'admin_role_id'>
    >,
  ): Promise<void> {
    await this.sql`
      INSERT INTO guild_settings (guild_id, alert_channel_id, fallback_role_id, admin_role_id)
      VALUES (
        ${guildId},
        ${patch.alert_channel_id ?? null},
        ${patch.fallback_role_id ?? null},
        ${patch.admin_role_id ?? null}
      )
      ON CONFLICT (guild_id) DO UPDATE SET
        alert_channel_id = COALESCE(EXCLUDED.alert_channel_id, guild_settings.alert_channel_id),
        fallback_role_id = COALESCE(EXCLUDED.fallback_role_id, guild_settings.fallback_role_id),
        admin_role_id = COALESCE(EXCLUDED.admin_role_id, guild_settings.admin_role_id),
        updated_at = now()
    `;
  }
}
