import type { Sql } from '../sql.js';

export class DailyJobRunsRepository {
  constructor(private readonly sql: Sql) {}

  /** Returns true if this process claimed the job for that calendar day. */
  async tryClaim(jobName: string, runDay: string): Promise<boolean> {
    const rows = await this.sql<{ job_name: string }[]>`
      INSERT INTO daily_job_runs (job_name, run_day)
      VALUES (${jobName}, ${runDay})
      ON CONFLICT (job_name, run_day) DO NOTHING
      RETURNING job_name
    `;
    return rows.length === 1;
  }
}