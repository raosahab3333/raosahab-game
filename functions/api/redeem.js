import {
  deriveFixedIpPlayerKey,
  jsonResponse,
  nowSec,
  readJsonBody,
  sha256Hex,
} from "../_lib/analytics.js";

const CODE_RE = /^BHARAT-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getDeviceKey(request) {
  const raw = request.headers.get("X-Bharat-Device-Id") || "";
  const id = raw.trim().toLowerCase();
  return UUID_RE.test(id) ? `dev_${id}` : null;
}

// GET /api/redeem — Check permanent All-Vehicles entitlement across BOTH stable device key and legacy IP key.
export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env || !env.DB) {
    return jsonResponse({ ok: false, allVehiclesUnlocked: false, error: "Unable to verify code. Please try again." }, 503);
  }
  try {
    const ipKey = await deriveFixedIpPlayerKey(request, env);
    const devKey = getDeviceKey(request);

    const row = devKey
      ? await env.DB
          .prepare(`SELECT player_key, code_hash, unlocked_at FROM player_all_vehicles WHERE player_key IN (?, ?) ORDER BY unlocked_at ASC LIMIT 1`)
          .bind(devKey, ipKey)
          .first()
      : await env.DB
          .prepare(`SELECT player_key, code_hash, unlocked_at FROM player_all_vehicles WHERE player_key = ?`)
          .bind(ipKey)
          .first();

    // Auto-mirror legacy IP-bound entitlement onto the stable device key so future mobile IP changes never lock the player out
    if (row && devKey && row.player_key !== devKey) {
      await env.DB
        .prepare(`INSERT OR IGNORE INTO player_all_vehicles (player_key, code_hash, unlocked_at) VALUES (?, ?, ?)`)
        .bind(devKey, row.code_hash || null, row.unlocked_at || nowSec())
        .run()
        .catch(() => {});
    }

    return jsonResponse({
      ok: true,
      allVehiclesUnlocked: !!row,
      unlockedAt: row ? row.unlocked_at : null,
    });
  } catch (_) {
    return jsonResponse({ ok: false, allVehiclesUnlocked: false, error: "Unable to verify code. Please try again." }, 500);
  }
}

// POST /api/redeem — Atomic one-time redemption bound to stable device key (and legacy IP key for compatibility).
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
    const ipKey = await deriveFixedIpPlayerKey(request, env);
    const devKey = getDeviceKey(request);
    const primaryKey = devKey || ipKey;
    const nowTs = nowSec();

    const existing = await env.DB
      .prepare(`SELECT used, used_by FROM redeem_codes WHERE code_hash = ?`)
      .bind(codeHash)
      .first();

    if (!existing) {
      return jsonResponse({ ok: false, error: "Invalid redeem code." }, 404);
    }
    if (existing.used === 1) {
      // Allow the SAME player (matching device key or original IP key) to recover their existing entitlement
      if (existing.used_by === primaryKey || existing.used_by === ipKey) {
        if (devKey) {
          await env.DB
            .prepare(`INSERT OR IGNORE INTO player_all_vehicles (player_key, code_hash, unlocked_at) VALUES (?, ?, ?)`)
            .bind(devKey, codeHash, nowTs)
            .run()
            .catch(() => {});
        }
        return jsonResponse({
          ok: true,
          allVehiclesUnlocked: true,
          alreadyRedeemedByYou: true,
          message: "Congratulations! All vehicles have been unlocked permanently.",
        });
      }
      return jsonResponse({ ok: false, error: "This code has already been used." }, 409);
    }

    // Atomic conditional update: only one concurrent request can flip used 0 -> 1
    const stmts = [
      env.DB
        .prepare(`UPDATE redeem_codes SET used = 1, used_by = ?, used_at = ? WHERE code_hash = ? AND used = 0`)
        .bind(primaryKey, nowTs, codeHash),
      env.DB
        .prepare(
          `INSERT OR IGNORE INTO player_all_vehicles (player_key, code_hash, unlocked_at)
           SELECT ?, ?, ?
           WHERE changes() = 1`
        )
        .bind(primaryKey, codeHash, nowTs),
    ];
    if (devKey && devKey !== ipKey) {
      stmts.push(
        env.DB
          .prepare(
            `INSERT OR IGNORE INTO player_all_vehicles (player_key, code_hash, unlocked_at)
             SELECT ?, ?, ?
             WHERE EXISTS (
               SELECT 1 FROM redeem_codes WHERE code_hash = ? AND used = 1 AND used_by = ?
             )`
          )
          .bind(ipKey, codeHash, nowTs, codeHash, primaryKey)
      );
    }
    const [updateRes] = await env.DB.batch(stmts);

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

    return jsonResponse({
      ok: true,
      allVehiclesUnlocked: true,
      message: "Congratulations! All vehicles have been unlocked permanently.",
    });
  } catch (_) {
    return jsonResponse({ ok: false, error: "Unable to verify code. Please try again." }, 500);
  }
}
