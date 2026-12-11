import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Sql } from './sql.js';

const MIGRATION_DIR = join(dirname(fileURLToPath(import.meta.url)), 'migrations');

export async function runMigrations(sql: Sql): Promise<void> {
  await sql.unsafe(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  const rows = await sql<{ v: number | null }[]>`
    SELECT MAX(version) AS v FROM schema_migrations
  `;
  const current = rows[0]?.v ?? 0;

  if (current < 1) {
    const ddl = readFileSync(join(MIGRATION_DIR, '001_init.sql'), 'utf8')
      .split('\n')
      .filter((line) => !line.trim().startsWith('--'))
      .join('\n');
    const statements = ddl
      .split(';')
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
    for (const statement of statements) {
      await sql.unsafe(`${statement};`);
    }
    await sql`INSERT INTO schema_migrations (version) VALUES (1)`;
  }

  if (current < 2) {
    const ddl = readFileSync(join(MIGRATION_DIR, '002_hive_cleared.sql'), 'utf8').trim();
    if (ddl) await sql.unsafe(ddl);
    await sql`INSERT INTO schema_migrations (version) VALUES (2)`;
  }

  if (current < 3) {
    const ddl = readFileSync(join(MIGRATION_DIR, '003_monitoring_baseline.sql'), 'utf8').trim();
    if (ddl) await sql.unsafe(ddl);
    await sql`INSERT INTO schema_migrations (version) VALUES (3)`;
  }

  if (current < 4) {
    const ddl = readFileSync(join(MIGRATION_DIR, '004_classification.sql'), 'utf8').trim();
    if (ddl) await sql.unsafe(ddl);
    await sql`INSERT INTO schema_migrations (version) VALUES (4)`;
  }

  if (current < 5) {
    const ddl = readFileSync(join(MIGRATION_DIR, '005_mention_users_analytics.sql'), 'utf8').trim();
    if (ddl) await sql.unsafe(ddl);
    await sql`INSERT INTO schema_migrations (version) VALUES (5)`;
  }

  if (current < 6) {
    const ddl = readFileSync(join(MIGRATION_DIR, '006_group_members.sql'), 'utf8').trim();
    if (ddl) await sql.unsafe(ddl);
    await sql`INSERT INTO schema_migrations (version) VALUES (6)`;
  }

  if (current < 7) {
    const ddl = readFileSync(join(MIGRATION_DIR, '007_simplify_people.sql'), 'utf8').trim();
    if (ddl) await sql.unsafe(ddl);
    await sql`INSERT INTO schema_migrations (version) VALUES (7)`;
  }

  if (current < 8) {
    const ddl = readFileSync(join(MIGRATION_DIR, '008_instagram_accounts.sql'), 'utf8').trim();
    if (ddl) await sql.unsafe(ddl);
    await sql`INSERT INTO schema_migrations (version) VALUES (8)`;
  }

  if (current < 9) {
    const ddl = readFileSync(join(MIGRATION_DIR, '009_instagram_roster_patch.sql'), 'utf8').trim();
    if (ddl) await sql.unsafe(ddl);
    await sql`INSERT INTO schema_migrations (version) VALUES (9)`;
  }
}
