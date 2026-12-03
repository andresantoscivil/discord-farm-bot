import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import Database from 'better-sqlite3';
import { runMigrations } from './migrate.js';
import { createRepositories, type Repositories } from './repositories/index.js';

export type DbBundle = {
  db: Database.Database;
  repos: Repositories;
};

export function openDatabase(databasePath: string): DbBundle {
  mkdirSync(dirname(databasePath), { recursive: true });
  const db = new Database(databasePath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  runMigrations(db);
  const repos = createRepositories(db);
  return { db, repos };
}
