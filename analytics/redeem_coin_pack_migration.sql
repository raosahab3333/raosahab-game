-- Migration: Support ₹49 10,000-coin redeem codes in redeem_codes
-- Applied to bharatdrive-analytics remote D1 on v480
ALTER TABLE redeem_codes ADD COLUMN reward_type TEXT NOT NULL DEFAULT 'all_vehicles';
ALTER TABLE redeem_codes ADD COLUMN coin_amount INTEGER NOT NULL DEFAULT 0;
