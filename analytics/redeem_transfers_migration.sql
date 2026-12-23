-- Migration: Add single-active-device transfer tracking to redeem_codes
-- Applied to bharatdrive-analytics remote D1 on v477
ALTER TABLE redeem_codes ADD COLUMN transfers_used INTEGER NOT NULL DEFAULT 0;
ALTER TABLE redeem_codes ADD COLUMN last_transfer_at INTEGER;
