// Silent Local Save & Server Vehicle Unlock Cache for Bharat by Vishal Yadav
// Zero on-screen ID/login UI; server tracks fixed IP identity & car unlocks authoritatively.
(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const SAVE_KEY = "bharatdrive_player_save_v1";

  function loadSave() {
    try {
      const raw = global.localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch (_) {}
    return {
      selectedVehicle: null,
      odometerKm: 0,
      topSpeedKmh: 0,
      walletInr: 1500,
      totalPlaytimeSec: 0,
      unlockedVehicles: [],
      lastSavedAt: Date.now(),
    };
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

  function setServerUnlocks(list) {
    if (!Array.isArray(list)) return;
    profile.unlockedVehicles = list.slice();
    writeSave(profile);
  }

  async function refreshServerUnlocks() {
    if (typeof location !== "undefined" && (location.hostname === "127.0.0.1" || location.hostname === "localhost")) {
      return profile.unlockedVehicles || [];
    }
    try {
      const res = await fetch("/api/player/unlocks", { cache: "no-store" });
      if (!res.ok) return profile.unlockedVehicles || [];
      const data = await res.json();
      if (data && Array.isArray(data.unlockedVehicles)) {
        setServerUnlocks(data.unlockedVehicles);
      }
    } catch (_) {}
    return profile.unlockedVehicles || [];
  }

  function boot() {
    if (!ApexSim.app || !ApexSim.app.getSim) {
      setTimeout(boot, 350);
      return;
    }
    syncFromSim(true);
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
    setServerUnlocks,
    refreshServerUnlocks,
    getUnlockedVehicles: () => (profile.unlockedVehicles || []).slice(),
    isVehicleUnlocked: (id) => (profile.unlockedVehicles || []).includes(id),
    saveNow: () => syncFromSim(true),
  };
})(window);
