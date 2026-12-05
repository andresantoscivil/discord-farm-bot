ALTER TABLE alerts ADD COLUMN IF NOT EXISTS alert_group TEXT;
ALTER TABLE alerts ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE alerts ADD COLUMN IF NOT EXISTS subcategory TEXT;
ALTER TABLE alerts ADD COLUMN IF NOT EXISTS matched_rule TEXT;
ALTER TABLE alerts ADD COLUMN IF NOT EXISTS reminder_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE alerts ADD COLUMN IF NOT EXISTS reminder_interval_ms BIGINT;
ALTER TABLE alerts ADD COLUMN IF NOT EXISTS next_reminder_at TIMESTAMPTZ;
ALTER TABLE alerts ADD COLUMN IF NOT EXISTS ignored_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS guild_people (
  guild_id TEXT NOT NULL,
  person_key TEXT NOT NULL,
  user_id TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (guild_id, person_key)
);

CREATE INDEX IF NOT EXISTS idx_alerts_reminder_due
  ON alerts (next_reminder_at)
  WHERE status = 'open' AND ignored_at IS NULL AND next_reminder_at IS NOT NULL;

CREATE TABLE IF NOT EXISTS hive_incidents (
  fingerprint TEXT PRIMARY KEY,
  hive_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  list TEXT NOT NULL,
  alert_group TEXT,
  category TEXT,
  subcategory TEXT,
  matched_rule TEXT,
  house TEXT,
  tag TEXT,
  phone_id INTEGER,
  app TEXT,
  job_id TEXT,
  hive_created_at TIMESTAMPTZ,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  cleared_at TIMESTAMPTZ,
  discord_alert_id BIGINT REFERENCES alerts (id) ON DELETE SET NULL,
  reminder_count INTEGER NOT NULL DEFAULT 0,
  ignored_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_hive_incidents_open ON hive_incidents (cleared_at) WHERE cleared_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_hive_incidents_sub ON hive_incidents (subcategory, tag);