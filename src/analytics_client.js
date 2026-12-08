// Lightweight Phase 1 Private Analytics Client for Bharat by Vishal Yadav
// Zero secrets, zero PII, visibility-aware 45s heartbeat, sendBeacon on exit.
(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const GUEST_KEY_STORAGE = "bharatdrive_guest_token_v1";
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

  function readGuestToken() {
    try {
      return global.localStorage.getItem(GUEST_KEY_STORAGE) || undefined;
    } catch (_) {
      return undefined;
    }
  }

  function saveGuestToken(tok) {
    if (!tok) return;
    try {
      global.localStorage.setItem(GUEST_KEY_STORAGE, tok);
    } catch (_) {}
  }

  async function startSession(googleIdToken) {
    if (_started && !googleIdToken) return;
    if (typeof location !== "undefined" && (location.hostname === "127.0.0.1" || location.hostname === "localhost") && !global.__ENABLE_LOCAL_ANALYTICS__) {
      return;
    }
    _started = true;
    _ended = false;
    try {
      const snap = getActivitySnapshot();
      const payload = {
        platform: detectPlatform(),
        vehicleId: snap.vehicleId,
        mapZone: snap.mapZone,
        guestToken: readGuestToken(),
      };
      if (typeof googleIdToken === "string" && googleIdToken.length > 0) {
        payload.googleIdToken = googleIdToken;
      }
      const res = await fetch(`${ENDPOINT_BASE}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.ok) {
        _sessionId = data.sessionId;
        _sessionToken = data.sessionToken;
        if (data.guestToken) saveGuestToken(data.guestToken);
        const intervalMs = Math.max(20, Number(data.heartbeatIntervalSec) || 45) * 1000;
        if (_hbTimer) clearInterval(_hbTimer);
        _hbTimer = setInterval(sendHeartbeat, intervalMs);
      }
    } catch (_) {}
  }

  async function sendHeartbeat() {
    if (!_sessionId || !_sessionToken || _ended) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    try {
      const snap = getActivitySnapshot();
      await fetch(`${ENDPOINT_BASE}/heartbeat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: _sessionId,
          sessionToken: _sessionToken,
          vehicleId: snap.vehicleId,
          mapZone: snap.mapZone,
          maxSpeedKmh: snap.maxSpeedKmh,
          distanceKm: snap.distanceKm,
        }),
      });
    } catch (_) {}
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
