(function (global) {
  "use strict";
  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const M = ApexSim.Math;

  /* ── Speed hysteresis thresholds ─────────────────────────── */
  const SPEED_START_TRACKING = 8;   // km/h → switch to tracking
  const SPEED_STOP_TRACKING  = 3;   // km/h → switch to orbit
  const DWELL_SECONDS        = 0.6; // dwell before switching

  /* ── Stationary orbit parameters ─────────────────────────── */
  const ORBIT_RAD_PER_SEC = 0.30;   // ~21 s per revolution
  const ORBIT_DIST_BASE   = 8.6;
  const ORBIT_DIST_VARY   = 1.4;
  const ORBIT_HEIGHT_BASE = 2.6;
  const ORBIT_HEIGHT_VARY = 0.5;

  /* ── GTA-style cinematic shot library ────────────────────── */
  const SHOTS = [
    { id: "drive_by_left",   type: "static", side: -1, ahead: 30, off: 6.5, h: 1.4, lookUp: 0.65, dur: [3.2, 4.8], minSpd: 18 },
    { id: "drive_by_right",  type: "static", side:  1, ahead: 32, off: 6.5, h: 1.5, lookUp: 0.65, dur: [3.2, 4.8], minSpd: 18 },
    { id: "low_pursuit",     type: "follow", yaw:  0.08, dist: 5.6, h: 0.85, lookUp: 0.45, bank: 0.04, dur: [4.5, 7.0] },
    { id: "low_wheel_left",  type: "follow", yaw: -Math.PI * 0.24, dist: 3.6, h: 0.65, lookUp: 0.35, bank: 0.05, dur: [3.5, 5.5] },
    { id: "low_wheel_right", type: "follow", yaw:  Math.PI * 0.24, dist: 3.6, h: 0.65, lookUp: 0.35, bank: 0.05, dur: [3.5, 5.5] },
    { id: "rolling_left",    type: "follow", yaw: -Math.PI * 0.46, dist: 6.8, h: 1.35, lookUp: 0.55, bank: 0.03, dur: [4.0, 6.5] },
    { id: "rolling_right",   type: "follow", yaw:  Math.PI * 0.46, dist: 6.8, h: 1.35, lookUp: 0.55, bank: 0.03, dur: [4.0, 6.5] },
    { id: "front_3q_left",   type: "follow", yaw:  Math.PI * 0.78, dist: 7.8, h: 2.10, lookUp: 0.50, bank: 0.03, dur: [4.0, 6.0] },
    { id: "front_3q_right",  type: "follow", yaw: -Math.PI * 0.78, dist: 7.8, h: 2.10, lookUp: 0.50, bank: 0.03, dur: [4.0, 6.0] },
    { id: "heli_sweep",      type: "sweep",  yaw:  0.4, dist: 12.5, h: 9.5,  lookUp: 0.30, bank: 0.02, dur: [5.0, 7.5] },
    { id: "chase_wide",      type: "follow", yaw: -0.14, dist: 9.5, h: 2.70, lookUp: 0.60, bank: 0.04, dur: [5.0, 8.0] },
  ];

  function create() {
    let active  = false;
    let mode    = "orbit";       // "orbit" | "tracking"
    let dwell   = 0;

    // Orbit state
    let oAngle = 0, oPhase = 0;

    // Tracking state
    let shotIdx   = 2;
    let shotTimer = 0;
    let shotDur   = 6;
    let prevShot  = -1;
    let sweepPhase = 0;
    let cutSnap   = false;       // snap position on GTA-style shot cut

    // Static drive-by world anchor
    let anchorX = 0, anchorY = 1.5, anchorZ = 0;
    let hasAnchor = false;

    // Smooth camera (internal)
    let cx = 0, cy = 3, cz = 8;
    let lx = 0, ly = 1, lz = 0;
    let bankSmooth = 0;

    /* ── Shot picker (avoid repeat, respect speed) ─────────── */
    function pickShot(absSpeed, reversing, snapCut) {
      let candidates = [];
      for (let i = 0; i < SHOTS.length; i++) {
        const s = SHOTS[i];
        if (i === prevShot) continue;
        if (s.type === "static" && (reversing || absSpeed < (s.minSpd || 18))) continue;
        candidates.push(i);
      }
      if (!candidates.length) candidates = [2, 5, 10];
      prevShot  = shotIdx;
      shotIdx   = candidates[Math.floor(Math.random() * candidates.length)];
      const s   = SHOTS[shotIdx];
      shotDur   = s.dur[0] + Math.random() * (s.dur[1] - s.dur[0]);
      shotTimer = 0;
      sweepPhase = Math.random() * Math.PI * 2;
      hasAnchor = false;
      if (snapCut) cutSnap = true;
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
      bankSmooth = 0;
      cutSnap = false;
      hasAnchor = false;
    }

    function disable() { active = false; }
    function isActive() { return active; }

    /* ── Per-frame update ──────────────────────────────────── */
    function update(camera, carPos, fwd3, speedKmh, steer, dt, aspect) {
      if (!active) return;

      const portrait  = aspect < 1;
      const distScale = portrait ? 1.05 : 1.0;
      const lookUpAdd = portrait ? 0.25 : 0;
      const absSpeed  = Math.abs(speedKmh || 0);
      const reversing = (speedKmh || 0) < -2;

      /* ── Hysteresis mode switch ──────────────────────────── */
      if (mode === "orbit" && absSpeed > SPEED_START_TRACKING) {
        dwell += dt;
        if (dwell > DWELL_SECONDS) {
          mode = "tracking";
          dwell = 0;
          pickShot(absSpeed, reversing, false);
        }
      } else if (mode === "tracking" && absSpeed < SPEED_STOP_TRACKING) {
        dwell += dt;
        if (dwell > DWELL_SECONDS) {
          mode = "orbit";
          dwell = 0;
          oAngle = Math.atan2(cx - carPos.x, cz - carPos.z);
        }
      } else {
        dwell = 0;
      }

      /* ── Forward / right on XZ plane ─────────────────────── */
      const fLen = Math.hypot(fwd3.x, fwd3.z) || 1;
      const fnx  = fwd3.x / fLen, fnz = fwd3.z / fLen;
      const rnx  = fnz, rnz = -fnx;             // right vector

      let tx, ty, tz;      // target camera position
      let tlx, tly, tlz;   // target look-at
      let targetBank = 0;

      if (mode === "orbit") {
        oAngle += ORBIT_RAD_PER_SEC * dt;
        oPhase += dt * 0.3;
        const dist = (ORBIT_DIST_BASE + Math.sin(oPhase * 0.7) * ORBIT_DIST_VARY) * distScale;
        const hgt  = ORBIT_HEIGHT_BASE + Math.sin(oPhase) * ORBIT_HEIGHT_VARY;

        tx  = carPos.x + Math.sin(oAngle) * dist;
        ty  = carPos.y + Math.max(0.5, hgt);
        tz  = carPos.z + Math.cos(oAngle) * dist;
        tlx = carPos.x;
        tly = carPos.y + 0.65 + lookUpAdd;
        tlz = carPos.z;
      } else {
        shotTimer += dt;
        if (shotTimer >= shotDur) {
          pickShot(absSpeed, reversing, true);
        }

        const s = SHOTS[shotIdx];
        if (s.type === "static") {
          if (!hasAnchor) {
            // Plant roadside camera ahead of the moving vehicle
            const speedLead = M.clamp(absSpeed * 0.45, 20, 42);
            const sideDist  = s.off * (portrait ? 1.15 : 1.0) * s.side;
            anchorX = carPos.x + fnx * speedLead + rnx * sideDist;
            anchorY = carPos.y + s.h;
            anchorZ = carPos.z + fnz * speedLead + rnz * sideDist;
            hasAnchor = true;
          }
          // If car has passed far behind the camera, cut to next shot early
          const toCarX = carPos.x - anchorX;
          const toCarZ = carPos.z - anchorZ;
          const aheadDot = toCarX * fnx + toCarZ * fnz;
          if (aheadDot > 24) {
            pickShot(absSpeed, reversing, true);
          }
          tx  = anchorX;
          ty  = anchorY;
          tz  = anchorZ;
          tlx = carPos.x;
          tly = carPos.y + s.lookUp + lookUpAdd;
          tlz = carPos.z;
          targetBank = (steer || 0) * 0.02;
        } else {
          sweepPhase += dt * 0.35;
          const yaw  = s.type === "sweep" ? s.yaw + Math.sin(sweepPhase) * 0.65 : s.yaw;
          const d    = s.dist * distScale;
          const cosY = Math.cos(yaw), sinY = Math.sin(yaw);

          const ox = -fnx * d * cosY + rnx * d * sinY;
          const oz = -fnz * d * cosY + rnz * d * sinY;

          const spd     = M.clamp(absSpeed / 130, 0, 1) * 1.8;
          const dirSign = reversing ? -1 : 1;

          tx  = carPos.x + ox * dirSign - fnx * spd * dirSign;
          ty  = carPos.y + s.h;
          tz  = carPos.z + oz * dirSign - fnz * spd * dirSign;

          const ss = (steer || 0) * 1.6;
          tlx = carPos.x + fnx * (2.6 * dirSign) + rnx * ss;
          tly = carPos.y + s.lookUp + lookUpAdd;
          tlz = carPos.z + fnz * (2.6 * dirSign) + rnz * ss;
          targetBank = -(steer || 0) * (s.bank || 0.03);
        }
      }

      /* ── Snap on GTA-style cut, smooth follow otherwise ──── */
      if (cutSnap) {
        cx = tx; cy = ty; cz = tz;
        lx = tlx; ly = tly; lz = tlz;
        bankSmooth = targetBank;
        cutSnap = false;
      } else {
        const pa = 1 - Math.exp(-(mode === "orbit" ? 3.2 : 6.5) * dt);
        const la = 1 - Math.exp(-10 * dt);
        cx += (tx  - cx) * pa;   cy += (ty  - cy) * pa;   cz += (tz  - cz) * pa;
        lx += (tlx - lx) * la;  ly += (tly - ly) * la;  lz += (tlz - lz) * la;
        bankSmooth += (targetBank - bankSmooth) * Math.min(1, dt * 5);
      }
      cy = Math.max(0.42, cy);

      camera.position.set(cx, cy, cz);
      // Subtle Dutch roll into turns
      camera.up.set(rnx * bankSmooth, 1, rnz * bankSmooth).normalize();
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
