ALTER TABLE alerts ADD COLUMN IF NOT EXISTS mentioned_user_ids JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE hive_incidents ADD COLUMN IF NOT EXISTS mentioned_user_ids JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE hive_incidents ADD COLUMN IF NOT EXISTS discord_resolved_by TEXT;
ALTER TABLE hive_incidents ADD COLUMN IF NOT EXISTS discord_resolved_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_hive_incidents_mentioned
  ON hive_incidents USING GIN (mentioned_user_ids);