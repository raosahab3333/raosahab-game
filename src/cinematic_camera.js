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

  /* ── GTA-style cinematic moving shots (user-selectable) ──── */
  const SHOTS = [
    { id: "chase_wide",         type: "follow", yaw: -0.14,           dist: 9.5,  h: 2.70, lookUp: 0.60, bank: 0.04 },
    { id: "front_zoom_closeup", type: "follow", yaw:  Math.PI * 0.90, dist: 5.2,  h: 1.05, lookUp: 0.48, bank: 0.04 },
    { id: "rolling_left",       type: "follow", yaw: -Math.PI * 0.46, dist: 6.8,  h: 1.35, lookUp: 0.55, bank: 0.03 },
    { id: "rolling_right",      type: "follow", yaw:  Math.PI * 0.46, dist: 6.8,  h: 1.35, lookUp: 0.55, bank: 0.03 },
    { id: "front_3q_left",      type: "follow", yaw:  Math.PI * 0.78, dist: 7.8,  h: 2.10, lookUp: 0.50, bank: 0.03 },
    { id: "front_3q_right",     type: "follow", yaw: -Math.PI * 0.78, dist: 7.8,  h: 2.10, lookUp: 0.50, bank: 0.03 },
    { id: "heli_sweep",         type: "sweep",  yaw:  0.4,            dist: 12.5, h: 9.5,  lookUp: 0.30, bank: 0.02 },
    { id: "flyby_camera",       type: "flyby" },
  ];

  function formatShotName(id) {
    return id.replace(/_/g, " ").replace(/\b\w/g, function(c) { return c.toUpperCase(); });
  }

  function create() {
    let active  = false;
    let mode    = "orbit";       // "orbit" (stationary) | "tracking" (moving)
    let dwell   = 0;

    // Orbit state
    let oAngle = 0, oPhase = 0;

    // Tracking state (locked to user's chosen shotIdx; never auto-changes)
    let shotIdx    = 0;
    let sweepPhase = 0;
    let cutSnap    = false;

    // Static drive-by world anchor
    let anchorX = 0, anchorY = 1.5, anchorZ = 0;
    let hasAnchor = false;

    // BeamNG-style Automatic Roadside Flyby Director (Left 4-lane carriageway, zero-delay cut)
    const FLYBY_PRESETS = [
      { id: "left_low",      h: 1.55, latOff: 1.6, lookBack: -34 },
      { id: "left_mid",      h: 2.25, latOff: 2.1, lookBack: -38 },
      { id: "left_elevated", h: 3.40, latOff: 2.7, lookBack: -42 },
      { id: "left_curb",     h: 1.15, latOff: 1.4, lookBack: -30 },
    ];
    let flybyShot = null;
    let flybyStationIdx = 0;

    function plantFlybyStation(carPos, fwd3, speedKmh, aspect) {
      const fLen = Math.hypot(fwd3.x, fwd3.z) || 1;
      const dirSign = (speedKmh || 0) < -2 ? -1 : 1;
      const travelX = (fwd3.x / fLen) * dirSign;
      const travelZ = (fwd3.z / fLen) * dirSign;
      const preset = FLYBY_PRESETS[flybyStationIdx % FLYBY_PRESETS.length];
      flybyStationIdx++;

      const Track = ApexSim.Track;
      const carIso = M.threeVecToIso(carPos);
      let exp = Track && Track.sampleExpressway ? Track.sampleExpressway(carIso.x, carIso.y) : null;
      if (!exp && Track && Track.getPointAtS && carIso.x < 30 && Math.abs(carIso.y) < 90) {
        exp = { sDist: 20, signedLat: 8.65 };
      }
      const portrait = aspect < 1;
      const leadScale = portrait ? 0.85 : 1.0;

      function isColliderBlocked(cxIso, cyIso) {
        const cols = Track && Track.COLLIDERS;
        if (!cols || !cols.length) return false;
        for (let i = 0; i < cols.length; i++) {
          const c = cols[i];
          if (c && c.minX !== undefined && cxIso >= c.minX - 1.2 && cxIso <= c.maxX + 1.2 && cyIso >= c.minY - 1.2 && cyIso <= c.maxY + 1.2) {
            return true;
          }
        }
        return false;
      }

      if (exp && Track.getPointAtS && Track.getExpresswayProfileAtS && Number.isFinite(exp.sDist)) {
        const p0 = Track.getPointAtS(exp.sDist);
        const t0Three = M.isoVecToThree({ x: p0.tx, y: p0.ty, z: 0 });
        const dsDir = (travelX * t0Three.x + travelZ * t0Three.z) >= 0 ? 1 : -1;
        const leadDist = M.clamp(Math.abs(speedKmh || 0) * 0.65, 44, 88) * leadScale;
        const sCam = M.clamp(exp.sDist + dsDir * leadDist, 28, (Track.EXPRESSWAY_LENGTH_M || 55000) - 28);
        const pCam = Track.getPointAtS(sCam);
        const prof = Track.getExpresswayProfileAtS(sCam);

        const tRaw = M.isoVecToThree({ x: pCam.tx * dsDir, y: pCam.ty * dsDir, z: 0 });
        const tNorm = Math.hypot(tRaw.x, tRaw.z) || 1;
        const dirX = tRaw.x / tNorm, dirZ = tRaw.z / tNorm;

        // ALWAYS place camera on the LEFT side of the 8-lane highway (+nx/+ny, leftRoad + latOff),
        // beside the 4-lane left carriageway (+8.65m), never on the opposite 4-lane carriageway.
        const laneLat = 8.65;
        let camLat = (prof.leftRoad || 15.55) + preset.latOff;
        let camIsoX = pCam.x + pCam.nx * camLat;
        let camIsoY = pCam.y + pCam.ny * camLat;
        if (isColliderBlocked(camIsoX, camIsoY)) {
          camLat = (prof.leftRoad || 15.55) + 1.3;
          camIsoX = pCam.x + pCam.nx * camLat;
          camIsoY = pCam.y + pCam.ny * camLat;
        }
        const gCam = Track.getGroundSample ? Track.getGroundSample(camIsoX, camIsoY, pCam.z) : { z: pCam.z };
        const camThree = M.isoVecToThree({ x: camIsoX, y: camIsoY, z: gCam.z });

        const roadIsoX = pCam.x + pCam.nx * laneLat;
        const roadIsoY = pCam.y + pCam.ny * laneLat;
        const roadThree = M.isoVecToThree({ x: roadIsoX, y: roadIsoY, z: pCam.z });

        flybyShot = {
          camX: camThree.x,
          camY: camThree.y + preset.h,
          camZ: camThree.z,
          roadX: roadThree.x,
          roadY: roadThree.y,
          roadZ: roadThree.z,
          dirX,
          dirZ,
          lookBack: preset.lookBack,
          passed: false,
          stationNum: flybyStationIdx,
        };
        return;
      }

      // Off-expressway road discovery (always left side of travel direction)
      const leadDist = M.clamp(Math.abs(speedKmh || 0) * 0.55, 28, 60) * leadScale;
      const roadX = carPos.x + travelX * leadDist;
      const roadZ = carPos.z + travelZ * leadDist;
      const roadIso = M.threeVecToIso({ x: roadX, y: carPos.y, z: roadZ });
      const gRoad = Track && Track.getGroundSample ? Track.getGroundSample(roadIso.x, roadIso.y, roadIso.z) : { z: carPos.y };
      const leftX = -travelZ, leftZ = travelX;
      const candOffsets = [9.5, 11.5, 13.5, 8.0];
      let chosenX = roadX + leftX * candOffsets[0];
      let chosenZ = roadZ + leftZ * candOffsets[0];
      let chosenGroundY = gRoad.z;

      for (let i = 0; i < candOffsets.length; i++) {
        const cxCand = roadX + leftX * candOffsets[i];
        const czCand = roadZ + leftZ * candOffsets[i];
        const cIso = M.threeVecToIso({ x: cxCand, y: carPos.y, z: czCand });
        const gCand = Track && Track.getGroundSample ? Track.getGroundSample(cIso.x, cIso.y, gRoad.z) : { z: gRoad.z, surfaceType: "grass" };
        if (gCand.surfaceType !== "asphalt" && !isColliderBlocked(cIso.x, cIso.y)) {
          chosenX = cxCand;
          chosenZ = czCand;
          chosenGroundY = gCand.z;
          break;
        }
      }

      flybyShot = {
        camX: chosenX,
        camY: chosenGroundY + preset.h,
        camZ: chosenZ,
        roadX,
        roadY: gRoad.z,
        roadZ,
        dirX: travelX,
        dirZ: travelZ,
        lookBack: preset.lookBack,
        passed: false,
        stationNum: flybyStationIdx,
      };
    }

    // Smooth camera (internal)
    let cx = 0, cy = 3, cz = 8;
    let lx = 0, ly = 1, lz = 0;
    let relX = 0, relY = 2.5, relZ = 6;
    let lookRelX = 0, lookRelY = 0.6, lookRelZ = 0;
    let bankSmooth = 0;

    /* ── Manual shot cycle (button in cinematic overlay) ───── */
    function nextShot() {
      shotIdx = (shotIdx + 1) % SHOTS.length;
      hasAnchor = false;
      flybyShot = null;
      sweepPhase = 0;
      if (mode === "tracking") cutSnap = true;
      return getShotLabel();
    }

    function isFlyby() {
      return active && SHOTS[shotIdx].type === "flyby";
    }

    /* ── Enable / Disable ──────────────────────────────────── */
    function enable(camera, carPos) {
      active = true;
      mode   = "orbit";
      dwell  = 0;
      oAngle = Math.atan2(
        camera.position.x - carPos.x,
        camera.position.z - carPos.z
      ) + 0.35;
      oPhase = 0;
      cx = camera.position.x;
      cy = camera.position.y;
      cz = camera.position.z;
      relX = cx - carPos.x;
      relY = cy - carPos.y;
      relZ = cz - carPos.z;
      lx = carPos.x;
      ly = carPos.y + 0.6;
      lz = carPos.z;
      lookRelX = 0;
      lookRelY = 0.6;
      lookRelZ = 0;
      bankSmooth = 0;
      cutSnap = false;
      hasAnchor = false;
      flybyShot = null;
    }

    function disable() { active = false; }
    function isActive() { return active; }

    /* ── Per-frame update ──────────────────────────────────── */
    function update(camera, carPos, fwd3, speedKmh, steer, rawDt, aspect) {
      if (!active) return;
      const dt = Math.min(Math.max(rawDt || 0.016, 0.001), 0.05);

      const portrait  = aspect < 1;
      const distScale = portrait ? M.clamp(0.86 / Math.max(aspect, 0.40), 1.35, 1.85) : 1.0;
      const lookUpAdd = portrait ? 0.12 : 0;
      const absSpeed  = Math.abs(speedKmh || 0);
      const reversing = (speedKmh || 0) < -2;

      /* ── BeamNG-style Stationary Roadside Flyby Director ───── */
      if (SHOTS[shotIdx].type === "flyby") {
        if (!flybyShot) {
          plantFlybyStation(carPos, fwd3, speedKmh, aspect);
        }
        let st = flybyShot;
        const targetFov = portrait ? 50 : 40;
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = targetFov;
          camera.updateProjectionMatrix();
        }

        // Road-relative pass & exit detection: cut INSTANTLY in the same update cycle (zero delay)
        const along = (carPos.x - st.roadX) * st.dirX + (carPos.z - st.roadZ) * st.dirZ;
        const distFromRoad = Math.hypot(carPos.x - st.roadX, carPos.z - st.roadZ);
        const passExitDist = 16;

        if (along >= 0 && !reversing) st.passed = true;
        if ((st.passed && along > passExitDist && !reversing) || along < -135 || (!st.passed && distFromRoad > 155)) {
          plantFlybyStation(carPos, fwd3, speedKmh, aspect);
          st = flybyShot;
        }

        // Completely stationary world camera facing upstream along the left carriageway
        camera.position.set(st.camX, st.camY, st.camZ);
        camera.up.set(0, 1, 0);
        camera.lookAt(st.roadX + st.dirX * st.lookBack, st.roadY + 0.85, st.roadZ + st.dirZ * st.lookBack);
        return;
      }

      /* ── Hysteresis mode switch (stationary <-> moving) ──── */
      if (mode === "orbit" && absSpeed > SPEED_START_TRACKING) {
        dwell += dt;
        if (dwell > DWELL_SECONDS) {
          mode = "tracking";
          dwell = 0;
          hasAnchor = false;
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
      const rnx  = fnz, rnz = -fnx;

      let tx, ty, tz;
      let tlx, tly, tlz;
      let targetBank = 0;

      if (mode === "orbit") {
        oAngle += ORBIT_RAD_PER_SEC * dt;
        oPhase += dt * 0.48;
        const dist = (ORBIT_DIST_BASE + Math.sin(oPhase * 0.7) * ORBIT_DIST_VARY) * distScale;
        const hgt  = ORBIT_HEIGHT_BASE + Math.sin(oPhase) * ORBIT_HEIGHT_VARY;

        tx  = carPos.x + Math.sin(oAngle) * dist;
        ty  = carPos.y + Math.max(0.65, hgt);
        tz  = carPos.z + Math.cos(oAngle) * dist;
        tlx = carPos.x;
        tly = carPos.y + 0.65 + lookUpAdd;
        tlz = carPos.z;
      } else {
        const s = SHOTS[shotIdx];
        if (s.type === "static" && !reversing) {
          if (!hasAnchor) {
            const speedLead = M.clamp(absSpeed * 0.45, 18, 40);
            const sideDist  = s.off * (portrait ? 1.15 : 1.0) * s.side;
            anchorX = carPos.x + fnx * speedLead + rnx * sideDist;
            anchorY = carPos.y + s.h;
            anchorZ = carPos.z + fnz * speedLead + rnz * sideDist;
            hasAnchor = true;
          }
          // Re-plant the SAME drive-by shot ahead once the car passes
          const toCarX = carPos.x - anchorX;
          const toCarZ = carPos.z - anchorZ;
          const aheadDot = toCarX * fnx + toCarZ * fnz;
          if (aheadDot > 24) {
            const speedLead = M.clamp(absSpeed * 0.45, 18, 40);
            const sideDist  = s.off * (portrait ? 1.15 : 1.0) * s.side;
            anchorX = carPos.x + fnx * speedLead + rnx * sideDist;
            anchorY = carPos.y + s.h;
            anchorZ = carPos.z + fnz * speedLead + rnz * sideDist;
            cutSnap = true;
          }
          tx  = anchorX;
          ty  = anchorY;
          tz  = anchorZ;
          tlx = carPos.x;
          tly = carPos.y + s.lookUp + lookUpAdd;
          tlz = carPos.z;
          targetBank = (steer || 0) * 0.02;
        } else {
          sweepPhase += dt * 0.52;
          const yaw  = s.type === "sweep" ? s.yaw + Math.sin(sweepPhase) * 0.85 : (s.yaw || 0);
          const d    = (s.dist || 7.5) * distScale;
          const cosY = Math.cos(yaw), sinY = Math.sin(yaw);

          const ox = -fnx * d * cosY + rnx * d * sinY;
          const oz = -fnz * d * cosY + rnz * d * sinY;

          const spd     = M.clamp(absSpeed / 130, 0, 1) * (portrait ? 0.7 : 1.4);
          const dirSign = reversing ? -1 : 1;

          tx  = carPos.x + ox * dirSign - fnx * spd * dirSign;
          ty  = carPos.y + s.h;
          tz  = carPos.z + oz * dirSign - fnz * spd * dirSign;

          const lead = portrait ? 0.65 : 2.4;
          const ss   = (steer || 0) * (portrait ? 0.55 : 1.6);
          tlx = carPos.x + fnx * (lead * dirSign) + rnx * ss;
          tly = carPos.y + s.lookUp + lookUpAdd;
          tlz = carPos.z + fnz * (lead * dirSign) + rnz * ss;
          targetBank = -(steer || 0) * (s.bank || 0.03);
        }
      }

      /* ── Snap on manual cut / re-plant, smooth follow otherwise ─ */
      const isStaticWorld = (mode === "tracking" && SHOTS[shotIdx].type === "static" && !reversing);
      if (isStaticWorld) {
        if (cutSnap) {
          cx = tx; cy = ty; cz = tz;
          lx = tlx; ly = tly; lz = tlz;
          bankSmooth = targetBank;
          cutSnap = false;
        } else {
          const pa = 1 - Math.exp(-8.5 * dt);
          const la = 1 - Math.exp(-12 * dt);
          cx += (tx  - cx) * pa;   cy += (ty  - cy) * pa;   cz += (tz  - cz) * pa;
          lx += (tlx - lx) * la;  ly += (tly - ly) * la;  lz += (tlz - lz) * la;
          bankSmooth += (targetBank - bankSmooth) * Math.min(1, dt * 5);
        }
        relX = cx - carPos.x; relY = cy - carPos.y; relZ = cz - carPos.z;
        lookRelX = lx - carPos.x; lookRelY = ly - carPos.y; lookRelZ = lz - carPos.z;
      } else {
        // Smooth car-relative offsets so camera tracks carPos in lockstep without dt lag jitter
        const tRelX = tx - carPos.x, tRelY = ty - carPos.y, tRelZ = tz - carPos.z;
        const tLookRelX = tlx - carPos.x, tLookRelY = tly - carPos.y, tLookRelZ = tlz - carPos.z;
        if (cutSnap) {
          relX = tRelX; relY = tRelY; relZ = tRelZ;
          lookRelX = tLookRelX; lookRelY = tLookRelY; lookRelZ = tLookRelZ;
          bankSmooth = targetBank;
          cutSnap = false;
        } else {
          const pa = 1 - Math.exp(-(mode === "orbit" ? 6.0 : 9.5) * dt);
          const la = 1 - Math.exp(-12.0 * dt);
          relX += (tRelX - relX) * pa;
          relY += (tRelY - relY) * pa;
          relZ += (tRelZ - relZ) * pa;
          lookRelX += (tLookRelX - lookRelX) * la;
          lookRelY += (tLookRelY - lookRelY) * la;
          lookRelZ += (tLookRelZ - lookRelZ) * la;
          bankSmooth += (targetBank - bankSmooth) * Math.min(1, dt * 5);
        }
        cx = carPos.x + relX; cy = carPos.y + relY; cz = carPos.z + relZ;
        lx = carPos.x + lookRelX; ly = carPos.y + lookRelY; lz = carPos.z + lookRelZ;
      }
      cy = Math.max(0.42, cy);

      camera.position.set(cx, cy, cz);
      camera.up.set(rnx * bankSmooth, 1, rnz * bankSmooth).normalize();
      camera.lookAt(lx, ly, lz);
    }

    /* ── Info helpers ──────────────────────────────────────── */
    function getMode() { return mode; }
    function getShotLabel() {
      const shotName = formatShotName(SHOTS[shotIdx].id);
      if (SHOTS[shotIdx].type === "flyby") {
        const num = flybyShot ? flybyShot.stationNum : flybyStationIdx;
        return "Flyby Cam #" + Math.max(1, num);
      }
      if (mode === "orbit") return "Showcase (" + shotName + ")";
      return shotName;
    }

    return { enable, disable, isActive, update, getMode, getShotLabel, nextShot, isFlyby };
  }

  /* ── Autonomous Cinematic Shoot Director (10 curated automotive shots) ── */
  function createShoot() {
    const SHOOT_SEQ = [
      { id: "low_front_3q_left",     dur: 4.2, cut: true  },
      { id: "headlight_drl_closeup", dur: 3.4, cut: false },
      { id: "grille_bonnet_shot",    dur: 3.6, cut: false },
      { id: "side_profile_sweep",    dur: 4.4, cut: true  },
      { id: "wheel_alloy_closeup",   dur: 3.4, cut: false },
      { id: "low_front_3q_right",    dur: 4.0, cut: true  },
      { id: "rear_3q_shot",          dur: 4.2, cut: false },
      { id: "taillight_closeup",     dur: 3.4, cut: false },
      { id: "low_rear_track",        dur: 4.2, cut: true  },
      { id: "wide_cinematic_hero",   dur: 4.6, cut: true  },
    ];

    let active = false;
    let idx = 0;
    let elapsed = 0;
    let cutSnap = true;
    let cx = 0, cy = 2, cz = 6;
    let lx = 0, ly = 0.8, lz = 0;

    function enable(camera, carPos) {
      active = true;
      idx = 0;
      elapsed = 0;
      cutSnap = true;
      cx = camera.position.x;
      cy = camera.position.y;
      cz = camera.position.z;
      lx = carPos.x;
      ly = carPos.y + 0.5;
      lz = carPos.z;
    }

    function disable() { active = false; }
    function isActive() { return active; }
    function getShotLabel() { return formatShotName(SHOOT_SEQ[idx].id); }

    function update(camera, carPos, fwd3, specStyle, dt, aspect) {
      if (!active) return;

      elapsed += dt;
      if (elapsed >= SHOOT_SEQ[idx].dur) {
        elapsed = 0;
        idx = (idx + 1) % SHOOT_SEQ.length;
        if (SHOOT_SEQ[idx].cut) cutSnap = true;
      }

      const shot = SHOOT_SEQ[idx];
      const u = M.clamp(elapsed / shot.dur, 0, 1);
      // Smooth cubic ease-in-out progress for natural camera motion
      const ease = u * u * (3 - 2 * u);
      const portrait = aspect < 1;
      const dScale = portrait ? M.clamp(0.88 / Math.max(aspect, 0.42), 1.28, 1.72) : 1.0;

      const L = (specStyle && specStyle.length) || 4.7;
      const W = (specStyle && specStyle.width) || 1.92;
      const H = (specStyle && specStyle.height) || 1.85;

      const fLen = Math.hypot(fwd3.x, fwd3.z) || 1;
      const fnx = fwd3.x / fLen, fnz = fwd3.z / fLen;
      const rnx = fnz, rnz = -fnx; // Right vector on XZ

      // Local-to-world helper: fwdOff (+ahead), rightOff (+right), upOff (+above carPos.y)
      let cf = 0, cr = 0, cu = H * 0.5;
      let lf = 0, lr = 0, lu = H * 0.35;

      switch (shot.id) {
        case "low_front_3q_left": {
          const ang = 2.38 + (ease - 0.5) * 0.32;
          const dist = L * 1.42 * dScale;
          cf = -Math.cos(ang) * dist;
          cr = Math.sin(ang) * dist;
          cu = H * (0.24 + ease * 0.14);
          lf = L * 0.10; lr = 0; lu = H * 0.32;
          break;
        }
        case "headlight_drl_closeup": {
          const dist = (L * 0.5 + 1.38) + (1 - ease) * 0.35;
          cf = dist;
          cr = -(W * 0.42 + ease * 0.25);
          cu = H * 0.34;
          lf = L * 0.42; lr = -W * 0.32; lu = H * 0.34;
          break;
        }
        case "grille_bonnet_shot": {
          cf = L * 0.5 + 1.85 - ease * 0.35;
          cr = (ease - 0.5) * W * 0.55;
          cu = H * (0.32 + ease * 0.32);
          lf = L * 0.30; lr = 0; lu = H * 0.38;
          break;
        }
        case "side_profile_sweep": {
          const dist = L * 1.08 * dScale;
          cf = (0.42 - ease * 0.84) * L;
          cr = -dist;
          cu = H * 0.48;
          lf = (0.18 - ease * 0.36) * L; lr = 0; lu = H * 0.38;
          break;
        }
        case "wheel_alloy_closeup": {
          cf = L * (0.34 - ease * 0.14);
          cr = -(W * 0.5 + 1.25 * (portrait ? 1.25 : 1.0));
          cu = H * 0.18;
          lf = L * 0.30; lr = -W * 0.45; lu = H * 0.16;
          break;
        }
        case "low_front_3q_right": {
          const ang = -2.38 - (ease - 0.5) * 0.30;
          const dist = L * 1.44 * dScale;
          cf = -Math.cos(ang) * dist;
          cr = Math.sin(ang) * dist;
          cu = H * (0.25 + ease * 0.12);
          lf = L * 0.08; lr = 0; lu = H * 0.32;
          break;
        }
        case "rear_3q_shot": {
          const ang = 0.58 + (ease - 0.5) * 0.34;
          const dist = L * 1.45 * dScale;
          cf = -Math.cos(ang) * dist;
          cr = Math.sin(ang) * dist;
          cu = H * (0.48 + ease * 0.20);
          lf = -L * 0.08; lr = 0; lu = H * 0.36;
          break;
        }
        case "taillight_closeup": {
          cf = -(L * 0.5 + 1.35 + (1 - ease) * 0.30);
          cr = W * 0.42 + ease * 0.22;
          cu = H * 0.44;
          lf = -L * 0.42; lr = W * 0.32; lu = H * 0.42;
          break;
        }
        case "low_rear_track": {
          cf = -(L * 1.12 * dScale);
          cr = (ease - 0.5) * W * 0.65;
          cu = H * 0.24;
          lf = L * 0.15; lr = 0; lu = H * 0.34;
          break;
        }
        default: { // wide_cinematic_hero
          const ang = -0.85 + ease * 1.45;
          const dist = L * 2.25 * dScale;
          cf = -Math.cos(ang) * dist;
          cr = Math.sin(ang) * dist;
          cu = H * (1.25 + Math.sin(ease * Math.PI) * 0.35);
          lf = 0; lr = 0; lu = H * 0.36;
          break;
        }
      }

      const tx = carPos.x + fnx * cf + rnx * cr;
      const ty = carPos.y + cu;
      const tz = carPos.z + fnz * cf + rnz * cr;
      const tlx = carPos.x + fnx * lf + rnx * lr;
      const tly = carPos.y + lu + (portrait ? 0.08 : 0);
      const tlz = carPos.z + fnz * lf + rnz * lr;

      if (cutSnap) {
        cx = tx; cy = ty; cz = tz;
        lx = tlx; ly = tly; lz = tlz;
        cutSnap = false;
      } else {
        const pa = 1 - Math.exp(-5.2 * dt);
        const la = 1 - Math.exp(-7.5 * dt);
        cx += (tx - cx) * pa;
        cy += (ty - cy) * pa;
        cz += (tz - cz) * pa;
        lx += (tlx - lx) * la;
        ly += (tly - ly) * la;
        lz += (tlz - lz) * la;
      }
      cy = Math.max(0.32, cy);

      camera.position.set(cx, cy, cz);
      camera.up.set(0, 1, 0);
      camera.lookAt(lx, ly, lz);
    }

    return { enable, disable, isActive, update, getShotLabel };
  }

  ApexSim.CinematicCamera = { create: create, createShoot: createShoot };
})(window);
