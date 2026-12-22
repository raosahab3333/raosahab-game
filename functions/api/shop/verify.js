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
} from "../../_lib/shop_catalogue.js";

// POST /api/shop/verify — Authoritative check whether player may drive a vehicle.
export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env || !env.DB) {
    return jsonResponse({ ok: false, allowed: false, error: "Shop database not bound" }, 503);
  }
  const parsed = await readJsonBody(request, 512);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, allowed: false, error: parsed.error }, parsed.status);
  }
  const vehicleId = sanitizeVehicleId(parsed.body.vehicleId);
  if (!vehicleId || !SHOP_CATALOGUE_MAP.has(vehicleId)) {
    return jsonResponse({ ok: false, allowed: false, error: "Unknown vehicle" }, 404);
  }
  const playerKey = await deriveFixedIpPlayerKey(request, env);
  await ensurePlayerInitialized(env.DB, playerKey, nowSec());
  const unlocked = await getPlayerUnlockedVehicles(env.DB, playerKey);
  const allowed = unlocked.includes(vehicleId);
  return jsonResponse({
    ok: true,
    vehicleId,
    allowed,
    reason: allowed ? "owned" : "locked",
  });
}
