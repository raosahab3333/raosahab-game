import {
  deriveFixedIpPlayerKey,
  getPlayerUnlockedVehicles,
  jsonResponse,
} from "../../_lib/analytics.js";

// Server-authoritative vehicle unlock lookup per fixed IP player_key
export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env || !env.DB) {
    return jsonResponse({ ok: false, error: "Analytics database not bound" }, 503);
  }
  try {
    const playerKey = await deriveFixedIpPlayerKey(request, env);
    const unlockedVehicles = await getPlayerUnlockedVehicles(env.DB, playerKey);
    return jsonResponse({ ok: true, unlockedVehicles });
  } catch (_) {
    return jsonResponse({ ok: false, error: "Unlock service temporarily unavailable" }, 503);
  }
}
