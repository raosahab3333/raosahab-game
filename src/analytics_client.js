// Lightweight Silent Analytics & Server Unlock Sync Client for Bharat by Vishal Yadav
// Fixed IP identity is assigned server-side; zero secrets, zero PII, zero UI.
(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const ENDPOINT_BASE = "/api/analytics/session";

  let _sessionId = null;
  let _sessionToken = null;
  let _hbTimer = null;
  let _started = false;
  let _ended = false;
  let _maxSpeedKmh = 0;

  function detectPlatform() {
    if (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0 && Math.min(window.innerWidth, window.innerHeight) <= 900) {
      return "mobile";
    }
    return "pc";
  }

  function getActivitySnapshot() {
    const sim = ApexSim.app && ApexSim.app.getSim ? ApexSim.app.getSim() : null;
    if (!sim) return { maxSpeedKmh: _maxSpeedKmh, distanceKm: 0 };
    const spd = Math.abs(sim.speedKmh || 0);
    if (spd > _maxSpeedKmh) _maxSpeedKmh = Math.round(spd);
    return {
      vehicleId: sim.spec ? sim.spec.id : undefined,
      mapZone: sim.currentZoneName || undefined,
      maxSpeedKmh: _maxSpeedKmh,
      distanceKm: sim.timing ? Math.round((sim.timing.totalDistanceKm || 0) * 100) / 100 : 0,
    };
  }

  function getDeviceIdSafe() {
    try {
      return ApexSim.DeviceIdentity && ApexSim.DeviceIdentity.getId ? ApexSim.DeviceIdentity.getId() : undefined;
    } catch (_) {
      return undefined;
    }
  }

  async function startSession() {
    // Analytics tracking turned off to keep D1 usage at ~0 (redeem & paid unlocks stay active).
    return;
  }

  async function sendHeartbeat() {
    // Disabled: no continuous gameplay polling/heartbeats to Cloudflare.
    return;
  }

  function endSession() {
    // Analytics tracking turned off.
    return;
  }

  if (typeof global.addEventListener === "function") {
    global.addEventListener("pagehide", endSession);
  }

  ApexSim.Analytics = {
    startSession,
    sendHeartbeat,
    endSession,
  };
})(window);
