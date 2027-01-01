import {
  jsonResponse,
  nowSec,
  readJsonBody,
  sha256Hex,
  timingSafeEqual,
} from "../_lib/analytics.js";

const CODE_RE = /^(BHARAT|COIN)-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
// Universal promo codes hashed via SHA-256 — unlimited total users, strictly 1x per device (D1 PRIMARY KEY)
const MULTI_USE_PER_DEVICE_PROMOS = {
  "84e244aff1e55e50daf31f5c65fc2c38ac908fa91028be4f92e2b5b4936d3449": 3000,
};
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ENT_COOKIE_NAME = "bharat_ent";
const ENT_COOKIE_MAX_AGE = 315360000; // 10 years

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

function buildClearCookieHeader() {
  return `${ENT_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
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
  if (!/^dev_[0-9a-f\-]{36}$/i.test(playerKey)) return null;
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

// GET /api/redeem — Strictly verify entitlement for the requesting device identity only.
export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env || !env.DB) {
    return jsonResponse({ ok: false, error: "Unable to verify code. Please try again." }, 503);
  }
  try {
    const devKey = getDeviceKey(request);
    const cookieKey = await getCookiePlayerKey(request, env);

    // Authoritative device key: never allow a cookie from another device to override devKey
    if (!devKey) {
      return jsonWithCookie(
        { ok: true, allVehiclesUnlocked: false, unlockedAt: null },
        200,
        cookieKey ? buildClearCookieHeader() : null
      );
    }

    const row = await env.DB
      .prepare(`SELECT player_key, unlocked_at FROM player_all_vehicles WHERE player_key = ?`)
      .bind(devKey)
      .first();

    if (!row) {
      return jsonWithCookie(
        { ok: true, allVehiclesUnlocked: false, unlockedAt: null },
        200,
        cookieKey ? buildClearCookieHeader() : null
      );
    }

    const cookieVal = await buildCookieHeader(devKey, env);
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
    return jsonResponse({ ok: false, error: "Unable to verify code. Please try again." }, 503);
  }
}

// POST /api/redeem — Strict atomic one-device-only redemption. No transfers, no IP sharing.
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
  const devKey = getDeviceKey(request);
  if (!devKey) {
    return jsonResponse({ ok: false, error: "Unable to identify this device. Please refresh and try again." }, 400);
  }

  try {
    const codeHash = await sha256Hex(rawCode);
    const nowTs = nowSec();

    // Universal per-device promo codes (strictly 1x per device enforced atomically in D1)
    const promoCoins = MULTI_USE_PER_DEVICE_PROMOS[codeHash];
    if (promoCoins) {
      await env.DB.prepare(
        `CREATE TABLE IF NOT EXISTS promo_redemptions (
          code_hash TEXT NOT NULL,
          player_key TEXT NOT NULL,
          used_at INTEGER NOT NULL,
          PRIMARY KEY (code_hash, player_key)
        )`
      ).run();
      const insRes = await env.DB
        .prepare(`INSERT OR IGNORE INTO promo_redemptions (code_hash, player_key, used_at) VALUES (?, ?, ?)`)
        .bind(codeHash, devKey, nowTs)
        .run();
      const claimed = insRes && insRes.meta && Number(insRes.meta.changes) === 1;
      if (!claimed) {
        return jsonResponse({ ok: false, error: "You have already used this code." }, 409);
      }
      return jsonResponse({
        ok: true,
        rewardType: "coins",
        coinsAwarded: promoCoins,
        allVehiclesUnlocked: false,
        message: `+${promoCoins.toLocaleString("en-IN")} Coins added to your wallet!`,
      });
    }

    const existing = await env.DB
      .prepare(`SELECT used, used_by, used_at, reward_type, coin_amount FROM redeem_codes WHERE code_hash = ?`)
      .bind(codeHash)
      .first();

    if (!existing) {
      return jsonResponse({ ok: false, error: "Invalid redeem code." }, 404);
    }

    const rewardType =
      existing.reward_type === "combo_49" || rawCode.startsWith("TRIO-")
        ? "combo_49"
        : existing.reward_type === "coins" || rawCode.startsWith("COIN-")
          ? "coins"
          : "all_vehicles";
    const coinAmount = Number(existing.coin_amount || 0) || (rewardType === "coins" ? 10000 : 0);

    // 3-Ride Combo Pack codes (₹49): unlocks ONLY Fortuner (normal), Scorpio S11, and Splendor
    if (rewardType === "combo_49") {
      const COMBO_49_VEHICLES = ["fortuner_2021_4x4", "mahindra_scorpio_s11", "hero_splendor"];
      if (existing.used === 1) {
        if (existing.used_by === devKey) {
          return jsonResponse({
            ok: true,
            rewardType: "combo_49",
            vehicles: COMBO_49_VEHICLES,
            allVehiclesUnlocked: false,
            alreadyRedeemedByYou: true,
            message: "Fortuner, Scorpio S11 & Splendor unlocked permanently!",
          });
        }
        return jsonResponse({ ok: false, error: "This code has already been used." }, 409);
      }
      const cRes = await env.DB
        .prepare(`UPDATE redeem_codes SET used = 1, used_by = ?, used_at = ? WHERE code_hash = ? AND used = 0`)
        .bind(devKey, nowTs, codeHash)
        .run();
      const redeemed = cRes && cRes.meta && Number(cRes.meta.changes) === 1;
      if (!redeemed) {
        return jsonResponse({ ok: false, error: "This code has already been used." }, 409);
      }
      return jsonResponse({
        ok: true,
        rewardType: "combo_49",
        vehicles: COMBO_49_VEHICLES,
        allVehiclesUnlocked: false,
        message: "Fortuner, Scorpio S11 & Splendor unlocked permanently!",
      });
    }

    // Coin pack codes: strictly one-time use across the entire game (never double-credited)
    if (rewardType === "coins") {
      if (existing.used === 1) {
        return jsonResponse({ ok: false, error: "This code has already been used." }, 409);
      }
      const coinRes = await env.DB
        .prepare(`UPDATE redeem_codes SET used = 1, used_by = ?, used_at = ? WHERE code_hash = ? AND used = 0`)
        .bind(devKey, nowTs, codeHash)
        .run();
      const redeemed = coinRes && coinRes.meta && Number(coinRes.meta.changes) === 1;
      if (!redeemed) {
        return jsonResponse({ ok: false, error: "This code has already been used." }, 409);
      }
      return jsonResponse({
        ok: true,
        rewardType: "coins",
        coinsAwarded: coinAmount,
        allVehiclesUnlocked: false,
        message: `+${coinAmount.toLocaleString("en-IN")} Coins added to your wallet!`,
      });
    }

    if (existing.used === 1) {
      // Strictly allow ONLY the exact same device identity that originally redeemed this code
      if (existing.used_by === devKey) {
        await env.DB
          .prepare(`INSERT OR IGNORE INTO player_all_vehicles (player_key, code_hash, unlocked_at) VALUES (?, ?, ?)`)
          .bind(devKey, codeHash, existing.used_at || nowTs)
          .run();
        const cookieVal = await buildCookieHeader(devKey, env);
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
      return jsonResponse({ ok: false, error: "This code has already been used." }, 409);
    }

    // Atomic conditional update: only one concurrent request can flip used 0 -> 1
    const [updateRes] = await env.DB.batch([
      env.DB
        .prepare(`UPDATE redeem_codes SET used = 1, used_by = ?, used_at = ? WHERE code_hash = ? AND used = 0`)
        .bind(devKey, nowTs, codeHash),
      env.DB
        .prepare(
          `INSERT OR IGNORE INTO player_all_vehicles (player_key, code_hash, unlocked_at)
           SELECT ?, ?, ?
           WHERE changes() = 1`
        )
        .bind(devKey, codeHash, nowTs),
    ]);

    const redeemed = updateRes && updateRes.meta && Number(updateRes.meta.changes) === 1;
    if (!redeemed) {
      return jsonResponse({ ok: false, error: "This code has already been used." }, 409);
    }

    const ent = await env.DB
      .prepare(`SELECT unlocked_at FROM player_all_vehicles WHERE player_key = ?`)
      .bind(devKey)
      .first();
    if (!ent) {
      return jsonResponse({ ok: false, error: "Unable to verify code. Please try again." }, 500);
    }

    const cookieVal = await buildCookieHeader(devKey, env);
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
    return jsonResponse({ ok: false, error: "Unable to verify code. Please try again." }, 503);
  }
}
