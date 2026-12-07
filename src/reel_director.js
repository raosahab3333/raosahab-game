(function (global) {
  "use strict";
  const ApexSim = (global.ApexSim = global.ApexSim || {});

  const SPEED_ENTER_MOVING = 6.5; // km/h -> switch to driving sequence
  const SPEED_EXIT_MOVING  = 2.0; // km/h -> switch to stationary sequence
  const MODE_DWELL_SEC     = 0.75;
  const PAUSE_BETWEEN_SEC  = 0.30;

  const STATIONARY_SHOTS = [
    { id: "static_entrance", label: "Static Entrance", dur: 5.0, fov: 48 },
    { id: "front_hero",      label: "Front Hero",      dur: 5.0, fov: 46 },
    { id: "grille_reveal",   label: "Grille Reveal",   dur: 4.5, fov: 42 },
    { id: "interior_reveal", label: "Interior Reveal", dur: 5.2, fov: 58, interior: true },
    { id: "wheel_closeup",   label: "Wheel Close-Up",  dur: 4.5, fov: 44 },
    { id: "side_profile",    label: "Side Profile",    dur: 5.0, fov: 48 },
    { id: "orbit_360",       label: "360° Orbit",      dur: 7.5, fov: 50 },
    { id: "rear_reveal",     label: "Rear Reveal",     dur: 5.0, fov: 46 },
  ];

  const DRIVING_SHOTS = [
    { id: "side_tracking",     label: "Side Tracking",     dur: 5.0, fov: 50 },
    { id: "front_low",         label: "Front Low-Angle",   dur: 4.8, fov: 48 },
    { id: "rear_chase",        label: "Rear Chase",        dur: 5.0, fov: 52 },
    { id: "moving_wheel",      label: "Moving Wheel",      dur: 4.2, fov: 44 },
    { id: "elevated_drone",    label: "Elevated Drone",    dur: 5.8, fov: 52 },
    { id: "wide_establishing", label: "Wide Establishing", dur: 5.0, fov: 48 },
    { id: "follow_away",       label: "Follow-Away",       dur: 4.8, fov: 48 },
  ];

  function easeInOut(t) {
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return t * t * (3 - 2 * t);
  }

  function create() {
    let active = false;
    let mode = "stationary"; // "stationary" | "driving"
    let dwell = 0;
    let shotIdx = 0;
    let shotTime = 0;
    let pauseTimer = 0;

    let camX = 0, camY = 2, camZ = 6;
    let lookX = 0, lookY = 1, lookZ = 0;
    let curFov = 50;
    let anchorX = 0, anchorY = 1.5, anchorZ = 0;
    let hasAnchor = false;
    let snapNext = false;

    function currentList() {
      return mode === "driving" ? DRIVING_SHOTS : STATIONARY_SHOTS;
    }

    function currentShot() {
      const list = currentList();
      return list[shotIdx % list.length];
    }

    function startShot(idx, snap) {
      const list = currentList();
      shotIdx = ((idx % list.length) + list.length) % list.length;
      shotTime = 0;
      pauseTimer = PAUSE_BETWEEN_SEC;
      hasAnchor = false;
      snapNext = !!snap;
    }

    function enable(camera, carPos, fwd3, speedKmh) {
      active = true;
      mode = Math.abs(speedKmh || 0) >= SPEED_ENTER_MOVING ? "driving" : "stationary";
      dwell = 0;
      camX = camera.position.x;
      camY = camera.position.y;
      camZ = camera.position.z;
      lookX = carPos.x;
      lookY = carPos.y + 0.6;
      lookZ = carPos.z;
      curFov = camera.fov || 55;
      startShot(0, true);
    }

    function disable() {
      active = false;
      hasAnchor = false;
    }

    function nextShot() {
      startShot(shotIdx + 1, true);
      return getLabel();
    }

    function getLabel() {
      const s = currentShot();
      const prefix = mode === "driving" ? "DRIVING" : "PARKED";
      return prefix + " · " + s.label;
    }

    function wantsInterior() {
      return active && !!currentShot().interior;
    }

    function update(camera, carPos, fwd3, up3, sim, dt) {
      if (!active) return;
      const clampedDt = Math.min(dt || 0.016, 0.05);
      const speedKmh = Math.abs(sim.speedKmh || 0);

      // Mode hysteresis (prevent rapid switching around 0 km/h)
      if (mode === "stationary") {
        if (speedKmh >= SPEED_ENTER_MOVING) {
          dwell += clampedDt;
          if (dwell >= MODE_DWELL_SEC) {
            mode = "driving";
            dwell = 0;
            startShot(0, true);
          }
        } else {
          dwell = 0;
        }
      } else {
        if (speedKmh <= SPEED_EXIT_MOVING) {
          dwell += clampedDt;
          if (dwell >= MODE_DWELL_SEC) {
            mode = "stationary";
            dwell = 0;
            startShot(0, true);
          }
        } else {
          dwell = 0;
        }
      }

      const shot = currentShot();
      if (pauseTimer > 0) {
        pauseTimer -= clampedDt;
      } else {
        shotTime += clampedDt;
        if (shotTime >= shot.dur) {
          startShot(shotIdx + 1, true);
        }
      }

      const cur = currentShot();
      const prog = Math.min(1, shotTime / Math.max(0.1, cur.dur));
      const e = easeInOut(prog);

      const style = (sim.spec && sim.spec.style) || {};
      const len = style.length || 4.5;
      const wid = style.width || 1.85;
      const sz = Math.max(0.82, Math.min(1.22, len / 4.5));

      // Right vector in Three.js XZ plane: cross(fwd3, up)
      const fLen = Math.hypot(fwd3.x, fwd3.z) || 1;
      const fx = fwd3.x / fLen;
      const fz = fwd3.z / fLen;
      const rx = -fz;
      const rz = fx;

      let tx = carPos.x, ty = carPos.y + 1.2, tz = carPos.z;
      let tlx = carPos.x, tly = carPos.y + 0.55, tlz = carPos.z;
      let smoothPos = 5.5;
      let smoothLook = 7.5;

      const id = cur.id;
      if (id === "static_entrance") {
        if (!hasAnchor) {
          anchorX = carPos.x + fx * (8.4 * sz) + rx * (2.6 * sz);
          anchorY = carPos.y + 1.05;
          anchorZ = carPos.z + fz * (8.4 * sz) + rz * (2.6 * sz);
          hasAnchor = true;
        }
        tx = anchorX; ty = anchorY; tz = anchorZ;
        tly = carPos.y + 0.55;
        smoothPos = 3.0; smoothLook = 6.0;
      } else if (id === "front_hero") {
        const yaw = 0.62 + (e - 0.5) * 0.14;
        const d = 5.4 * sz;
        tx = carPos.x + (fx * Math.cos(yaw) + rx * Math.sin(yaw)) * d;
        tz = carPos.z + (fz * Math.cos(yaw) + rz * Math.sin(yaw)) * d;
        ty = carPos.y + 0.68 + e * 0.18;
        tly = carPos.y + 0.52;
      } else if (id === "grille_reveal") {
        const yaw = -0.28 + e * 0.56;
        const d = (3.35 - e * 0.25) * sz;
        tx = carPos.x + (fx * Math.cos(yaw) + rx * Math.sin(yaw)) * d;
        tz = carPos.z + (fz * Math.cos(yaw) + rz * Math.sin(yaw)) * d;
        ty = carPos.y + 0.64;
        tlx = carPos.x + fx * (len * 0.35);
        tly = carPos.y + 0.42;
        tlz = carPos.z + fz * (len * 0.35);
      } else if (id === "interior_reveal") {
        const camCfg = (sim.spec && sim.spec.cameraConfig) || {};
        const off = camCfg.cockpitOffset || { x: 0.15, y: 0.38, z: 0.48 };
        // Place camera slightly behind & toward center console for portrait 9:16 framing of wheel + cluster
        const sideSign = off.y >= 0 ? 1 : -1;
        const lat = (Math.abs(off.y) - 0.14) * sideSign;
        tx = carPos.x + fx * (off.x - 0.16) + rx * (lat - sideSign * 0.08 * e);
        tz = carPos.z + fz * (off.x - 0.16) + rz * (lat - sideSign * 0.08 * e);
        ty = carPos.y + off.z + 0.02;
        tlx = carPos.x + fx * (off.x + 0.85) + rx * (lat * 0.45);
        tlz = carPos.z + fz * (off.x + 0.85) + rz * (lat * 0.45);
        tly = carPos.y + off.z - 0.12;
        smoothPos = 14.0; smoothLook = 14.0;
      } else if (id === "wheel_closeup" || id === "moving_wheel") {
        const wb = (sim.spec && sim.spec.wheelbase) || 2.65;
        const frontAxle = wb * 0.46;
        const sideD = (wid * 0.5) + 1.85 * sz;
        const slide = (e - 0.5) * 0.65;
        tx = carPos.x + fx * (frontAxle + slide) + rx * sideD;
        tz = carPos.z + fz * (frontAxle + slide) + rz * sideD;
        ty = carPos.y + 0.36;
        tlx = carPos.x + fx * frontAxle + rx * (wid * 0.42);
        tlz = carPos.z + fz * frontAxle + rz * (wid * 0.42);
        tly = carPos.y + 0.28;
        smoothPos = id === "moving_wheel" ? 12.0 : 5.5;
        smoothLook = 12.0;
      } else if (id === "side_profile") {
        const slide = (e - 0.5) * 2.0 * sz;
        const d = 7.4 * sz;
        tx = carPos.x + rx * d + fx * slide;
        tz = carPos.z + rz * d + fz * slide;
        ty = carPos.y + 0.88;
        tlx = carPos.x + fx * (slide * 0.25);
        tlz = carPos.z + fz * (slide * 0.25);
        tly = carPos.y + 0.52;
      } else if (id === "orbit_360") {
        const ang = prog * Math.PI * 2;
        const d = 6.0 * sz;
        tx = carPos.x + (fx * Math.cos(ang) + rx * Math.sin(ang)) * d;
        tz = carPos.z + (fz * Math.cos(ang) + rz * Math.sin(ang)) * d;
        ty = carPos.y + 1.35 + Math.sin(ang * 2) * 0.25;
        tly = carPos.y + 0.55;
      } else if (id === "rear_reveal") {
        const yaw = Math.PI - 0.58 + (e - 0.5) * 0.18;
        const d = 5.3 * sz;
        tx = carPos.x + (fx * Math.cos(yaw) + rx * Math.sin(yaw)) * d;
        tz = carPos.z + (fz * Math.cos(yaw) + rz * Math.sin(yaw)) * d;
        ty = carPos.y + 0.85;
        tly = carPos.y + 0.52;
      } else if (id === "side_tracking") {
        const d = 7.4 * sz;
        const fwdOff = (0.6 - e * 1.1) * sz;
        tx = carPos.x - rx * d + fx * fwdOff;
        tz = carPos.z - rz * d + fz * fwdOff;
        ty = carPos.y + 1.05;
        tly = carPos.y + 0.55;
        smoothPos = 10.0; smoothLook = 12.0;
      } else if (id === "front_low") {
        const yaw = 0.52 - e * 0.22;
        const d = 5.2 * sz;
        tx = carPos.x + (fx * Math.cos(yaw) + rx * Math.sin(yaw)) * d;
        tz = carPos.z + (fz * Math.cos(yaw) + rz * Math.sin(yaw)) * d;
        ty = carPos.y + 0.65;
        tly = carPos.y + 0.50;
        smoothPos = 10.0; smoothLook = 12.0;
      } else if (id === "rear_chase") {
        const d = 5.6 * sz;
        const lat = Math.sin(e * Math.PI) * 0.55;
        tx = carPos.x - fx * d + rx * lat;
        tz = carPos.z - fz * d + rz * lat;
        ty = carPos.y + 1.48;
        tlx = carPos.x + fx * 1.5;
        tlz = carPos.z + fz * 1.5;
        tly = carPos.y + 0.55;
        smoothPos = 9.0; smoothLook = 12.0;
      } else if (id === "elevated_drone") {
        const ang = 0.35 + e * 0.55;
        const d = 10.2 * sz;
        tx = carPos.x + (fx * Math.cos(ang) + rx * Math.sin(ang)) * d;
        tz = carPos.z + (fz * Math.cos(ang) + rz * Math.sin(ang)) * d;
        ty = carPos.y + 7.2 - e * 1.4;
        tly = carPos.y + 0.45;
        smoothPos = 6.0; smoothLook = 9.0;
      } else if (id === "wide_establishing") {
        if (!hasAnchor) {
          const lead = Math.max(16, (sim.speedMps || 10) * 1.6);
          anchorX = carPos.x + fx * lead + rx * 4.2;
          anchorY = carPos.y + 1.65;
          anchorZ = carPos.z + fz * lead + rz * 4.2;
          hasAnchor = true;
        }
        tx = anchorX; ty = anchorY; tz = anchorZ;
        tly = carPos.y + 0.55;
        smoothPos = 2.0; smoothLook = 8.0;
      } else if (id === "follow_away") {
        if (!hasAnchor) {
          anchorX = carPos.x - fx * 3.5 + rx * 2.1;
          anchorY = carPos.y + 1.15;
          anchorZ = carPos.z - fz * 3.5 + rz * 2.1;
          hasAnchor = true;
        }
        tx = anchorX; ty = anchorY; tz = anchorZ;
        tly = carPos.y + 0.55;
        smoothPos = 2.0; smoothLook = 9.0;
      }

      if (snapNext) {
        camX = tx; camY = ty; camZ = tz;
        lookX = tlx; lookY = tly; lookZ = tlz;
        curFov = cur.fov;
        snapNext = false;
      } else {
        const ap = 1 - Math.exp(-smoothPos * clampedDt);
        const al = 1 - Math.exp(-smoothLook * clampedDt);
        camX += (tx - camX) * ap;
        camY += (ty - camY) * ap;
        camZ += (tz - camZ) * ap;
        lookX += (tlx - lookX) * al;
        lookY += (tly - lookY) * al;
        lookZ += (tlz - lookZ) * al;
        curFov += (cur.fov - curFov) * Math.min(1, clampedDt * 5);
      }

      if (Math.abs(camera.fov - curFov) > 0.05) {
        camera.fov = curFov;
        camera.updateProjectionMatrix();
      }
      camera.position.set(camX, camY, camZ);
      camera.up.set(0, 1, 0);
      camera.lookAt(lookX, lookY, lookZ);
    }

    return {
      enable,
      disable,
      update,
      nextShot,
      getLabel,
      wantsInterior,
      isActive: () => active,
      getMode: () => mode,
      getShotId: () => currentShot().id,
    };
  }

  ApexSim.ReelDirector = { create, STATIONARY_SHOTS, DRIVING_SHOTS };
})(window);
