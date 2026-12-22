-- Bharat by Vishal Yadav — Vehicle Shop & Secure Coin System D1 Migration
-- Backward-compatible, non-destructive. Reuses existing `player_unlocks` table.

CREATE TABLE IF NOT EXISTS player_wallets (
  player_key TEXT PRIMARY KEY,
  coin_balance INTEGER NOT NULL DEFAULT 0 CHECK (coin_balance >= 0),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS purchase_transactions (
  idempotency_key TEXT PRIMARY KEY,
  player_key TEXT NOT NULL,
  vehicle_id TEXT NOT NULL,
  price_coins INTEGER NOT NULL CHECK (price_coins >= 0),
  status TEXT NOT NULL CHECK (status IN ('completed', 'rejected')),
  reason TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_purchase_tx_player
  ON purchase_transactions(player_key, created_at);

CREATE TABLE IF NOT EXISTS purchase_audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_key TEXT NOT NULL,
  vehicle_id TEXT,
  price_coins INTEGER,
  event_type TEXT NOT NULL,
  detail TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_purchase_audit_player
  ON purchase_audit_log(player_key, created_at);

CREATE TABLE IF NOT EXISTS purchase_rate_limits (
  player_key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  req_count INTEGER NOT NULL DEFAULT 0
);
