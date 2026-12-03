import postgres from 'postgres';

export type Sql = postgres.Sql;

export function createSql(databaseUrl: string): Sql {
  const useSsl =
    databaseUrl.includes('sslmode=require') ||
    databaseUrl.includes('neon.tech') ||
    databaseUrl.includes('supabase.co');

  return postgres(databaseUrl, {
    max: 10,
    ssl: useSsl ? 'require' : undefined,
  });
}
