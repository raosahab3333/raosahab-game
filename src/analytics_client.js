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
    if (_started) return;
    if (typeof location !== "undefined" && (location.hostname === "127.0.0.1" || location.hostname === "localhost") && !global.__ENABLE_LOCAL_ANALYTICS__) {
      return;
    }
    // Reuse recent session across reloads / SW updates (30 min) to cut D1 writes ~65-70%
    try {
      const raw = global.sessionStorage && global.sessionStorage.getItem("bharat_sess_guard_v1");
      if (raw) {
        const g = JSON.parse(raw);
        if (g && g.id && g.tok && (Date.now() - Number(g.at || 0)) < 30 * 60 * 1000) {
          _started = true;
          _ended = false;
          _sessionId = g.id;
          _sessionToken = g.tok;
          return;
        }
      }
    } catch (_) {}
    _started = true;
    _ended = false;
    try {
      const snap = getActivitySnapshot();
      const deviceId = getDeviceIdSafe();
      const res = await fetch(`${ENDPOINT_BASE}/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(deviceId ? { "X-Bharat-Device-Id": deviceId } : {}),
        },
        body: JSON.stringify({
          platform: detectPlatform(),
          vehicleId: snap.vehicleId,
          mapZone: snap.mapZone,
          ...(deviceId ? { deviceId } : {}),
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.ok) {
        _sessionId = data.sessionId;
        _sessionToken = data.sessionToken;
        try {
          if (global.sessionStorage && _sessionId && _sessionToken) {
            global.sessionStorage.setItem("bharat_sess_guard_v1", JSON.stringify({ id: _sessionId, tok: _sessionToken, at: Date.now() }));
          }
        } catch (_) {}
        if (Array.isArray(data.unlockedVehicles) && ApexSim.PlayerProfile && ApexSim.PlayerProfile.setServerUnlocks) {
          ApexSim.PlayerProfile.setServerUnlocks(data.unlockedVehicles);
        }
        // Periodic session heartbeats intentionally disabled in device-first cloud-light mode
        if (_hbTimer) {
          clearInterval(_hbTimer);
          _hbTimer = null;
        }
      }
    } catch (_) {}
  }

  async function sendHeartbeat() {
    // Disabled: no continuous gameplay polling/heartbeats to Cloudflare.
    return;
  }

  function endSession() {
    if (!_sessionId || !_sessionToken || _ended) return;
    _ended = true;
    if (_hbTimer) {
      clearInterval(_hbTimer);
      _hbTimer = null;
    }
    const snap = getActivitySnapshot();
    const payload = JSON.stringify({
      sessionId: _sessionId,
      sessionToken: _sessionToken,
      vehicleId: snap.vehicleId,
      mapZone: snap.mapZone,
      maxSpeedKmh: snap.maxSpeedKmh,
      distanceKm: snap.distanceKm,
    });
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      navigator.sendBeacon(`${ENDPOINT_BASE}/end`, payload);
    } else {
      fetch(`${ENDPOINT_BASE}/end`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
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
