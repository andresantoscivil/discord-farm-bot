import type Database from 'better-sqlite3';

export type GuildSettingsRow = {
  guild_id: string;
  alert_channel_id: string | null;
  fallback_role_id: string | null;
  admin_role_id: string | null;
  updated_at: string;
};

export class GuildSettingsRepository {
  constructor(private readonly db: Database.Database) {}

  get(guildId: string): GuildSettingsRow | undefined {
    return this.db.prepare('SELECT * FROM guild_settings WHERE guild_id = ?').get(guildId) as
      | GuildSettingsRow
      | undefined;
  }

  upsert(
    guildId: string,
    patch: Partial<
      Pick<GuildSettingsRow, 'alert_channel_id' | 'fallback_role_id' | 'admin_role_id'>
    >,
  ): void {
    this.db
      .prepare(
        `INSERT INTO guild_settings (guild_id, alert_channel_id, fallback_role_id, admin_role_id)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(guild_id) DO UPDATE SET
           alert_channel_id = COALESCE(excluded.alert_channel_id, guild_settings.alert_channel_id),
           fallback_role_id = COALESCE(excluded.fallback_role_id, guild_settings.fallback_role_id),
           admin_role_id = COALESCE(excluded.admin_role_id, guild_settings.admin_role_id),
           updated_at = datetime('now')`,
      )
      .run(
        guildId,
        patch.alert_channel_id ?? null,
        patch.fallback_role_id ?? null,
        patch.admin_role_id ?? null,
      );
  }
}
