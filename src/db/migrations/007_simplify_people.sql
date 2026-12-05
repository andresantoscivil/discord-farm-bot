CREATE TABLE IF NOT EXISTS guild_people_new (
  guild_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  label TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (guild_id, user_id)
);

INSERT INTO guild_people_new (guild_id, user_id, label, updated_at)
SELECT guild_id, user_id, person_key, updated_at FROM guild_people
ON CONFLICT (guild_id, user_id) DO UPDATE
  SET label = EXCLUDED.label,
      updated_at = EXCLUDED.updated_at;

DROP TABLE IF EXISTS guild_people;
ALTER TABLE guild_people_new RENAME TO guild_people;

ALTER TABLE guild_group_members DROP COLUMN IF EXISTS label;