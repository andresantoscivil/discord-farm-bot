import type { Sql } from '../sql.js';

export const MAX_INSTAGRAM_ACCOUNTS_PER_GUILD = 200;

export type InstagramAccountRow = {
  id: number;
  guild_id: string;
  username: string;
  last_post_at: string | null;
  last_checked_at: string | null;
  last_error: string | null;
  created_at: Date | string;
  updated_at: Date | string;
};

export function normalizeInstagramUsername(raw: string): string {
  return raw.trim().replace(/^@+/, '').toLowerCase();
}

export class InstagramAccountsRepository {
  constructor(private readonly sql: Sql) {}

  async listByGuild(guildId: string): Promise<InstagramAccountRow[]> {
    return this.sql<InstagramAccountRow[]>`
      SELECT * FROM instagram_accounts
      WHERE guild_id = ${guildId}
      ORDER BY username ASC
    `;
  }

  async countByGuild(guildId: string): Promise<number> {
    const rows = await this.sql<{ count: string }[]>`
      SELECT COUNT(*)::text AS count FROM instagram_accounts WHERE guild_id = ${guildId}
    `;
    return Number(rows[0]?.count ?? 0);
  }

  async add(guildId: string, username: string): Promise<{ ok: true } | { ok: false; reason: 'limit' | 'duplicate' }> {
    const normalized = normalizeInstagramUsername(username);
    if (!normalized) return { ok: false, reason: 'duplicate' };

    const count = await this.countByGuild(guildId);
    if (count >= MAX_INSTAGRAM_ACCOUNTS_PER_GUILD) return { ok: false, reason: 'limit' };

    const inserted = await this.sql<{ id: number }[]>`
      INSERT INTO instagram_accounts (guild_id, username)
      VALUES (${guildId}, ${normalized})
      ON CONFLICT (guild_id, username) DO NOTHING
      RETURNING id
    `;
    if (!inserted[0]) return { ok: false, reason: 'duplicate' };
    return { ok: true };
  }

  async remove(guildId: string, username: string): Promise<boolean> {
    const normalized = normalizeInstagramUsername(username);
    const result = await this.sql`
      DELETE FROM instagram_accounts
      WHERE guild_id = ${guildId} AND username = ${normalized}
    `;
    return result.count === 1;
  }

  async recordCheck(
    guildId: string,
    username: string,
    update: { lastPostAt: Date | null; lastError: string | null },
  ): Promise<void> {
    const normalized = normalizeInstagramUsername(username);
    await this.sql`
      UPDATE instagram_accounts
      SET last_post_at = ${update.lastPostAt?.toISOString() ?? null},
          last_checked_at = now(),
          last_error = ${update.lastError},
          updated_at = now()
      WHERE guild_id = ${guildId} AND username = ${normalized}
    `;
  }

  async listGuildIdsWithAccounts(): Promise<string[]> {
    const rows = await this.sql<{ guild_id: string }[]>`
      SELECT DISTINCT guild_id FROM instagram_accounts ORDER BY guild_id ASC
    `;
    return rows.map((r) => r.guild_id);
  }
}