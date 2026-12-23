import {
  deriveFixedIpPlayerKey,
  jsonResponse,
  nowSec,
  readJsonBody,
  sha256Hex,
  timingSafeEqual,
} from "../_lib/analytics.js";

const CODE_RE = /^BHARAT-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ENT_COOKIE_NAME = "bharat_ent";
const ENT_COOKIE_MAX_AGE = 315360000; // 10 years
const MAX_TRANSFERS = 3;

function getDeviceKey(request) {
  const raw = request.headers.get("X-Bharat-Device-Id") || "";
  const id = raw.trim().toLowerCase();
  return UUID_RE.test(id) ? `dev_${id}` : null;
}

function getSigningSecret(env) {
  if (env && typeof env.ENTITLEMENT_SECRET === "string" && env.ENTITLEMENT_SECRET) {
    return env.ENTITLEMENT_SECRET;
  }
  if (env && typeof env.ANALYTICS_SALT === "string" && env.ANALYTICS_SALT) {
    return env.ANALYTICS_SALT;
  }
  return "bharatdrive-default-salt";
}

async function hmacHex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  const bytes = new Uint8Array(sig);
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

async function buildCookieHeader(playerKey, env) {
  const sig = await hmacHex(getSigningSecret(env), `${ENT_COOKIE_NAME}:${playerKey}`);
  const value = `${encodeURIComponent(playerKey)}.${sig}`;
  return `${ENT_COOKIE_NAME}=${value}; Path=/; Max-Age=${ENT_COOKIE_MAX_AGE}; HttpOnly; Secure; SameSite=Lax`;
}

async function getCookiePlayerKey(request, env) {
  const rawCookie = request.headers.get("Cookie") || "";
  if (!rawCookie) return null;
  const parts = rawCookie.split(";");
  let token = "";
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i].trim();
    if (p.startsWith(`${ENT_COOKIE_NAME}=`)) {
      token = p.slice(ENT_COOKIE_NAME.length + 1);
      break;
    }
  }
  if (!token) return null;
  const dotIdx = token.lastIndexOf(".");
  if (dotIdx <= 0) return null;
  const encodedKey = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!/^[0-9a-f]{64}$/i.test(sig)) return null;
  let playerKey = "";
  try {
    playerKey = decodeURIComponent(encodedKey);
  } catch (_) {
    return null;
  }
  if (!/^(dev_|ip_)[a-z0-9\-]+$/i.test(playerKey)) return null;
  const expected = await hmacHex(getSigningSecret(env), `${ENT_COOKIE_NAME}:${playerKey}`);
  return timingSafeEqual(sig.toLowerCase(), expected.toLowerCase()) ? playerKey : null;
}

function jsonWithCookie(data, status, setCookieValue) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (setCookieValue) headers["Set-Cookie"] = setCookieValue;
  return new Response(JSON.stringify(data), { status, headers });
}

// GET /api/redeem — Check permanent All-Vehicles entitlement across signed cookie, device key, and legacy IP key.
export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env || !env.DB) {
    return jsonResponse({ ok: false, allVehiclesUnlocked: false, error: "Unable to verify code. Please try again." }, 503);
  }
  try {
    const cookieKey = await getCookiePlayerKey(request, env);
    const devKey = getDeviceKey(request);
    const ipKey = await deriveFixedIpPlayerKey(request, env);

    const keys = [];
    if (cookieKey) keys.push(cookieKey);
    if (devKey && !keys.includes(devKey)) keys.push(devKey);
    if (ipKey && !keys.includes(ipKey)) keys.push(ipKey);

    const placeholders = keys.map(() => "?").join(", ");
    const row = await env.DB
      .prepare(`SELECT player_key, code_hash, unlocked_at FROM player_all_vehicles WHERE player_key IN (${placeholders}) ORDER BY unlocked_at ASC LIMIT 1`)
      .bind(...keys)
      .first();

    if (!row) {
      const clearCookie = cookieKey
        ? `${ENT_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`
        : null;
      return jsonWithCookie({ ok: true, allVehiclesUnlocked: false, unlockedAt: null }, 200, clearCookie);
    }

    // Determine canonical active key for cookie refresh & legacy IP auto-migration
    const targetKey = devKey || row.player_key;
    if (devKey && row.player_key !== devKey) {
      if (row.player_key.startsWith("ip_")) {
        // Migrate legacy IP-bound entitlement permanently to dev_<uuid>
        const stmts = [
          env.DB
            .prepare(`DELETE FROM player_all_vehicles WHERE player_key = ?`)
            .bind(row.player_key),
          env.DB
            .prepare(`INSERT OR IGNORE INTO player_all_vehicles (player_key, code_hash, unlocked_at) VALUES (?, ?, ?)`)
            .bind(devKey, row.code_hash || null, row.unlocked_at || nowSec()),
        ];
        if (row.code_hash) {
          stmts.push(
            env.DB
              .prepare(`UPDATE redeem_codes SET used_by = ? WHERE code_hash = ? AND used = 1 AND used_by = ?`)
              .bind(devKey, row.code_hash, row.player_key)
          );
        }
        await env.DB.batch(stmts).catch(() => {});
      }
    }

    const cookieVal = await buildCookieHeader(row.player_key.startsWith("ip_") && devKey ? targetKey : row.player_key, env);
    return jsonWithCookie(
      {
        ok: true,
        allVehiclesUnlocked: true,
        unlockedAt: row.unlocked_at,
      },
      200,
      cookieVal
    );
  } catch (_) {
    return jsonResponse({ ok: false, allVehiclesUnlocked: false, error: "Unable to verify code. Please try again." }, 500);
  }
}

// POST /api/redeem — Atomic one-time redemption + single-active-device recovery/transfer (max 3 transfers).
export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env || !env.DB) {
    return jsonResponse({ ok: false, error: "Unable to verify code. Please try again." }, 503);
  }
  const parsed = await readJsonBody(request, 512);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: "Invalid redeem code." }, 400);
  }
  const rawCode = typeof parsed.body.code === "string" ? parsed.body.code.trim().toUpperCase() : "";
  if (!CODE_RE.test(rawCode)) {
    return jsonResponse({ ok: false, error: "Invalid redeem code." }, 400);
  }
  try {
    const codeHash = await sha256Hex(rawCode);
    const cookieKey = await getCookiePlayerKey(request, env);
    const devKey = getDeviceKey(request);
    const ipKey = await deriveFixedIpPlayerKey(request, env);
    const primaryKey = devKey || cookieKey || ipKey;
    const nowTs = nowSec();

    const existing = await env.DB
      .prepare(`SELECT used, used_by, used_at, transfers_used FROM redeem_codes WHERE code_hash = ?`)
      .bind(codeHash)
      .first();

    if (!existing) {
      return jsonResponse({ ok: false, error: "Invalid redeem code." }, 404);
    }

    if (existing.used === 1) {
      const ownerKey = String(existing.used_by || "");
      const unlockedAt = existing.used_at || nowTs;

      // Case A: Same owner (matches device key, signed cookie, or same legacy IP) — zero transfer consumed
      if (ownerKey === primaryKey || (cookieKey && ownerKey === cookieKey) || ownerKey === ipKey) {
        const activeKey = devKey || ownerKey;
        const stmts = [
          env.DB
            .prepare(`INSERT OR IGNORE INTO player_all_vehicles (player_key, code_hash, unlocked_at) VALUES (?, ?, ?)`)
            .bind(activeKey, codeHash, unlockedAt),
        ];
        if (devKey && ownerKey.startsWith("ip_")) {
          stmts.push(
            env.DB
              .prepare(`DELETE FROM player_all_vehicles WHERE code_hash = ? AND player_key != ?`)
              .bind(codeHash, activeKey),
            env.DB
              .prepare(`UPDATE redeem_codes SET used_by = ? WHERE code_hash = ? AND used = 1`)
              .bind(activeKey, codeHash)
          );
        }
        await env.DB.batch(stmts);
        const cookieVal = await buildCookieHeader(activeKey, env);
        return jsonWithCookie(
          {
            ok: true,
            allVehiclesUnlocked: true,
            alreadyRedeemedByYou: true,
            message: "Congratulations! All vehicles have been unlocked permanently.",
          },
          200,
          cookieVal
        );
      }

      // Case B: Legacy IP-bound redemption from before v476 — migrate cleanly to current device (no transfer consumed)
      if (ownerKey.startsWith("ip_")) {
        const [migRes] = await env.DB.batch([
          env.DB
            .prepare(`UPDATE redeem_codes SET used_by = ? WHERE code_hash = ? AND used = 1 AND used_by = ?`)
            .bind(primaryKey, codeHash, ownerKey),
          env.DB
            .prepare(`DELETE FROM player_all_vehicles WHERE code_hash = ? AND changes() = 1`)
            .bind(codeHash),
          env.DB
            .prepare(
              `INSERT OR REPLACE INTO player_all_vehicles (player_key, code_hash, unlocked_at)
               SELECT ?, ?, ?
               WHERE EXISTS (SELECT 1 FROM redeem_codes WHERE code_hash = ? AND used = 1 AND used_by = ?)`
            )
            .bind(primaryKey, codeHash, unlockedAt, codeHash, primaryKey),
        ]);
        const migrated = migRes && migRes.meta && Number(migRes.meta.changes) === 1;
        if (!migrated) {
          return jsonResponse({ ok: false, error: "Unable to verify code. Please try again." }, 409);
        }
        const cookieVal = await buildCookieHeader(primaryKey, env);
        return jsonWithCookie(
          {
            ok: true,
            allVehiclesUnlocked: true,
            migratedFromLegacy: true,
            message: "Congratulations! All vehicles have been unlocked permanently.",
          },
          200,
          cookieVal
        );
      }

      // Case C: Device transfer (new phone / cleared browser data) — strictly 1 active device, max 3 transfers
      const usedTransfers = Number(existing.transfers_used || 0);
      if (usedTransfers >= MAX_TRANSFERS) {
        return jsonResponse({ ok: false, error: "Maximum device transfers reached for this code." }, 409);
      }
      const [trRes] = await env.DB.batch([
        env.DB
          .prepare(
            `UPDATE redeem_codes
             SET used_by = ?, transfers_used = transfers_used + 1, last_transfer_at = ?
             WHERE code_hash = ? AND used = 1 AND used_by = ? AND transfers_used < ?`
          )
          .bind(primaryKey, nowTs, codeHash, ownerKey, MAX_TRANSFERS),
        env.DB
          .prepare(`DELETE FROM player_all_vehicles WHERE code_hash = ? AND EXISTS (SELECT 1 FROM redeem_codes WHERE code_hash = ? AND used_by = ?)`)
          .bind(codeHash, codeHash, primaryKey),
        env.DB
          .prepare(
            `INSERT OR REPLACE INTO player_all_vehicles (player_key, code_hash, unlocked_at)
             SELECT ?, ?, ?
             WHERE EXISTS (SELECT 1 FROM redeem_codes WHERE code_hash = ? AND used = 1 AND used_by = ?)`
          )
          .bind(primaryKey, codeHash, unlockedAt, codeHash, primaryKey),
      ]);
      const transferred = trRes && trRes.meta && Number(trRes.meta.changes) === 1;
      if (!transferred) {
        return jsonResponse({ ok: false, error: "Maximum device transfers reached for this code." }, 409);
      }
      const cookieVal = await buildCookieHeader(primaryKey, env);
      return jsonWithCookie(
        {
          ok: true,
          allVehiclesUnlocked: true,
          transferred: true,
          message: "Congratulations! All vehicles have been unlocked permanently.",
        },
        200,
        cookieVal
      );
    }

    // First-time redemption: atomic conditional update so only one request can flip used 0 -> 1
    const [updateRes] = await env.DB.batch([
      env.DB
        .prepare(`UPDATE redeem_codes SET used = 1, used_by = ?, used_at = ?, transfers_used = 0 WHERE code_hash = ? AND used = 0`)
        .bind(primaryKey, nowTs, codeHash),
      env.DB
        .prepare(
          `INSERT OR IGNORE INTO player_all_vehicles (player_key, code_hash, unlocked_at)
           SELECT ?, ?, ?
           WHERE changes() = 1`
        )
        .bind(primaryKey, codeHash, nowTs),
    ]);

    const redeemed = updateRes && updateRes.meta && Number(updateRes.meta.changes) === 1;
    if (!redeemed) {
      return jsonResponse({ ok: false, error: "This code has already been used." }, 409);
    }

    const ent = await env.DB
      .prepare(`SELECT unlocked_at FROM player_all_vehicles WHERE player_key = ?`)
      .bind(primaryKey)
      .first();
    if (!ent) {
      return jsonResponse({ ok: false, error: "Unable to verify code. Please try again." }, 500);
    }

    const cookieVal = await buildCookieHeader(primaryKey, env);
    return jsonWithCookie(
      {
        ok: true,
        allVehiclesUnlocked: true,
        message: "Congratulations! All vehicles have been unlocked permanently.",
      },
      200,
      cookieVal
    );
  } catch (_) {
    return jsonResponse({ ok: false, error: "Unable to verify code. Please try again." }, 500);
  }
}
