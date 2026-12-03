import { runMigrations } from './migrate.js';
import { createRepositories, type Repositories } from './repositories/index.js';
import { createSql, type Sql } from './sql.js';

export type DbBundle = {
  sql: Sql;
  repos: Repositories;
  close: () => Promise<void>;
};

export async function openDatabase(databaseUrl: string): Promise<DbBundle> {
  const sql = createSql(databaseUrl);
  await runMigrations(sql);
  const repos = createRepositories(sql);
  return {
    sql,
    repos,
    close: async () => {
      await sql.end({ timeout: 5 });
    },
  };
}
