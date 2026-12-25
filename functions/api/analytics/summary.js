import {
  ONLINE_WINDOW_SEC,
  jsonResponse,
  nowSec,
  timingSafeEqual,
  toIstDateStr,
} from "../../_lib/analytics.js";

// Private aggregate analytics summary endpoint (admin-only, never exposes individual player PII).
export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env || !env.DB) {
    return jsonResponse({ ok: false, error: "Analytics database not bound" }, 503);
  }

  const adminSecret = typeof env.ANALYTICS_ADMIN_SECRET === "string" ? env.ANALYTICS_ADMIN_SECRET : "";
  if (!adminSecret) {
    return jsonResponse({ ok: false, error: "Admin secret not configured" }, 503);
  }

  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token || !timingSafeEqual(token, adminSecret)) {
    return jsonResponse({ ok: false, error: "Unauthorized" }, 401);
  }

  const now = nowSec();
  const cutoff = now - ONLINE_WINDOW_SEC;
  const todayDate = toIstDateStr(now);

  try {
    const [onlineRow, todayRow, regRow, dailyRows] = await Promise.all([
      env.DB
        .prepare(
          `SELECT
             COUNT(DISTINCT player_key) AS online_total,
             COUNT(DISTINCT CASE WHEN player_type = 'guest' THEN player_key END) AS online_guests,
             COUNT(DISTINCT CASE WHEN player_type = 'google' THEN player_key END) AS online_google
           FROM analytics_sessions
           WHERE ended_at IS NULL AND last_heartbeat_at >= ?`
        )
        .bind(cutoff)
        .first(),
      env.DB
        .prepare(
          `SELECT
             COUNT(*) AS total_sessions,
             SUM(CASE WHEN player_type = 'guest' THEN 1 ELSE 0 END) AS guest_sessions,
             SUM(CASE WHEN player_type = 'google' THEN 1 ELSE 0 END) AS google_sessions,
             COUNT(DISTINCT player_key) AS unique_players,
             COUNT(DISTINCT CASE WHEN player_type = 'guest' THEN player_key END) AS unique_guests,
             COUNT(DISTINCT CASE WHEN player_type = 'google' THEN player_key END) AS unique_google_users,
             COALESCE(AVG(CASE WHEN duration_sec > 0 THEN duration_sec END), 0) AS avg_playtime_sec
           FROM analytics_sessions
           WHERE activity_date = ?`
        )
        .bind(todayDate)
        .first(),
      env.DB
        .prepare(
          `SELECT COUNT(*) AS registered_users
           FROM analytics_players
           WHERE player_type = 'google'`
        )
        .first(),
      env.DB
        .prepare(
          `SELECT stat_date, total_sessions, guest_sessions, google_sessions,
                  unique_players, unique_guests, unique_google_users,
                  total_playtime_sec, avg_playtime_sec
           FROM analytics_daily_stats
           ORDER BY stat_date DESC
           LIMIT 30`
        )
        .all(),
    ]);

    return jsonResponse({
      ok: true,
      onlineWindowSec: ONLINE_WINDOW_SEC,
      onlinePlayers: {
        total: onlineRow?.online_total || 0,
        guests: onlineRow?.online_guests || 0,
        google: onlineRow?.online_google || 0,
      },
      registeredUsers: regRow?.registered_users || 0,
      today: {
        date: todayDate,
        uniquePlayers: todayRow?.unique_players || 0,
        uniqueGuests: todayRow?.unique_guests || 0,
        uniqueGoogleUsers: todayRow?.unique_google_users || 0,
        totalSessions: todayRow?.total_sessions || 0,
        guestSessions: todayRow?.guest_sessions || 0,
        googleSessions: todayRow?.google_sessions || 0,
        avgPlaytimeSec: Math.round((todayRow?.avg_playtime_sec || 0) * 100) / 100,
      },
      daily: dailyRows?.results || [],
    });
  } catch (_) {
    return jsonResponse({ ok: false, error: "Analytics temporarily unavailable" }, 503);
  }
}
