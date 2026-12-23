import {
  deriveFixedIpPlayerKey,
  jsonResponse,
  nowSec,
  readJsonBody,
  sha256Hex,
} from "../_lib/analytics.js";

const CODE_RE = /^BHARAT-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

// Derive persistent server player key (prefers fixed IP key for compatibility across clears)
async function getPlayerKey(request, env) {
  return deriveFixedIpPlayerKey(request, env);
}

// GET /api/redeem — Check whether the player has the permanent All-Vehicles entitlement.
export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env || !env.DB) {
    return jsonResponse({ ok: false, allVehiclesUnlocked: false, error: "Unable to verify code. Please try again." }, 503);
  }
  try {
    const playerKey = await getPlayerKey(request, env);
    const row = await env.DB
      .prepare(`SELECT unlocked_at FROM player_all_vehicles WHERE player_key = ?`)
      .bind(playerKey)
      .first();
    return jsonResponse({
      ok: true,
      allVehiclesUnlocked: !!row,
      unlockedAt: row ? row.unlocked_at : null,
    });
  } catch (_) {
    return jsonResponse({ ok: false, allVehiclesUnlocked: false, error: "Unable to verify code. Please try again." }, 500);
  }
}

// POST /api/redeem — Atomic one-time redemption of a hashed code to permanently unlock all vehicles.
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
    const playerKey = await getPlayerKey(request, env);
    const nowTs = nowSec();

    // Check existence and current status first for clear error messages
    const existing = await env.DB
      .prepare(`SELECT used, used_by FROM redeem_codes WHERE code_hash = ?`)
      .bind(codeHash)
      .first();

    if (!existing) {
      return jsonResponse({ ok: false, error: "Invalid redeem code." }, 404);
    }
    if (existing.used === 1) {
      if (existing.used_by === playerKey) {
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
    const [updateRes] = await env.DB.batch([
      env.DB
        .prepare(`UPDATE redeem_codes SET used = 1, used_by = ?, used_at = ? WHERE code_hash = ? AND used = 0`)
        .bind(playerKey, nowTs, codeHash),
      env.DB
        .prepare(
          `INSERT OR IGNORE INTO player_all_vehicles (player_key, code_hash, unlocked_at)
           SELECT ?, ?, ?
           WHERE changes() = 1`
        )
        .bind(playerKey, codeHash, nowTs),
    ]);

    const redeemed = updateRes && updateRes.meta && Number(updateRes.meta.changes) === 1;
    if (!redeemed) {
      return jsonResponse({ ok: false, error: "This code has already been used." }, 409);
    }

    // Ensure entitlement row exists before returning success
    const ent = await env.DB
      .prepare(`SELECT unlocked_at FROM player_all_vehicles WHERE player_key = ?`)
      .bind(playerKey)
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
