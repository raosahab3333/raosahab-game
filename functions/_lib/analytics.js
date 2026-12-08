// Shared helpers for Bharat by Vishal Yadav — Phase 1 Private Analytics
// Runs inside Cloudflare Pages Functions (Workers runtime).

export const ONLINE_WINDOW_SEC = 90;
export const HEARTBEAT_INTERVAL_SEC = 45;
export const MIN_HEARTBEAT_GAP_SEC = 20;
export const START_COOLDOWN_SEC = 8;

const ALLOWED_PLATFORMS = new Set(["pc", "mobile", "unknown"]);
const SAFE_ID_RE = /^[a-z0-9_]{1,48}$/i;
const SAFE_ZONE_RE = /^[a-z0-9_\- ]{1,48}$/i;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TOKEN_RE = /^[0-9a-f]{48,96}$/i;

export function nowSec() {
  return Math.floor(Date.now() / 1000);
}

// Use IST (+05:30) date bucket for daily analytics consistency
export function toIstDateStr(epochSec) {
  const istMs = (epochSec + 19800) * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
}

export function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function readJsonBody(request, maxBytes = 4096) {
  const lenHeader = request.headers.get("content-length");
  if (lenHeader && Number(lenHeader) > maxBytes) {
    return { ok: false, status: 413, error: "Payload too large" };
  }
  try {
    const text = await request.text();
    if (text.length > maxBytes) {
      return { ok: false, status: 413, error: "Payload too large" };
    }
    if (!text) return { ok: true, body: {} };
    const body = JSON.parse(text);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return { ok: false, status: 400, error: "Invalid JSON object" };
    }
    return { ok: true, body };
  } catch (_) {
    return { ok: false, status: 400, error: "Malformed JSON" };
  }
}

export function randomHex(byteLen = 24) {
  const bytes = new Uint8Array(byteLen);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

export async function sha256Hex(input) {
  const data = new TextEncoder().encode(String(input));
  const digest = await crypto.subtle.digest("SHA-256", data);
  const bytes = new Uint8Array(digest);
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

export function timingSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function sanitizePlatform(val) {
  if (typeof val !== "string") return "unknown";
  const v = val.trim().toLowerCase();
  return ALLOWED_PLATFORMS.has(v) ? v : "unknown";
}

export function sanitizeVehicleId(val) {
  if (typeof val !== "string") return null;
  const v = val.trim();
  return SAFE_ID_RE.test(v) ? v : null;
}

export function sanitizeMapZone(val) {
  if (typeof val !== "string") return null;
  const v = val.trim();
  return SAFE_ZONE_RE.test(v) ? v : null;
}

export function clampNum(val, min, max, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function isValidSessionId(val) {
  return typeof val === "string" && UUID_RE.test(val);
}

export function isValidSessionToken(val) {
  return typeof val === "string" && TOKEN_RE.test(val);
}

// Verify Google ID Token server-side; never trust browser-submitted user IDs or emails.
export async function verifyGoogleIdToken(idToken, expectedClientId) {
  if (typeof idToken !== "string" || idToken.length < 20 || idToken.length > 4096) {
    return { ok: false, error: "Invalid Google token format" };
  }
  if (!expectedClientId) {
    return { ok: false, error: "Google OAuth not configured on server" };
  }
  try {
    const url = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`;
    const resp = await fetch(url, { method: "GET" });
    if (!resp.ok) {
      return { ok: false, error: "Google token verification failed" };
    }
    const info = await resp.json();
    const issOk = info.iss === "https://accounts.google.com" || info.iss === "accounts.google.com";
    const audOk = info.aud === expectedClientId;
    const expOk = Number(info.exp) > nowSec();
    if (!issOk || !audOk || !expOk || !info.sub) {
      return { ok: false, error: "Google token claims invalid or expired" };
    }
    return { ok: true, sub: String(info.sub) };
  } catch (_) {
    return { ok: false, error: "Google token verification error" };
  }
}

export async function refreshDailyRollup(db, statDate, updatedAtSec) {
  const row = await db
    .prepare(
      `SELECT
         COUNT(*) AS total_sessions,
         SUM(CASE WHEN player_type = 'guest' THEN 1 ELSE 0 END) AS guest_sessions,
         SUM(CASE WHEN player_type = 'google' THEN 1 ELSE 0 END) AS google_sessions,
         COUNT(DISTINCT player_key) AS unique_players,
         COUNT(DISTINCT CASE WHEN player_type = 'guest' THEN player_key END) AS unique_guests,
         COUNT(DISTINCT CASE WHEN player_type = 'google' THEN player_key END) AS unique_google_users,
         COALESCE(SUM(duration_sec), 0) AS total_playtime_sec,
         COALESCE(AVG(CASE WHEN duration_sec > 0 THEN duration_sec END), 0) AS avg_playtime_sec
       FROM analytics_sessions
       WHERE activity_date = ?`
    )
    .bind(statDate)
    .first();

  if (!row) return;

  await db
    .prepare(
      `INSERT INTO analytics_daily_stats (
         stat_date, total_sessions, guest_sessions, google_sessions,
         unique_players, unique_guests, unique_google_users,
         total_playtime_sec, avg_playtime_sec, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(stat_date) DO UPDATE SET
         total_sessions = excluded.total_sessions,
         guest_sessions = excluded.guest_sessions,
         google_sessions = excluded.google_sessions,
         unique_players = excluded.unique_players,
         unique_guests = excluded.unique_guests,
         unique_google_users = excluded.unique_google_users,
         total_playtime_sec = excluded.total_playtime_sec,
         avg_playtime_sec = excluded.avg_playtime_sec,
         updated_at = excluded.updated_at`
    )
    .bind(
      statDate,
      row.total_sessions || 0,
      row.guest_sessions || 0,
      row.google_sessions || 0,
      row.unique_players || 0,
      row.unique_guests || 0,
      row.unique_google_users || 0,
      row.total_playtime_sec || 0,
      Math.round((row.avg_playtime_sec || 0) * 100) / 100,
      updatedAtSec
    )
    .run();
}
