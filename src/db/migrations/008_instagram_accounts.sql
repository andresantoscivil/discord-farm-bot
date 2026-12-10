CREATE TABLE IF NOT EXISTS instagram_accounts (
  id SERIAL PRIMARY KEY,
  guild_id TEXT NOT NULL,
  username TEXT NOT NULL,
  last_post_at TIMESTAMPTZ,
  last_checked_at TIMESTAMPTZ,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (guild_id, username)
);

CREATE INDEX IF NOT EXISTS idx_instagram_accounts_guild ON instagram_accounts (guild_id);

CREATE TABLE IF NOT EXISTS daily_job_runs (
  job_name TEXT NOT NULL,
  run_day DATE NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (job_name, run_day)
);