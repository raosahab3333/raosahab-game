import {
  deriveFixedIpPlayerKey,
  getPlayerUnlockedVehicles,
  jsonResponse,
  nowSec,
  readJsonBody,
  sanitizeVehicleId,
} from "../../_lib/analytics.js";
import {
  SHOP_CATALOGUE_MAP,
  ensurePlayerInitialized,
  getPlayerWalletBalance,
  logPurchaseAudit,
} from "../../_lib/shop_catalogue.js";

const IDEM_KEY_RE = /^[a-z0-9_\-]{12,80}$/i;
const RATE_WINDOW_SEC = 60;
const RATE_MAX_REQ = 10;
const FORBIDDEN_CLIENT_KEYS = ["price", "priceCoins", "coinBalance", "balance", "owned", "unlocked", "source", "amount"];

async function checkRateLimit(db, playerKey, nowTs) {
  const row = await db
    .prepare(`SELECT window_start, req_count FROM purchase_rate_limits WHERE player_key = ?`)
    .bind(playerKey)
    .first();
  if (!row || nowTs - Number(row.window_start) >= RATE_WINDOW_SEC) {
    await db
      .prepare(
        `INSERT INTO purchase_rate_limits (player_key, window_start, req_count)
         VALUES (?, ?, 1)
         ON CONFLICT(player_key) DO UPDATE SET window_start = excluded.window_start, req_count = 1`
      )
      .bind(playerKey, nowTs)
      .run();
    return true;
  }
  const nextCount = Number(row.req_count || 0) + 1;
  if (nextCount > RATE_MAX_REQ) return false;
  await db
    .prepare(`UPDATE purchase_rate_limits SET req_count = ? WHERE player_key = ?`)
    .bind(nextCount, playerKey)
    .run();
  return true;
}

// POST /api/shop/purchase — Server-authoritative atomic vehicle purchase.
// Accepts ONLY { vehicleId, idempotencyKey }. Rejects any tampered client pricing/ownership fields.
export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env || !env.DB) {
    return jsonResponse({ ok: false, error: "Shop database not bound" }, 503);
  }
  const parsed = await readJsonBody(request, 1024);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status);
  }
  const body = parsed.body;
  const nowTs = nowSec();
  const playerKey = await deriveFixedIpPlayerKey(request, env);

  // Reject any attempt to supply client-controlled price/balance/ownership
  for (const fk of FORBIDDEN_CLIENT_KEYS) {
    if (fk in body) {
      await logPurchaseAudit(env.DB, playerKey, null, null, "tamper_rejected", `forbidden_field:${fk}`, nowTs);
      return jsonResponse({ ok: false, error: "Invalid request fields" }, 400);
    }
  }

  const allowed = await checkRateLimit(env.DB, playerKey, nowTs);
  if (!allowed) {
    await logPurchaseAudit(env.DB, playerKey, null, null, "rate_limited", "exceeded_window", nowTs);
    return jsonResponse({ ok: false, error: "Too many purchase requests. Please wait." }, 429);
  }

  const vehicleId = sanitizeVehicleId(body.vehicleId);
  const idempotencyKey = typeof body.idempotencyKey === "string" ? body.idempotencyKey.trim() : "";
  if (!vehicleId || !IDEM_KEY_RE.test(idempotencyKey)) {
    await logPurchaseAudit(env.DB, playerKey, vehicleId, null, "malformed", "invalid_id_or_idem", nowTs);
    return jsonResponse({ ok: false, error: "Invalid vehicleId or idempotencyKey" }, 400);
  }

  const item = SHOP_CATALOGUE_MAP.get(vehicleId);
  if (!item) {
    await logPurchaseAudit(env.DB, playerKey, vehicleId, null, "unknown_vehicle", "not_in_catalogue", nowTs);
    return jsonResponse({ ok: false, error: "Unknown vehicle" }, 404);
  }

  await ensurePlayerInitialized(env.DB, playerKey, nowTs);

  // Idempotency check: never double-charge on retried/replayed requests
  const existingTx = await env.DB
    .prepare(`SELECT status, vehicle_id, price_coins, reason FROM purchase_transactions WHERE idempotency_key = ?`)
    .bind(idempotencyKey)
    .first();
  if (existingTx) {
    const [coinBalance, unlockedVehicles] = await Promise.all([
      getPlayerWalletBalance(env.DB, playerKey),
      getPlayerUnlockedVehicles(env.DB, playerKey),
    ]);
    return jsonResponse({
      ok: existingTx.status === "completed",
      replayed: true,
      vehicleId: existingTx.vehicle_id,
      priceCoins: existingTx.price_coins,
      coinBalance,
      unlockedVehicles,
      error: existingTx.status === "completed" ? undefined : (existingTx.reason || "Transaction rejected"),
    }, existingTx.status === "completed" ? 200 : 409);
  }

  // Already owned check
  const existingUnlock = await env.DB
    .prepare(`SELECT 1 AS ok FROM player_unlocks WHERE player_key = ? AND vehicle_id = ?`)
    .bind(playerKey, vehicleId)
    .first();
  if (existingUnlock) {
    const [coinBalance, unlockedVehicles] = await Promise.all([
      getPlayerWalletBalance(env.DB, playerKey),
      getPlayerUnlockedVehicles(env.DB, playerKey),
    ]);
    return jsonResponse({
      ok: true,
      alreadyOwned: true,
      vehicleId,
      coinBalance,
      unlockedVehicles,
    });
  }

  const price = item.price;
  if (price < 0 || !Number.isInteger(price)) {
    return jsonResponse({ ok: false, error: "Invalid server catalogue price" }, 500);
  }

  // Atomic D1 batch: conditional debit + unlock only if debit succeeded + idempotency ledger
  const txKey = `${playerKey}:${idempotencyKey}`;
  try {
    const [debitRes] = await env.DB.batch([
      env.DB
        .prepare(
          `UPDATE player_wallets
           SET coin_balance = coin_balance - ?, updated_at = ?
           WHERE player_key = ? AND coin_balance >= ?`
        )
        .bind(price, nowTs, playerKey, price),
      env.DB
        .prepare(
          `INSERT INTO purchase_transactions (idempotency_key, player_key, vehicle_id, price_coins, status, reason, created_at)
           SELECT ?, ?, ?, ?, 'completed', NULL, ?
           WHERE changes() = 1`
        )
        .bind(idempotencyKey, playerKey, vehicleId, price, nowTs),
      env.DB
        .prepare(
          `INSERT OR IGNORE INTO player_unlocks (player_key, vehicle_id, source, unlocked_at)
           SELECT ?, ?, 'paid', ?
           WHERE EXISTS (
             SELECT 1 FROM purchase_transactions
             WHERE idempotency_key = ? AND player_key = ? AND vehicle_id = ? AND status = 'completed'
           )`
        )
        .bind(playerKey, vehicleId, nowTs, idempotencyKey, playerKey, vehicleId),
    ]);

    const debited = debitRes && debitRes.meta && Number(debitRes.meta.changes) === 1;
    const [coinBalance, unlockedVehicles] = await Promise.all([
      getPlayerWalletBalance(env.DB, playerKey),
      getPlayerUnlockedVehicles(env.DB, playerKey),
    ]);

    if (!debited) {
      await env.DB
        .prepare(
          `INSERT OR IGNORE INTO purchase_transactions (idempotency_key, player_key, vehicle_id, price_coins, status, reason, created_at)
           VALUES (?, ?, ?, ?, 'rejected', 'insufficient_balance', ?)`
        )
        .bind(idempotencyKey, playerKey, vehicleId, price, nowTs)
        .run();
      await logPurchaseAudit(env.DB, playerKey, vehicleId, price, "insufficient_balance", `bal:${coinBalance},tx:${txKey.slice(0, 12)}`, nowTs);
      return jsonResponse({
        ok: false,
        error: "Insufficient coin balance",
        vehicleId,
        requiredCoins: price,
        coinBalance,
        unlockedVehicles,
      }, 402);
    }

    await logPurchaseAudit(env.DB, playerKey, vehicleId, price, "purchased", `bal_after:${coinBalance}`, nowTs);
    return jsonResponse({
      ok: true,
      vehicleId,
      priceCoins: price,
      coinBalance,
      unlockedVehicles,
    });
  } catch (err) {
    await logPurchaseAudit(env.DB, playerKey, vehicleId, price, "tx_error", String(err && err.message || err).slice(0, 120), nowTs);
    return jsonResponse({ ok: false, error: "Purchase transaction failed safely" }, 500);
  }
}
