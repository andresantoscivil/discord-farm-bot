CREATE TABLE IF NOT EXISTS bot_meta (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  baseline_seeded_at TIMESTAMPTZ
);

INSERT INTO bot_meta (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS hive_baseline_fingerprints (
  fingerprint TEXT PRIMARY KEY,
  seeded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);