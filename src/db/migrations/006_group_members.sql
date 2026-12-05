CREATE TABLE IF NOT EXISTS guild_group_members (
  guild_id TEXT NOT NULL,
  alert_group TEXT NOT NULL,
  user_id TEXT NOT NULL,
  label TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (guild_id, alert_group, user_id)
);

CREATE INDEX IF NOT EXISTS idx_guild_group_members_guild
  ON guild_group_members (guild_id, alert_group);