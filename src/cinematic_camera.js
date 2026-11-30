(function (global) {
  "use strict";
  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const M = ApexSim.Math;

  /* ── Speed hysteresis thresholds ─────────────────────────── */
  const SPEED_START_TRACKING = 8;   // km/h → switch to tracking
  const SPEED_STOP_TRACKING  = 3;   // km/h → switch to orbit
  const DWELL_SECONDS        = 0.6; // dwell before switching

  /* ── Stationary orbit parameters ─────────────────────────── */
  const ORBIT_RAD_PER_SEC = 0.28;   // ~22 s per revolution
  const ORBIT_DIST_BASE   = 9.0;
  const ORBIT_DIST_VARY   = 1.5;
  const ORBIT_HEIGHT_BASE = 2.8;
  const ORBIT_HEIGHT_VARY = 0.45;

  /* ── Tracking shot library ───────────────────────────────── */
  const SHOTS = [
    { id: "rear_classic",    yaw: 0,              dist: 8.5, h: 2.8, lookUp: 0.50, dur: [7, 11] },
    { id: "rear_low",        yaw: 0,              dist: 6.0, h: 0.9, lookUp: 0.30, dur: [5,  8] },
    { id: "left_track",      yaw: -Math.PI * 0.4, dist: 7.5, h: 2.2, lookUp: 0.40, dur: [5,  8] },
    { id: "right_track",     yaw:  Math.PI * 0.4, dist: 7.5, h: 2.2, lookUp: 0.40, dur: [5,  8] },
    { id: "front_3q_left",   yaw:  Math.PI * 0.8, dist: 8.0, h: 2.5, lookUp: 0.40, dur: [5,  7] },
    { id: "front_3q_right",  yaw: -Math.PI * 0.8, dist: 8.0, h: 2.5, lookUp: 0.40, dur: [5,  7] },
    { id: "overhead",        yaw: 0,              dist: 4.5, h: 9.0, lookUp: 0.20, dur: [4,  6] },
    { id: "rear_wide",       yaw: Math.PI * 0.08, dist:11.0, h: 2.0, lookUp: 0.50, dur: [6,  9] },
  ];

  function create() {
    let active  = false;
    let mode    = "orbit";       // "orbit" | "tracking"
    let dwell   = 0;

    // Orbit state
    let oAngle = 0, oPhase = 0;

    // Tracking state
    let shotIdx  = 0, shotTimer = 0, shotDur = 8, prevShot = -1;

    // Smooth camera (internal)
    let cx = 0, cy = 3, cz = 8;
    let lx = 0, ly = 1, lz = 0;

    /* ── Shot picker (avoid repeat) ────────────────────────── */
    function pickShot() {
      let n, tries = 0;
      do { n = Math.floor(Math.random() * SHOTS.length); tries++; }
      while (n === prevShot && tries < 6);
      prevShot = shotIdx;
      shotIdx  = n;
      const s  = SHOTS[n];
      shotDur  = s.dur[0] + Math.random() * (s.dur[1] - s.dur[0]);
      shotTimer = 0;
    }

    /* ── Enable / Disable ──────────────────────────────────── */
    function enable(camera, carPos) {
      active = true;
      mode   = "orbit";
      dwell  = 0;
      oAngle = Math.atan2(
        camera.position.x - carPos.x,
        camera.position.z - carPos.z
      );
      oPhase = 0;
      cx = camera.position.x;
      cy = camera.position.y;
      cz = camera.position.z;
      lx = carPos.x;
      ly = carPos.y + 0.6;
      lz = carPos.z;
    }

    function disable() { active = false; }
    function isActive() { return active; }

    /* ── Per-frame update ──────────────────────────────────── */
    function update(camera, carPos, fwd3, speedKmh, steer, dt, aspect) {
      if (!active) return;

      const portrait   = aspect < 1;
      const distScale  = portrait ? 0.90 : 1.0;
      const lookUpAdd  = portrait ? 0.25 : 0;
      const absSpeed   = Math.abs(speedKmh || 0);
      const reversing  = (speedKmh || 0) < -2;

      /* ── Hysteresis mode switch ──────────────────────────── */
      if (mode === "orbit" && absSpeed > SPEED_START_TRACKING) {
        dwell += dt;
        if (dwell > DWELL_SECONDS) { mode = "tracking"; dwell = 0; pickShot(); }
      } else if (mode === "tracking" && absSpeed < SPEED_STOP_TRACKING) {
        dwell += dt;
        if (dwell > DWELL_SECONDS) { mode = "orbit"; dwell = 0; }
      } else {
        dwell = 0;
      }

      /* ── Forward / right on XZ plane ─────────────────────── */
      const fLen = Math.hypot(fwd3.x, fwd3.z) || 1;
      const fnx  = fwd3.x / fLen, fnz = fwd3.z / fLen;
      const rnx  = fnz, rnz = -fnx;             // right vector

      let tx, ty, tz;      // target camera position
      let tlx, tly, tlz;   // target look-at

      if (mode === "orbit") {
        oAngle += ORBIT_RAD_PER_SEC * dt;
        oPhase += dt * 0.3;
        const dist = (ORBIT_DIST_BASE + Math.sin(oPhase * 0.7) * ORBIT_DIST_VARY) * distScale;
        const hgt  = ORBIT_HEIGHT_BASE + Math.sin(oPhase) * ORBIT_HEIGHT_VARY;

        tx  = carPos.x + Math.sin(oAngle) * dist;
        ty  = carPos.y + Math.max(0.5, hgt);
        tz  = carPos.z + Math.cos(oAngle) * dist;
        tlx = carPos.x;
        tly = carPos.y + 0.6 + lookUpAdd;
        tlz = carPos.z;
      } else {
        shotTimer += dt;
        if (shotTimer >= shotDur) pickShot();

        const s   = SHOTS[shotIdx];
        const yaw = s.yaw;
        const d   = s.dist * distScale;
        const cosY = Math.cos(yaw), sinY = Math.sin(yaw);

        // Offset: yaw=0 → directly behind vehicle
        const ox = -fnx * d * cosY + rnx * d * sinY;
        const oz = -fnz * d * cosY + rnz * d * sinY;

        // Pull camera further back at high speed (or ahead when reversing)
        const spd = M.clamp(absSpeed / 120, 0, 1) * 2.0;
        const dirSign = reversing ? -1 : 1;

        tx  = carPos.x + ox * dirSign - fnx * spd * dirSign;
        ty  = carPos.y + s.h;
        tz  = carPos.z + oz * dirSign - fnz * spd * dirSign;

        // Steering shifts look target into the turn; reversing looks behind
        const ss = (steer || 0) * 1.5;
        tlx = carPos.x + fnx * (3.0 * dirSign) + rnx * ss;
        tly = carPos.y + s.lookUp + lookUpAdd;
        tlz = carPos.z + fnz * (3.0 * dirSign) + rnz * ss;
      }

      /* ── Smooth follow ───────────────────────────────────── */
      const pa = 1 - Math.exp(-(mode === "orbit" ? 3 : 4.5) * dt);
      const la = 1 - Math.exp(-8 * dt);
      cx += (tx  - cx) * pa;   cy += (ty  - cy) * pa;   cz += (tz  - cz) * pa;
      lx += (tlx - lx) * la;  ly += (tly - ly) * la;  lz += (tlz - lz) * la;
      cy = Math.max(0.4, cy);

      camera.position.set(cx, cy, cz);
      camera.up.set(0, 1, 0);
      camera.lookAt(lx, ly, lz);
    }

    /* ── Info helpers ──────────────────────────────────────── */
    function getMode() { return mode; }
    function getShotLabel() {
      if (mode === "orbit") return "Showcase";
      return SHOTS[shotIdx].id.replace(/_/g, " ").replace(/\b\w/g, function(c) { return c.toUpperCase(); });
    }

    return { enable, disable, isActive, update, getMode, getShotLabel };
  }

  ApexSim.CinematicCamera = { create: create };
})(window);
