import {
  HEARTBEAT_INTERVAL_SEC,
  START_COOLDOWN_SEC,
  deriveFixedIpPlayerKey,
  getPlayerUnlockedVehicles,
  jsonResponse,
  nowSec,
  randomHex,
  readJsonBody,
  sanitizeMapZone,
  sanitizePlatform,
  sanitizeVehicleId,
  sha256Hex,
  toIstDateStr,
} from "../../../_lib/analytics.js";

export async function onRequestPost(context) {
  // Analytics tracking disabled globally (0 D1 reads/writes). Redeem & unlocks remain untouched.
  return jsonResponse({ ok: true, disabled: true }, 200);
  const { request, env } = context;
  if (!env || !env.DB) {
    return jsonResponse({ ok: false, error: "Analytics database not bound" }, 503);
  }

  const parsed = await readJsonBody(request, 4096);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status);
  }
  const body = parsed.body;
  const now = nowSec();

  // Assign a fixed deterministic player_key per IP (never trusts browser-supplied identity)
  const playerType = "guest";
  const playerKey = await deriveFixedIpPlayerKey(request, env);

  try {
    // Prevent rapid duplicate session starts for the same IP/player
    const existing = await env.DB
      .prepare(
        `SELECT session_id, last_heartbeat_at
         FROM analytics_sessions
         WHERE player_key = ? AND ended_at IS NULL
         ORDER BY last_heartbeat_at DESC
         LIMIT 1`
      )
      .bind(playerKey)
      .first();

    if (existing && now - existing.last_heartbeat_at < START_COOLDOWN_SEC) {
      return jsonResponse(
        { ok: false, error: "Active session already started recently", retryAfterSec: START_COOLDOWN_SEC },
        429
      );
    }

    // Close any stale un-ended sessions only when one actually exists (avoids redundant D1 query/write)
    if (existing) {
      await env.DB
        .prepare(
          `UPDATE analytics_sessions
           SET ended_at = last_heartbeat_at,
               duration_sec = COALESCE(MAX(0, MIN(604800, last_heartbeat_at - started_at)), 0)
           WHERE player_key = ? AND ended_at IS NULL`
        )
        .bind(playerKey)
        .run();
    }

    const sessionId = crypto.randomUUID();
    const sessionToken = randomHex(32);
    const sessionTokenHash = await sha256Hex(sessionToken);
    const activityDate = toIstDateStr(now);
    const vehicleId = sanitizeVehicleId(body.vehicleId);
    const mapZone = sanitizeMapZone(body.mapZone);
    const platform = sanitizePlatform(body.platform);

    await env.DB.batch([
      env.DB
        .prepare(
          `INSERT INTO analytics_players (player_key, player_type, first_seen_at, last_seen_at, total_sessions)
           VALUES (?, ?, ?, ?, 1)
           ON CONFLICT(player_key) DO UPDATE SET
             last_seen_at = excluded.last_seen_at,
             total_sessions = analytics_players.total_sessions + 1
           WHERE excluded.last_seen_at - analytics_players.last_seen_at > 3600`
        )
        .bind(playerKey, playerType, now, now),
      env.DB
        .prepare(
          `INSERT INTO analytics_sessions (
             session_id, session_token_hash, player_type, player_key,
             started_at, last_heartbeat_at, ended_at, duration_sec,
             activity_date, vehicle_id, map_zone, platform,
             max_speed_kmh, distance_km, heartbeat_count
           ) VALUES (?, ?, ?, ?, ?, ?, NULL, 0, ?, ?, ?, ?, 0, 0, 1)`
        )
        .bind(sessionId, sessionTokenHash, playerType, playerKey, now, now, activityDate, vehicleId, mapZone, platform),
    ]);

    const unlockedVehicles = await getPlayerUnlockedVehicles(env.DB, playerKey);

    return jsonResponse(
      {
        ok: true,
        sessionId,
        sessionToken,
        unlockedVehicles,
        heartbeatIntervalSec: HEARTBEAT_INTERVAL_SEC,
      },
      201
    );
  } catch (_) {
    return jsonResponse({ ok: false, error: "Analytics temporarily unavailable" }, 503);
  }
}
