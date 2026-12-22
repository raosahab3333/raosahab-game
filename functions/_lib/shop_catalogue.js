// Authoritative Server-Side Vehicle Shop Catalogue (Workers / Pages Functions)
// Single source of truth for prices, order, and free starter vehicle entitlement.

export const FREE_STARTER_VEHICLE_ID = "scorpio_n_z8l_4wd";
export const STARTING_COIN_BALANCE = 0;

export const SHOP_CATALOGUE = Object.freeze([
  Object.freeze({ order: 1, id: "scorpio_n_z8l_4wd", name: "Mahindra Scorpio-N", price: 0, free: true }),
  Object.freeze({ order: 2, id: "maruti_swift", name: "Maruti Suzuki Swift", price: 2000, free: false }),
  Object.freeze({ order: 3, id: "hero_splendor", name: "Hero Splendor Modified", price: 2000, free: false }),
  Object.freeze({ order: 4, id: "maruti_baleno", name: "Maruti Suzuki Baleno", price: 2200, free: false }),
  Object.freeze({ order: 5, id: "re_bullet_350", name: "Royal Enfield Bullet 350", price: 2400, free: false }),
  Object.freeze({ order: 6, id: "mahindra_bolero", name: "Mahindra Bolero", price: 2600, free: false }),
  Object.freeze({ order: 7, id: "toyota_innova", name: "Toyota Innova", price: 2800, free: false }),
  Object.freeze({ order: 8, id: "maruti_brezza", name: "Maruti Brezza", price: 3000, free: false }),
  Object.freeze({ order: 9, id: "hyundai_creta", name: "Hyundai Creta", price: 3200, free: false }),
  Object.freeze({ order: 10, id: "maruti_fronx", name: "Maruti Fronx", price: 3400, free: false }),
  Object.freeze({ order: 11, id: "swaraj_855", name: "Swaraj 855", price: 3600, free: false }),
  Object.freeze({ order: 12, id: "mahindra_thar_2door", name: "Thar 2 Door", price: 3800, free: false }),
  Object.freeze({ order: 13, id: "tata_safari", name: "Tata Safari Kryotec", price: 4100, free: false }),
  Object.freeze({ order: 14, id: "mahindra_scorpio_s11", name: "Mahindra Scorpio S11", price: 4400, free: false }),
  Object.freeze({ order: 15, id: "mahindra_xuv_7xo", name: "Mahindra XUV 7XO", price: 4600, free: false }),
  Object.freeze({ order: 16, id: "mahindra_thar_roxx", name: "Mahindra Thar ROXX Modified", price: 4900, free: false }),
  Object.freeze({ order: 17, id: "ford_endeavour", name: "Ford Endeavour", price: 5300, free: false }),
  Object.freeze({ order: 18, id: "fortuner_2021_4x4", name: "Toyota Fortuner", price: 5800, free: false }),
  Object.freeze({ order: 19, id: "fortuner_legender", name: "Toyota Fortuner Legender", price: 6300, free: false }),
  Object.freeze({ order: 20, id: "toyota_hilux", name: "Toyota Hilux", price: 6700, free: false }),
  Object.freeze({ order: 21, id: "bmw_m4", name: "BMW M4 CSL", price: 7000, free: false }),
]);

export const SHOP_CATALOGUE_MAP = new Map(SHOP_CATALOGUE.map((v) => [v.id, v]));

export async function ensurePlayerInitialized(db, playerKey, nowTs) {
  await db.batch([
    db
      .prepare(
        `INSERT OR IGNORE INTO player_wallets (player_key, coin_balance, created_at, updated_at)
         VALUES (?, ?, ?, ?)`
      )
      .bind(playerKey, STARTING_COIN_BALANCE, nowTs, nowTs),
    db
      .prepare(
        `INSERT OR IGNORE INTO player_unlocks (player_key, vehicle_id, source, unlocked_at)
         VALUES (?, ?, 'free', ?)`
      )
      .bind(playerKey, FREE_STARTER_VEHICLE_ID, nowTs),
  ]);
}

export async function getPlayerWalletBalance(db, playerKey) {
  const row = await db
    .prepare(`SELECT coin_balance FROM player_wallets WHERE player_key = ?`)
    .bind(playerKey)
    .first();
  if (!row || !Number.isFinite(Number(row.coin_balance))) return 0;
  return Math.max(0, Math.floor(Number(row.coin_balance)));
}

export async function logPurchaseAudit(db, playerKey, vehicleId, priceCoins, eventType, detail, nowTs) {
  try {
    await db
      .prepare(
        `INSERT INTO purchase_audit_log (player_key, vehicle_id, price_coins, event_type, detail, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .bind(playerKey, vehicleId || null, priceCoins ?? null, eventType, detail || null, nowTs)
      .run();
  } catch (_) {}
}
