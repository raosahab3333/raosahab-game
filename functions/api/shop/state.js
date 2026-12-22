import {
  deriveFixedIpPlayerKey,
  getPlayerUnlockedVehicles,
  jsonResponse,
  nowSec,
} from "../../_lib/analytics.js";
import {
  SHOP_CATALOGUE,
  ensurePlayerInitialized,
  getPlayerWalletBalance,
} from "../../_lib/shop_catalogue.js";

// GET /api/shop/state — Server-authoritative wallet balance, unlocks, and catalogue.
// New players are initialized exactly once with 0 coins and free Scorpio-N only.
export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env || !env.DB) {
    return jsonResponse({ ok: false, error: "Shop database not bound" }, 503);
  }
  const nowTs = nowSec();
  const playerKey = await deriveFixedIpPlayerKey(request, env);
  await ensurePlayerInitialized(env.DB, playerKey, nowTs);
  const [coinBalance, unlockedVehicles] = await Promise.all([
    getPlayerWalletBalance(env.DB, playerKey),
    getPlayerUnlockedVehicles(env.DB, playerKey),
  ]);
  return jsonResponse({
    ok: true,
    coinBalance,
    unlockedVehicles,
    catalogue: SHOP_CATALOGUE,
  });
}
