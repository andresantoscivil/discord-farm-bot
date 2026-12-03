-- alerts
CREATE TABLE IF NOT EXISTS alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fingerprint TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('open', 'silenced', 'resolved')),
  guild_id TEXT,
  channel_id TEXT,
  message_id TEXT,
  detail_url TEXT,
  title TEXT,
  hive_json TEXT NOT NULL DEFAULT '{}',
  silenced_until TEXT,
  resolved_by TEXT,
  resolved_at TEXT,
  previous_alert_id INTEGER REFERENCES alerts (id),
  created_at TEXT NOT NULL DEFAULT (datetime ('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime ('now'))
);

CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts (status);
CREATE INDEX IF NOT EXISTS idx_alerts_guild ON alerts (guild_id);

-- routing_rules
CREATE TABLE IF NOT EXISTS routing_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guild_id TEXT NOT NULL,
  match_type TEXT NOT NULL CHECK (match_type IN ('farm', 'error_type')),
  match_value TEXT NOT NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('user', 'role')),
  target_id TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime ('now')),
  UNIQUE (guild_id, match_type, match_value, target_type, target_id)
);

CREATE INDEX IF NOT EXISTS idx_routing_guild ON routing_rules (guild_id);

-- guild_settings
CREATE TABLE IF NOT EXISTS guild_settings (
  guild_id TEXT PRIMARY KEY,
  alert_channel_id TEXT,
  fallback_role_id TEXT,
  admin_role_id TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime ('now'))
);

-- alert_events
CREATE TABLE IF NOT EXISTS alert_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  alert_id INTEGER NOT NULL REFERENCES alerts (id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  actor_id TEXT,
  payload_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime ('now'))
);

CREATE INDEX IF NOT EXISTS idx_alert_events_alert ON alert_events (alert_id);