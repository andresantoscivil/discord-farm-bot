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
}
