-- Bharat by Vishal Yadav — Phase 1 Private Analytics D1 Schema
-- Compatible with Cloudflare D1 (SQLite)

CREATE TABLE IF NOT EXISTS analytics_players (
  player_key TEXT PRIMARY KEY,
  player_type TEXT NOT NULL CHECK (player_type IN ('guest', 'google')),
  first_seen_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  total_sessions INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_players_type
  ON analytics_players(player_type, last_seen_at);

CREATE TABLE IF NOT EXISTS analytics_sessions (
  session_id TEXT PRIMARY KEY,
  session_token_hash TEXT NOT NULL UNIQUE,
  player_type TEXT NOT NULL CHECK (player_type IN ('guest', 'google')),
  player_key TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  last_heartbeat_at INTEGER NOT NULL,
  ended_at INTEGER,
  duration_sec INTEGER NOT NULL DEFAULT 0,
  activity_date TEXT NOT NULL,
  vehicle_id TEXT,
  map_zone TEXT,
  platform TEXT NOT NULL DEFAULT 'unknown' CHECK (platform IN ('pc', 'mobile', 'unknown')),
  max_speed_kmh INTEGER NOT NULL DEFAULT 0,
  distance_km REAL NOT NULL DEFAULT 0,
  heartbeat_count INTEGER NOT NULL DEFAULT 1
);

-- Fast lookup for online players: ended_at IS NULL AND last_heartbeat_at >= (now - 90)
CREATE INDEX IF NOT EXISTS idx_sessions_active_hb
  ON analytics_sessions(ended_at, last_heartbeat_at);

-- Fast lookup for duplicate active session prevention per player
CREATE INDEX IF NOT EXISTS idx_sessions_player_active
  ON analytics_sessions(player_key, ended_at, last_heartbeat_at);

-- Fast daily aggregation by UTC/IST date bucket
CREATE INDEX IF NOT EXISTS idx_sessions_date
  ON analytics_sessions(activity_date, player_type, player_key);

CREATE TABLE IF NOT EXISTS analytics_daily_stats (
  stat_date TEXT PRIMARY KEY,
  total_sessions INTEGER NOT NULL DEFAULT 0,
  guest_sessions INTEGER NOT NULL DEFAULT 0,
  google_sessions INTEGER NOT NULL DEFAULT 0,
  unique_players INTEGER NOT NULL DEFAULT 0,
  unique_guests INTEGER NOT NULL DEFAULT 0,
  unique_google_users INTEGER NOT NULL DEFAULT 0,
  total_playtime_sec INTEGER NOT NULL DEFAULT 0,
  avg_playtime_sec REAL NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

-- Server-authoritative car unlocks per fixed IP player_key (ready for future paid vehicles)
CREATE TABLE IF NOT EXISTS player_unlocks (
  player_key TEXT NOT NULL,
  vehicle_id TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'free' CHECK (source IN ('free', 'paid', 'admin')),
  unlocked_at INTEGER NOT NULL,
  PRIMARY KEY (player_key, vehicle_id)
);

CREATE INDEX IF NOT EXISTS idx_unlocks_player
  ON player_unlocks(player_key);
