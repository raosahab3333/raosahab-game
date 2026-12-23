-- Bharat by Vishal Yadav — Limited Unlock All Vehicles (10 one-time hashed redeem codes)
-- Only SHA-256 hashes are stored. Plaintext codes are never committed to the repo.

CREATE TABLE IF NOT EXISTS redeem_codes (
  code_hash TEXT PRIMARY KEY,
  used INTEGER NOT NULL DEFAULT 0 CHECK (used IN (0, 1)),
  used_by TEXT,
  used_at INTEGER
);

CREATE TABLE IF NOT EXISTS player_all_vehicles (
  player_key TEXT PRIMARY KEY,
  code_hash TEXT,
  unlocked_at INTEGER NOT NULL
);

INSERT OR IGNORE INTO redeem_codes (code_hash, used) VALUES
  ('593c9f49b5ef0dcf3fc5424f1b04577cb2fd8b9760b841ea77c497a998f4f336', 0),
  ('6b54bfacddf1458a0fa4738a1defd92451b4cbed7abb3aafe0f36213969d0e1d', 0),
  ('58a932cf58ceba49cda1bbc41c0ce81e7c2176cc961d469e2a59dae6a6326596', 0),
  ('a617c3daa0048707ff6f27da3f024ac2fd24f698283b23b9834d9b81c27a9d79', 0),
  ('699cf523c462885eec297b3b34148b158e5a340de9cc7e3b47355311416626a6', 0),
  ('7298bb311ffb1573921966fa0bf2b1fe469aaff654b388e32731735fc29cc262', 0),
  ('3d93511a51828556a7db4c7dee52f0032cb7e360a0822df62a33e1f0df4332e4', 0),
  ('79627e70042cc239272ae54c469036547a5af5804db251eb8daf86546cc8305a', 0),
  ('bc0b3936b019ae76bfa888b4f5e4fa79dc3a18eb1d05f3848f2a1ef53843b81c', 0),
  ('ba32e227e5a9956a95a3bebd1789ff4c5c4c793f4a24f4e55fa20821c548a667', 0);
