import {
  clampNum,
  isValidSessionId,
  isValidSessionToken,
  jsonResponse,
  nowSec,
  readJsonBody,
  sanitizeMapZone,
  sanitizeVehicleId,
  sha256Hex,
  timingSafeEqual,
} from "../../../_lib/analytics.js";

export async function onRequestPost(context) {
  // Analytics tracking disabled globally (0 D1 reads/writes).
  return jsonResponse({ ok: true, disabled: true }, 200);
  const { request, env } = context;
  if (!env || !env.DB) {
    return jsonResponse({ ok: false, error: "Analytics database not bound" }, 503);
  }

  const parsed = await readJsonBody(request, 2048);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status);
  }
  const body = parsed.body;

  if (!isValidSessionId(body.sessionId) || !isValidSessionToken(body.sessionToken)) {
    return jsonResponse({ ok: false, error: "Invalid session credentials" }, 400);
  }

  try {
    const row = await env.DB
      .prepare(
        `SELECT session_token_hash, started_at, ended_at, activity_date
         FROM analytics_sessions
         WHERE session_id = ?`
      )
      .bind(body.sessionId)
      .first();

    if (!row) {
      return jsonResponse({ ok: false, error: "Session not found" }, 404);
    }

    const providedHash = await sha256Hex(body.sessionToken);
    if (!timingSafeEqual(providedHash, row.session_token_hash)) {
      return jsonResponse({ ok: false, error: "Unauthorized session token" }, 401);
    }

    if (row.ended_at !== null) {
      return jsonResponse({ ok: true, alreadyEnded: true });
    }

    const now = nowSec();
    const durationSec = Math.round(clampNum(now - Number(row.started_at), 0, 604800, 0));
    const vehicleId = sanitizeVehicleId(body.vehicleId);
    const mapZone = sanitizeMapZone(body.mapZone);
    const maxSpeedKmh = Math.round(clampNum(body.maxSpeedKmh, 0, 450, 0));
    const distanceKm = Math.round(clampNum(body.distanceKm, 0, 5000, 0) * 100) / 100;

    await env.DB
      .prepare(
        `UPDATE analytics_sessions
         SET ended_at = ?,
             last_heartbeat_at = ?,
             duration_sec = ?,
             vehicle_id = COALESCE(?, vehicle_id),
             map_zone = COALESCE(?, map_zone),
             max_speed_kmh = MAX(max_speed_kmh, ?),
             distance_km = MAX(distance_km, ?)
         WHERE session_id = ? AND ended_at IS NULL`
      )
      .bind(now, now, durationSec, vehicleId, mapZone, maxSpeedKmh, distanceKm, body.sessionId)
      .run();

    // Removed per-session refreshDailyRollup() to prevent O(N^2) D1 rows_read scans.
    // Live daily totals are computed on-demand in /api/analytics/summary.

    return jsonResponse({ ok: true, durationSec });
  } catch (_) {
    return jsonResponse({ ok: false, error: "Analytics temporarily unavailable" }, 503);
  }
}
