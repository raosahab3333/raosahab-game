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

  const UNLOCKS_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
  let _unlocksInFlight = null;

  function setServerUnlocks(list) {
    if (!Array.isArray(list)) return;
    profile.unlockedVehicles = list.slice();
    profile.unlocksFetchedAt = Date.now();
    writeSave(profile);
  }

  async function refreshServerUnlocks(force) {
    if (typeof location !== "undefined" && (location.hostname === "127.0.0.1" || location.hostname === "localhost")) {
      return profile.unlockedVehicles || [];
    }
    const lastFetch = Number(profile.unlocksFetchedAt || 0);
    if (!force && lastFetch > 0 && (Date.now() - lastFetch) < UNLOCKS_CACHE_TTL_MS) {
      return profile.unlockedVehicles || [];
    }
    if (_unlocksInFlight) return _unlocksInFlight;
    const headers = {};
    try {
      if (ApexSim.DeviceIdentity && ApexSim.DeviceIdentity.getId) {
        headers["X-Bharat-Device-Id"] = ApexSim.DeviceIdentity.getId();
      }
    } catch (_) {}
    _unlocksInFlight = fetch("/api/player/unlocks", { cache: "no-store", headers })
      .then((res) => (res && res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.unlockedVehicles)) {
          setServerUnlocks(data.unlockedVehicles);
        }
        return profile.unlockedVehicles || [];
      })
      .catch(() => profile.unlockedVehicles || [])
      .finally(() => { _unlocksInFlight = null; });
    return _unlocksInFlight;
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
