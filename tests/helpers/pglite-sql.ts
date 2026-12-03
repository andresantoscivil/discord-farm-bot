import { PGlite } from '@electric-sql/pglite';
import type { Sql } from '../../src/db/sql.js';

/** Minimal postgres.js-compatible Sql for Vitest using in-memory PGlite. */
export async function createPgliteSql(): Promise<{ sql: Sql; close: () => Promise<void> }> {
  const pglite = new PGlite();

  const baseFn = (strings: TemplateStringsArray, ...values: unknown[]) => {
    let text = strings[0] ?? '';
    for (let i = 0; i < values.length; i++) {
      text += `$${i + 1}${strings[i + 1] ?? ''}`;
    }
    return pglite.query(text, values).then((res) => {
      const rows = res.rows as unknown[];
      Object.defineProperty(rows, 'count', {
        value: res.affectedRows ?? 0,
        enumerable: false,
      });
      return rows;
    });
  };

  const sql = Object.assign(baseFn, {
    unsafe: async (query: string) => {
      await pglite.exec(query);
      return [] as unknown[];
    },
    end: async () => {
      await pglite.close();
    },
  }) as unknown as Sql;

  return {
    sql,
    close: async () => {
      await pglite.close();
    },
  };
}
