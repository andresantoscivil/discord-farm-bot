import type { Sql } from '../sql.js';

export type BaselineMeta = {
  seededAt: Date | null;
  fingerprintCount: number;
};

export class MonitoringBaselineRepository {
  constructor(private readonly sql: Sql) {}

  async isBaselineSeeded(): Promise<boolean> {
    const rows = await this.sql<{ baseline_seeded_at: Date | string | null }[]>`
      SELECT baseline_seeded_at FROM bot_meta WHERE id = 1
    `;
    return rows[0]?.baseline_seeded_at != null;
  }

  async getMeta(): Promise<BaselineMeta> {
    const metaRows = await this.sql<{ baseline_seeded_at: Date | string | null }[]>`
      SELECT baseline_seeded_at FROM bot_meta WHERE id = 1
    `;
    const countRows = await this.sql<{ c: number }[]>`
      SELECT COUNT(*)::int AS c FROM hive_baseline_fingerprints
    `;
    const raw = metaRows[0]?.baseline_seeded_at;
    return {
      seededAt: raw ? new Date(raw) : null,
      fingerprintCount: countRows[0]?.c ?? 0,
    };
  }

  async loadBaselineSet(): Promise<Set<string>> {
    const rows = await this.sql<{ fingerprint: string }[]>`
      SELECT fingerprint FROM hive_baseline_fingerprints
    `;
    return new Set(rows.map((r) => r.fingerprint));
  }

  /** Snapshot current open Hive fingerprints; marks baseline seeded. Idempotent if already seeded. */
  async seedBaseline(fingerprints: string[]): Promise<void> {
    if (await this.isBaselineSeeded()) return;

    await this.sql`
      INSERT INTO bot_meta (id) VALUES (1) ON CONFLICT (id) DO NOTHING
    `;

    const unique = [...new Set(fingerprints)];
    for (const fingerprint of unique) {
      await this.sql`
        INSERT INTO hive_baseline_fingerprints (fingerprint)
        VALUES (${fingerprint})
        ON CONFLICT (fingerprint) DO NOTHING
      `;
    }

    await this.sql`
      UPDATE bot_meta
      SET baseline_seeded_at = now()
      WHERE id = 1 AND baseline_seeded_at IS NULL
    `;
  }
}