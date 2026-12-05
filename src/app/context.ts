import type { Env } from '../config/env.js';
import type { Logger } from '../core/logger.js';
import type { Repositories } from '../db/repositories/index.js';
import type { Sql } from '../db/sql.js';
import type { PollerState } from '../features/monitor/poller-state.js';

export type AppContext = {
  env: Env;
  log: Logger;
  sql: Sql;
  repos: Repositories;
  startedAt: number;
  poller: PollerState;
};
