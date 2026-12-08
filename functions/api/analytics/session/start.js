import {
  HEARTBEAT_INTERVAL_SEC,
  START_COOLDOWN_SEC,
  jsonResponse,
  nowSec,
  randomHex,
  readJsonBody,
  sanitizeMapZone,
  sanitizePlatform,
  sanitizeVehicleId,
  sha256Hex,
  toIstDateStr,
  verifyGoogleIdToken,
} from "../../../_lib/analytics.js";

const GUEST_TOKEN_RE = /^[0-9a-f]{32,64}$/i;

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env || !env.DB) {
    return jsonResponse({ ok: false, error: "Analytics database not bound" }, 503);
  }

  const parsed = await readJsonBody(request, 6144);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status);
  }
  const body = parsed.body;
  const now = nowSec();
  const salt = typeof env.ANALYTICS_SALT === "string" && env.ANALYTICS_SALT ? env.ANALYTICS_SALT : "bharatdrive-default-salt";

  let playerType = "guest";
  let playerKey = "";
  let guestTokenOut = null;

  if (typeof body.googleIdToken === "string" && body.googleIdToken.trim().length > 0) {
    const verified = await verifyGoogleIdToken(body.googleIdToken.trim(), env.GOOGLE_CLIENT_ID);
    if (!verified.ok) {
      return jsonResponse({ ok: false, error: verified.error }, 401);
    }
    playerType = "google";
    playerKey = "g_" + (await sha256Hex(`${salt}:google:${verified.sub}`));
  } else {
    const rawGuest = typeof body.guestToken === "string" && GUEST_TOKEN_RE.test(body.guestToken.trim())
      ? body.guestToken.trim().toLowerCase()
      : randomHex(24);
    guestTokenOut = rawGuest;
    playerType = "guest";
    playerKey = "a_" + (await sha256Hex(`${salt}:guest:${rawGuest}`));
  }

  // Prevent rapid duplicate session starts for the same player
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

  // Close any stale un-ended sessions for this player so online_players stays 1-per-player
  await env.DB
    .prepare(
      `UPDATE analytics_sessions
       SET ended_at = last_heartbeat_at,
           duration_sec = MAX(0, last_heartbeat_at - started_at)
       WHERE player_key = ? AND ended_at IS NULL`
    )
    .bind(playerKey)
    .run();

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
           player_type = excluded.player_type,
           last_seen_at = excluded.last_seen_at,
           total_sessions = analytics_players.total_sessions + 1`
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

  return jsonResponse(
    {
      ok: true,
      sessionId,
      sessionToken,
      guestToken: guestTokenOut,
      playerType,
      heartbeatIntervalSec: HEARTBEAT_INTERVAL_SEC,
    },
    201
  );
}
