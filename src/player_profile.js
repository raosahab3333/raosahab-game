// Per-Player Device Profile & Local Save Manager for Bharat by Vishal Yadav
// Assigns each player a unique persistent ID (BH-XXXXXX) and saves progress on their device.
(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const SAVE_KEY = "bharatdrive_player_save_v1";

  function generatePlayerId() {
    const bytes = new Uint8Array(3);
    if (global.crypto && global.crypto.getRandomValues) {
      global.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < 3; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    let hex = "";
    for (let i = 0; i < bytes.length; i++) {
      hex += bytes[i].toString(16).padStart(2, "0").toUpperCase();
    }
    return "BH-" + hex;
  }

  function loadSave() {
    try {
      const raw = global.localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.playerId === "string" && /^BH-[0-9A-F]{6}$/.test(parsed.playerId)) {
          return parsed;
        }
      }
    } catch (_) {}
    const fresh = {
      playerId: generatePlayerId(),
      createdAt: Date.now(),
      selectedVehicle: null,
      odometerKm: 0,
      topSpeedKmh: 0,
      walletInr: 1500,
      totalPlaytimeSec: 0,
      sessionsCount: 0,
      lastSavedAt: Date.now(),
    };
    writeSave(fresh);
    return fresh;
  }

  function writeSave(data) {
    try {
      global.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  const profile = loadSave();
  let _lastSaveTickMs = Date.now();
  let _restored = false;

  function syncFromSim(force) {
    const app = ApexSim.app;
    if (!app || !app.getSim) return;
    const sim = app.getSim();
    if (!sim) return;

    const nowMs = Date.now();
    const elapsedSec = Math.max(0, Math.min(30, (nowMs - _lastSaveTickMs) / 1000));
    _lastSaveTickMs = nowMs;

    if (!_restored) {
      _restored = true;
      if (profile.odometerKm > 0 && sim.drivetrain && sim.drivetrain.odometerKm < profile.odometerKm) {
        sim.drivetrain.odometerKm = profile.odometerKm;
      }
      if (typeof profile.walletInr === "number" && sim.toll && Number.isFinite(profile.walletInr)) {
        sim.toll.walletInr = profile.walletInr;
      }
      profile.sessionsCount = (profile.sessionsCount || 0) + 1;
    }

    if (sim.spec && sim.spec.id) profile.selectedVehicle = sim.spec.id;
    if (sim.drivetrain && Number.isFinite(sim.drivetrain.odometerKm)) {
      profile.odometerKm = Math.max(profile.odometerKm || 0, Math.round(sim.drivetrain.odometerKm * 100) / 100);
    }
    const spd = Math.abs(sim.speedKmh || 0);
    if (spd > (profile.topSpeedKmh || 0)) profile.topSpeedKmh = Math.round(spd);
    if (sim.toll && Number.isFinite(sim.toll.walletInr)) {
      profile.walletInr = Math.round(sim.toll.walletInr);
    }
    if (!sim.paused) {
      profile.totalPlaytimeSec = Math.round((profile.totalPlaytimeSec || 0) + elapsedSec);
    }
    profile.lastSavedAt = nowMs;
    if (force || elapsedSec >= 4.5) {
      writeSave(profile);
    }
  }

  function boot() {
    if (!ApexSim.app || !ApexSim.app.getSim) {
      setTimeout(boot, 350);
      return;
    }
    syncFromSim(true);
    // Start lightweight server session tracking (safe no-op if offline/unbound)
    if (ApexSim.Analytics && ApexSim.Analytics.startSession) {
      ApexSim.Analytics.startSession();
    }
    setInterval(() => syncFromSim(false), 5000);
  }

  if (typeof global.addEventListener === "function") {
    global.addEventListener("pagehide", () => syncFromSim(true));
    global.addEventListener("DOMContentLoaded", () => setTimeout(boot, 400));
  }

  ApexSim.PlayerProfile = {
    getProfile: () => ({ ...profile }),
    getPlayerId: () => profile.playerId,
    saveNow: () => syncFromSim(true),
  };
})(window);
