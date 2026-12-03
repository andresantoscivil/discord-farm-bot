import type Database from 'better-sqlite3';
import type { Env } from '../config/env.js';
import type { Logger } from '../core/logger.js';
import type { Repositories } from '../db/repositories/index.js';

export type AppContext = {
  env: Env;
  log: Logger;
  db: Database.Database;
  repos: Repositories;
  startedAt: number;
};
