(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const M = ApexSim.Math;

  const KEYBIND_STORAGE = "bharatdrive_keys_v1";
  const DEFAULT_KEYBINDS = {
    throttle: "KeyW",
    brake: "KeyS",
    steerLeft: "KeyA",
    steerRight: "KeyD",
    handbrake: "Space",
    shiftUp: "KeyX",
    shiftDown: "KeyZ",
    neutral: "KeyN",
    reverse: "KeyF",
    camera: "KeyC",
    lights: "KeyL",
    indLeft: "BracketLeft",
    indRight: "BracketRight",
    hazard: "KeyG",
    horn: "KeyH",
    engine: "KeyI",
    xray: "KeyB",
    controlsPanel: "KeyU",
    workshop: "KeyT",
    map: "KeyM",
    pause: "KeyP",
    reset: "KeyR",
  };

  function loadKeybinds() {
    try {
      const raw = global.localStorage.getItem(KEYBIND_STORAGE);
      if (!raw) return { ...DEFAULT_KEYBINDS };
      const parsed = JSON.parse(raw);
      if (parsed && parsed.shiftUp === "KeyZ" && parsed.shiftDown === "KeyX") {
        parsed.shiftUp = "KeyX";
        parsed.shiftDown = "KeyZ";
      }
      return { ...DEFAULT_KEYBINDS, ...parsed };
    } catch (_) {
      return { ...DEFAULT_KEYBINDS };
    }
  }

  function saveKeybinds(kb) {
    try {
      global.localStorage.setItem(KEYBIND_STORAGE, JSON.stringify(kb));
    } catch (_) {}
  }

  function startApp() {
    const canvas = document.getElementById("sim-canvas");
    const renderer = ApexSim.Renderer.createRenderer(canvas);
    const traffic = ApexSim.Traffic && renderer.getScene
      ? ApexSim.Traffic.createTrafficSystem(renderer.getScene())
      : null;
    if (traffic) {
      traffic.load();
      global.__traffic = traffic;
    }
    const audio = ApexSim.Audio.createAudioEngine();
    ApexSim._audio = audio;
    const radio = ApexSim.Radio ? ApexSim.Radio.createRadioEngine() : null;
    ApexSim._radio = radio;

    let currentVehicleId = "scorpio_n_z8l_4wd";
    let currentZoneId = "house";

    let sim = ApexSim.Physics.createSimState(currentVehicleId, currentZoneId);
    sim.infotainmentPage = "map";
    let xRay = false;
    let forceVecs = false;
    let autoReverseHoldTimer = 0;

    let keybinds = loadKeybinds();
    let listeningAction = null;

    const kbFilterRef = { enabled: true };
    const keys = Object.create(null);
    const touchState = { left: false, right: false, throttle: false, brake: false, handbrake: false, horn: false, wheelHorn: false };
    let gpPrevUp = false;
    let gpPrevDown = false;
    let smoothSteer = 0;
    let smoothThrottle = 0;
    let smoothBrake = 0;

    const refreshHUD = () => {
      const cm = renderer.getCameraMode ? renderer.getCameraMode() : null;
      document.body.classList.toggle("fpp-active", !!(cm && cm.id === "cockpit"));
      document.body.classList.toggle("swift-active", !!(sim && sim.spec && sim.spec.id === "maruti_swift"));
      ui.updateHUD(sim, cm);
    };

    /* ── Cinematic Camera Sync (Integrated in Camera Switch) ──────── */
    let cinematicActive = false;
    const cineOverlay  = document.getElementById("cinematic-overlay");
    const cineShotLbl  = document.getElementById("cine-shot-label");
    const btnCineNext  = document.getElementById("btn-cine-next");
    const btnCineShoot = document.getElementById("btn-cine-shoot");
    const btnCineExit  = document.getElementById("btn-cine-exit");

    function syncCinematicUI() {
      const cineOn = !!(renderer.isCinematic && renderer.isCinematic());
      const shootOn = !!(renderer.isCinematicShoot && renderer.isCinematicShoot());
      const camNow = renderer.getCameraMode ? renderer.getCameraMode() : null;
      cinematicActive = cineOn || shootOn;
      document.body.classList.toggle("cinematic-active", cinematicActive);
      document.body.classList.toggle("cinematic-shoot-active", shootOn);
      document.body.classList.toggle("fpp-active", !!(camNow && camNow.id === "cockpit"));
      if (cineOverlay) cineOverlay.classList.toggle("hidden", !cinematicActive);
      if (btnCineExit) btnCineExit.textContent = shootOn ? "EXIT MODE" : "✕ EXIT";
    }

    function toggleCinematic(forceOff) {
      const next = forceOff === true ? false : !cinematicActive;
      renderer.setCinematic(next);
      syncCinematicUI();
      if (!cinematicActive) refreshHUD();
    }

    if (btnCineNext) btnCineNext.addEventListener("click", () => {
      if (renderer.nextCinematicShot && cineShotLbl) {
        const lbl = renderer.nextCinematicShot();
        cineShotLbl.textContent = "CINEMATIC · " + lbl;
      }
      btnCineNext.blur();
    });
    if (btnCineShoot) btnCineShoot.addEventListener("click", () => {
      if (renderer.setCinematicShoot) renderer.setCinematicShoot(true);
      syncCinematicUI();
      btnCineShoot.blur();
    });
    if (btnCineExit) btnCineExit.addEventListener("click", () => {
      toggleCinematic(true);
      btnCineExit.blur();
    });

    /* ── Developer Studio (PC Wheel & Clearance Sliders) ───── */
    const btnDevStudio = document.getElementById("btn-dev-studio");
    const devPanel = document.getElementById("dev-studio-panel");
    const btnDevClose = document.getElementById("btn-dev-close");
    const devSliderFlx = document.getElementById("dev-slider-flx");
    const devSliderFrx = document.getElementById("dev-slider-frx");
    const devSliderRlx = document.getElementById("dev-slider-rlx");
    const devSliderRrx = document.getElementById("dev-slider-rrx");
    const devValFlx = document.getElementById("dev-val-flx");
    const devValFrx = document.getElementById("dev-val-frx");
    const devValRlx = document.getElementById("dev-val-rlx");
    const devValRrx = document.getElementById("dev-val-rrx");
    const devSliderFlw = document.getElementById("dev-slider-flw");
    const devSliderFrw = document.getElementById("dev-slider-frw");
    const devSliderRlw = document.getElementById("dev-slider-rlw");
    const devSliderRrw = document.getElementById("dev-slider-rrw");
    const devValFlw = document.getElementById("dev-val-flw");
    const devValFrw = document.getElementById("dev-val-frw");
    const devValRlw = document.getElementById("dev-val-rlw");
    const devValRrw = document.getElementById("dev-val-rrw");
    const devSliderY = document.getElementById("dev-slider-y");
    const devSliderZ = document.getElementById("dev-slider-z");
    const devSliderT = document.getElementById("dev-slider-t");
    const devSliderFy = document.getElementById("dev-slider-fy");
    const devSliderFs = document.getElementById("dev-slider-fs");
    const devSliderRy = document.getElementById("dev-slider-ry");
    const devSliderRs = document.getElementById("dev-slider-rs");
    const devRiderHeightRow = document.getElementById("dev-rider-height-row");
    const devMotoTyreRow = document.getElementById("dev-moto-tyre-row");
    const devSliderFlz = document.getElementById("dev-slider-flz");
    const devValFlz = document.getElementById("dev-val-flz");
    const devSliderRlz = document.getElementById("dev-slider-rlz");
    const devValRlz = document.getElementById("dev-val-rlz");
    const devSliderMotoFy = document.getElementById("dev-slider-moto-fy");
    const devValMotoFy = document.getElementById("dev-val-moto-fy");
    const devSliderMotoFx = document.getElementById("dev-slider-moto-fx");
    const devValMotoFx = document.getElementById("dev-val-moto-fx");
    const devSliderMotoRy = document.getElementById("dev-slider-moto-ry");
    const devValMotoRy = document.getElementById("dev-val-moto-ry");
    const devSliderMotoRx = document.getElementById("dev-slider-moto-rx");
    const devValMotoRx = document.getElementById("dev-val-moto-rx");
    const devSliderRiderY = document.getElementById("dev-slider-rider-y");
    const devValRiderY = document.getElementById("dev-val-rider-y");
    const btnDevRiderReset = document.getElementById("btn-dev-rider-reset");
    const devValY = document.getElementById("dev-val-y");
    const devValZ = document.getElementById("dev-val-z");
    const devValT = document.getElementById("dev-val-t");
    const devValFy = document.getElementById("dev-val-fy");
    const devValFs = document.getElementById("dev-val-fs");
    const devValRy = document.getElementById("dev-val-ry");
    const devValRs = document.getElementById("dev-val-rs");
    const devSliderRpmX = document.getElementById("dev-slider-rpm-x");
    const devSliderRpmY = document.getElementById("dev-slider-rpm-y");
    const devSliderSpdX = document.getElementById("dev-slider-spd-x");
    const devSliderSpdY = document.getElementById("dev-slider-spd-y");
    const devValRpmX = document.getElementById("dev-val-rpm-x");
    const devValRpmY = document.getElementById("dev-val-rpm-y");
    const devValSpdX = document.getElementById("dev-val-spd-x");
    const devValSpdY = document.getElementById("dev-val-spd-y");
    const btnDevCopy = document.getElementById("btn-dev-copy");
    const btnDevImport = document.getElementById("btn-dev-import");
    const btnDevRestore = document.getElementById("btn-dev-restore");
    const btnDevReset = document.getElementById("btn-dev-reset");
    const devCalibStatus = document.getElementById("dev-calib-status");
    let devOrig = null;

    function getActiveNeedlesObj(parts) {
      if (!parts || !parts.custom) return null;
      return parts.custom.balenoNeedles || parts.custom.fortunerNeedles || null;
    }

    function setSliderBounds(slider, center, halfSpan, currentVal) {
      if (!slider) return;
      const cur = Number.isFinite(currentVal) ? currentVal : center;
      slider.min = Math.min(center - halfSpan, cur - 0.05).toFixed(4);
      slider.max = Math.max(center + halfSpan, cur + 0.05).toFixed(4);
    }

    function applyWheelLateralPositions() {
      if (!sim || !sim.wheels || !sim.spec || !sim.spec.chassis) return;
      const tf = Number.isFinite(sim.spec.chassis.trackFront) ? sim.spec.chassis.trackFront : 1.5;
      const tr = Number.isFinite(sim.spec.chassis.trackRear) ? sim.spec.chassis.trackRear : tf;
      for (let i = 0; i < 4; i++) {
        const w = sim.wheels[i];
        if (!w) continue;
        const half = (i < 2 ? tf : tr) * 0.5;
        const sideSign = (i % 2 === 0) ? 1 : -1;
        const off = Number.isFinite(w.latOffsetM) ? w.latOffsetM : 0;
        w.baseMountY = sideSign * half;
        w.mountY = sideSign * (half + off);
      }
    }

    function studioStorageKey(vid) {
      return "bharatdrive_studio_tyres_v1_" + (vid || "default");
    }

    function getCalibConfig(vid) {
      return (ApexSim.CALIBRATIONS && vid && ApexSim.CALIBRATIONS[vid]) ? ApexSim.CALIBRATIONS[vid] : null;
    }

    function getCalibVersion(vid) {
      const cfg = getCalibConfig(vid);
      return cfg && Number.isFinite(cfg.calibrationVersion) ? cfg.calibrationVersion : 1;
    }

    function updateCalibrationStatus() {
      const vid = sim && sim.spec && sim.spec.id;
      const ver = getCalibVersion(vid);
      const reg = getStudioControlsRegistry();
      const total = reg.length;
      let saved = null;
      try {
        const raw = localStorage.getItem(studioStorageKey(vid));
        if (raw) saved = JSON.parse(raw);
      } catch (_) {}
      const cfg = getCalibConfig(vid);
      const ref = (saved && saved.calibrationVersion === ver && saved.settings)
        ? saved.settings
        : (cfg && cfg.settings ? cfg.settings : null);
      let applied = 0;
      const diffs = [];
      for (const item of reg) {
        if (Number.isFinite(item.value)) applied++;
        if (ref && Number.isFinite(ref[item.key]) && Math.abs(item.value - ref[item.key]) > 0.0005) {
          diffs.push(item.key);
        }
      }
      const matched = diffs.length === 0;
      const status = {
        vehicleId: vid || "unknown",
        calibrationVersion: ver,
        applied,
        total,
        matched,
        diffs,
        source: (saved && saved.calibrationVersion === ver) ? "saved" : (cfg ? "authoritative" : "default"),
      };
      if (devCalibStatus) {
        if (matched) {
          devCalibStatus.style.color = "#4ade80";
          devCalibStatus.style.borderColor = "rgba(74,222,128,0.35)";
          devCalibStatus.textContent = `v${ver} • ${applied}/${total} applied • MATCHED (${status.source})`;
        } else {
          devCalibStatus.style.color = "#fbbf24";
          devCalibStatus.style.borderColor = "rgba(251,191,36,0.45)";
          devCalibStatus.textContent = `v${ver} • ${applied}/${total} applied • DIFF (${diffs.slice(0, 4).join(", ")}${diffs.length > 4 ? "..." : ""})`;
        }
      }
      return status;
    }

    function captureDevOrig() {
      const vid = sim && sim.spec && sim.spec.id;
      if (devOrig && devOrig.id === vid) return;
      const parts = renderer.getCarParts ? renderer.getCarParts() : null;
      const btg = parts && parts.bodyTiltGroup;
      const y = btg ? btg.position.y : 0.405;
      const z = btg ? btg.position.z : 0.0;
      const t = sim && sim.spec && sim.spec.chassis ? sim.spec.chassis.trackFront : 1.50;
      const tRear = sim && sim.spec && sim.spec.chassis ? sim.spec.chassis.trackRear : t;
      const getBaseZ = (idx, fb) => {
        const w = sim && sim.wheels && sim.wheels[idx];
        if (!w) return fb;
        return -(w.baseMountX !== undefined ? w.baseMountX : w.mountX);
      };
      const flz = getBaseZ(0, -0.697);
      const frz = getBaseZ(1, -0.697);
      const rlz = getBaseZ(2, 0.786);
      const rrz = getBaseZ(3, 0.786);
      const fy = parts && parts.corners && parts.corners[0] ? parts.corners[0].spinGroup.position.y : 0;
      const ry = parts && parts.corners && parts.corners[2] ? parts.corners[2].spinGroup.position.y : 0;
      const fs = parts && parts.corners && parts.corners[0] ? parts.corners[0].spinGroup.scale.y : 1;
      const rs = parts && parts.corners && parts.corners[2] ? parts.corners[2].spinGroup.scale.y : 1;
      const bn = getActiveNeedlesObj(parts);
      const rpmNode = bn ? (bn.rpmHolder || bn.rpmPivot) : null;
      const spdNode = bn ? (bn.speedHolder || bn.speedPivot) : null;
      const rpmX = rpmNode ? rpmNode.position.x : 0.23950;
      const rpmY = rpmNode ? rpmNode.position.y : 0.05150;
      const rpmZ = rpmNode ? rpmNode.position.z : -0.59735;
      const spdX = spdNode ? spdNode.position.x : 0.41450;
      const spdY = spdNode ? spdNode.position.y : 0.05200;
      const spdZ = spdNode ? spdNode.position.z : -0.59752;
      devOrig = { id: vid, y, z, t, tRear, flz, frz, rlz, rrz, fy, fs, ry, rs, rpmX, rpmY, rpmZ, spdX, spdY, spdZ };
    }

    function saveStudioTyres() {
      const vid = sim && sim.spec && sim.spec.id;
      if (!vid) return;
      const parts = renderer.getCarParts ? renderer.getCarParts() : null;
      const btg = parts && parts.bodyTiltGroup;
      const reg = getStudioControlsRegistry();
      const settings = {};
      for (const item of reg) settings[item.key] = item.value;
      const data = {
        vehicleId: vid,
        calibrationVersion: getCalibVersion(vid),
        settings,
        y: btg ? btg.position.y : (devOrig ? devOrig.y : 0),
        z: btg ? btg.position.z : (devOrig ? devOrig.z : 0),
        t: sim && sim.spec && sim.spec.chassis ? sim.spec.chassis.trackFront : (devOrig ? devOrig.t : 1.5),
        tRear: sim && sim.spec && sim.spec.chassis ? sim.spec.chassis.trackRear : (devOrig ? devOrig.tRear : 1.5),
        flx: sim && sim.wheels && sim.wheels[0] && Number.isFinite(sim.wheels[0].latOffsetM) ? sim.wheels[0].latOffsetM : 0,
        frx: sim && sim.wheels && sim.wheels[1] && Number.isFinite(sim.wheels[1].latOffsetM) ? sim.wheels[1].latOffsetM : 0,
        rlx: sim && sim.wheels && sim.wheels[2] && Number.isFinite(sim.wheels[2].latOffsetM) ? sim.wheels[2].latOffsetM : 0,
        rrx: sim && sim.wheels && sim.wheels[3] && Number.isFinite(sim.wheels[3].latOffsetM) ? sim.wheels[3].latOffsetM : 0,
        flz: sim && sim.wheels && sim.wheels[0] ? -sim.wheels[0].mountX : (devOrig ? devOrig.flz : -0.7),
        frz: sim && sim.wheels && sim.wheels[1] ? -sim.wheels[1].mountX : (devOrig ? devOrig.frz : -0.7),
        rlz: sim && sim.wheels && sim.wheels[2] ? -sim.wheels[2].mountX : (devOrig ? devOrig.rlz : 0.7),
        rrz: sim && sim.wheels && sim.wheels[3] ? -sim.wheels[3].mountX : (devOrig ? devOrig.rrz : 0.7),
        flw: sim && sim.wheels && sim.wheels[0] && Number.isFinite(sim.wheels[0].widthScale) ? sim.wheels[0].widthScale : 1,
        frw: sim && sim.wheels && sim.wheels[1] && Number.isFinite(sim.wheels[1].widthScale) ? sim.wheels[1].widthScale : 1,
        rlw: sim && sim.wheels && sim.wheels[2] && Number.isFinite(sim.wheels[2].widthScale) ? sim.wheels[2].widthScale : 1,
        rrw: sim && sim.wheels && sim.wheels[3] && Number.isFinite(sim.wheels[3].widthScale) ? sim.wheels[3].widthScale : 1,
        fy: parts && parts.corners && parts.corners[0] ? parts.corners[0].spinGroup.position.y : 0,
        fs: parts && parts.corners && parts.corners[0] ? parts.corners[0].spinGroup.scale.y : 1,
        ry: parts && parts.corners && parts.corners[2] ? parts.corners[2].spinGroup.position.y : 0,
        rs: parts && parts.corners && parts.corners[2] ? parts.corners[2].spinGroup.scale.y : 1,
      };
      try { localStorage.setItem(studioStorageKey(vid), JSON.stringify(data)); } catch (_) {}
      updateCalibrationStatus();
    }

    function applySavedStudioTyres() {
      captureDevOrig();
      const vid = sim && sim.spec && sim.spec.id;
      if (!vid) return;
      const curVer = getCalibVersion(vid);
      let saved = null;
      try {
        const raw = localStorage.getItem(studioStorageKey(vid));
        if (raw) saved = JSON.parse(raw);
      } catch (_) {}
      // Prevent stale pre-update localStorage overrides from double-applying on top of new defaults
      if (saved && saved.calibrationVersion !== curVer) {
        try { localStorage.removeItem(studioStorageKey(vid)); } catch (_) {}
        saved = null;
      }
      const cfg = getCalibConfig(vid);
      if (!saved && cfg && cfg.settings) {
        // Apply authoritative calibration cleanly
        importStudioValues(JSON.stringify({ vehicleId: vid, calibrationVersion: curVer, settings: cfg.settings }), { skipSave: true });
        updateCalibrationStatus();
        return;
      }
      if (!saved || typeof saved !== "object") {
        updateCalibrationStatus();
        return;
      }
      const src = saved.settings && typeof saved.settings === "object" ? { ...saved, ...saved.settings } : saved;
      const parts = renderer.getCarParts ? renderer.getCarParts() : null;
      if (parts && parts.bodyTiltGroup) {
        if (Number.isFinite(src.y)) parts.bodyTiltGroup.position.y = src.y;
        if (Number.isFinite(src.z)) parts.bodyTiltGroup.position.z = src.z;
      }
      const xKeys = ["flx", "frx", "rlx", "rrx"];
      if (sim && sim.wheels) {
        for (let i = 0; i < 4; i++) {
          if (sim.wheels[i]) {
            sim.wheels[i].latOffsetM = Number.isFinite(src[xKeys[i]]) ? src[xKeys[i]] : 0;
          }
        }
      }
      if (Number.isFinite(src.t) && sim && sim.spec && sim.spec.chassis && sim.wheels) {
        sim.spec.chassis.trackFront = src.t;
        sim.spec.chassis.trackRear = Number.isFinite(saved.tRear)
          ? saved.tRear
          : ((devOrig ? devOrig.tRear : src.t) + (src.t - (devOrig ? devOrig.t : src.t)));
      }
      applyWheelLateralPositions();
      const zKeys = ["flz", "frz", "rlz", "rrz"];
      if (sim && sim.wheels) {
        for (let i = 0; i < 4; i++) {
          if (sim.wheels[i] && Number.isFinite(src[zKeys[i]])) {
            sim.wheels[i].mountX = -src[zKeys[i]];
          }
        }
      }
      const wKeys = ["flw", "frw", "rlw", "rrw"];
      if (sim && sim.wheels) {
        for (let i = 0; i < 4; i++) {
          if (sim.wheels[i]) {
            sim.wheels[i].widthScale = Number.isFinite(src[wKeys[i]]) ? src[wKeys[i]] : 1;
          }
        }
      }
      if (parts && parts.corners) {
        if (Number.isFinite(src.fy)) {
          if (parts.corners[0]) parts.corners[0].spinGroup.position.y = src.fy;
          if (parts.corners[1]) parts.corners[1].spinGroup.position.y = src.fy;
        }
        if (Number.isFinite(src.ry)) {
          if (parts.corners[2]) parts.corners[2].spinGroup.position.y = src.ry;
          if (parts.corners[3]) parts.corners[3].spinGroup.position.y = src.ry;
        }
        const fsVal = Number.isFinite(src.fs) ? src.fs : (parts.corners[0] ? parts.corners[0].spinGroup.scale.y : 1);
        const rsVal = Number.isFinite(src.rs) ? src.rs : (parts.corners[2] ? parts.corners[2].spinGroup.scale.y : 1);
        for (let i = 0; i < 4; i++) {
          if (!parts.corners[i]) continue;
          const s = i < 2 ? fsVal : rsVal;
          const wx = (sim && sim.wheels && sim.wheels[i] && Number.isFinite(sim.wheels[i].widthScale)) ? sim.wheels[i].widthScale : 1;
          parts.corners[i].spinGroup.scale.set(s * wx, s, s);
        }
      }
      updateCalibrationStatus();
    }

    function syncDevSliders() {
      captureDevOrig();
      const parts = renderer.getCarParts ? renderer.getCarParts() : null;
      const btg = parts && parts.bodyTiltGroup;
      const y = btg ? btg.position.y : 0.405;
      const z = btg ? btg.position.z : 0.0;
      const t = sim && sim.spec && sim.spec.chassis ? sim.spec.chassis.trackFront : 1.50;
      const tRear = sim && sim.spec && sim.spec.chassis ? sim.spec.chassis.trackRear : t;
      const flz = sim && sim.wheels && sim.wheels[0] ? -sim.wheels[0].mountX : -0.697;
      const frz = sim && sim.wheels && sim.wheels[1] ? -sim.wheels[1].mountX : -0.697;
      const rlz = sim && sim.wheels && sim.wheels[2] ? -sim.wheels[2].mountX : 0.786;
      const rrz = sim && sim.wheels && sim.wheels[3] ? -sim.wheels[3].mountX : 0.786;
      const fy = parts && parts.corners && parts.corners[0] ? parts.corners[0].spinGroup.position.y : 0;
      const ry = parts && parts.corners && parts.corners[2] ? parts.corners[2].spinGroup.position.y : 0;
      const fs = parts && parts.corners && parts.corners[0] ? parts.corners[0].spinGroup.scale.y : 1;
      const rs = parts && parts.corners && parts.corners[2] ? parts.corners[2].spinGroup.scale.y : 1;
      let riderY = 0;
      if (parts && parts.custom && parts.custom.getRiderHeightOffset) {
        riderY = parts.custom.getRiderHeightOffset();
      } else {
        try {
          const sry = localStorage.getItem("bharatdrive_bullet_rider_y_v2");
          if (sry !== null && sry !== "" && Number.isFinite(Number(sry))) riderY = Math.max(-0.25, Math.min(0.25, Number(sry)));
        } catch (_) {}
      }
      const isMoto = !!(sim && sim.spec && sim.spec.isMotorcycle);
      if (devRiderHeightRow) devRiderHeightRow.style.display = isMoto ? "" : "none";
      if (devMotoTyreRow) devMotoTyreRow.style.display = isMoto ? "" : "none";
      if (devSliderRiderY && devValRiderY) {
        devSliderRiderY.value = riderY.toFixed(3);
        devValRiderY.textContent = (riderY >= 0 ? "+" : "") + riderY.toFixed(3) + " m";
      }
      const bn = getActiveNeedlesObj(parts);
      const rpmNode = bn ? (bn.rpmHolder || bn.rpmPivot) : null;
      const spdNode = bn ? (bn.speedHolder || bn.speedPivot) : null;
      const rpmX = rpmNode ? rpmNode.position.x : 0.23950;
      const rpmY = rpmNode ? rpmNode.position.y : 0.05150;
      const spdX = spdNode ? spdNode.position.x : 0.41450;
      const spdY = spdNode ? spdNode.position.y : 0.05200;
      setSliderBounds(devSliderY, devOrig.y, 0.65, y);
      setSliderBounds(devSliderZ, devOrig.z, 0.80, z);
      setSliderBounds(devSliderT, devOrig.t, 0.70, t);
      setSliderBounds(devSliderFlz, devOrig.flz, 0.50, flz);
      setSliderBounds(devSliderRlz, devOrig.rlz, 0.50, rlz);
      setSliderBounds(devSliderRpmX, devOrig.rpmX, 0.25, rpmX);
      setSliderBounds(devSliderRpmY, devOrig.rpmY, 0.25, rpmY);
      setSliderBounds(devSliderSpdX, devOrig.spdX, 0.25, spdX);
      setSliderBounds(devSliderSpdY, devOrig.spdY, 0.25, spdY);
      const flw = sim && sim.wheels && sim.wheels[0] && Number.isFinite(sim.wheels[0].widthScale) ? sim.wheels[0].widthScale : 1;
      const frw = sim && sim.wheels && sim.wheels[1] && Number.isFinite(sim.wheels[1].widthScale) ? sim.wheels[1].widthScale : 1;
      const rlw = sim && sim.wheels && sim.wheels[2] && Number.isFinite(sim.wheels[2].widthScale) ? sim.wheels[2].widthScale : 1;
      const rrw = sim && sim.wheels && sim.wheels[3] && Number.isFinite(sim.wheels[3].widthScale) ? sim.wheels[3].widthScale : 1;
      if (devSliderFlw && devValFlw) { devSliderFlw.value = flw.toFixed(3); devValFlw.textContent = flw.toFixed(3) + "x"; }
      if (devSliderFrw && devValFrw) { devSliderFrw.value = frw.toFixed(3); devValFrw.textContent = frw.toFixed(3) + "x"; }
      if (devSliderRlw && devValRlw) { devSliderRlw.value = rlw.toFixed(3); devValRlw.textContent = rlw.toFixed(3) + "x"; }
      if (devSliderRrw && devValRrw) { devSliderRrw.value = rrw.toFixed(3); devValRrw.textContent = rrw.toFixed(3) + "x"; }
      const flx = sim && sim.wheels && sim.wheels[0] && Number.isFinite(sim.wheels[0].latOffsetM) ? sim.wheels[0].latOffsetM : 0;
      const frx = sim && sim.wheels && sim.wheels[1] && Number.isFinite(sim.wheels[1].latOffsetM) ? sim.wheels[1].latOffsetM : 0;
      const rlx = sim && sim.wheels && sim.wheels[2] && Number.isFinite(sim.wheels[2].latOffsetM) ? sim.wheels[2].latOffsetM : 0;
      const rrx = sim && sim.wheels && sim.wheels[3] && Number.isFinite(sim.wheels[3].latOffsetM) ? sim.wheels[3].latOffsetM : 0;
      const fmtLat = (v) => (v >= 0 ? "+" : "") + v.toFixed(3) + " m";
      if (devSliderFlx && devValFlx) { devSliderFlx.value = flx.toFixed(3); devValFlx.textContent = fmtLat(flx); }
      if (devSliderFrx && devValFrx) { devSliderFrx.value = frx.toFixed(3); devValFrx.textContent = fmtLat(frx); }
      if (devSliderRlx && devValRlx) { devSliderRlx.value = rlx.toFixed(3); devValRlx.textContent = fmtLat(rlx); }
      if (devSliderRrx && devValRrx) { devSliderRrx.value = rrx.toFixed(3); devValRrx.textContent = fmtLat(rrx); }
      if (devSliderY) { devSliderY.value = y; devValY.textContent = y.toFixed(3) + " m"; }
      if (devSliderZ) { devSliderZ.value = z; devValZ.textContent = z.toFixed(3) + " m"; }
      if (devSliderT) { devSliderT.value = t; devValT.textContent = t.toFixed(3) + " m"; }
      if (devSliderFy) { devSliderFy.value = fy; devValFy.textContent = fy.toFixed(3) + " m"; }
      if (devSliderFs) { devSliderFs.value = fs; devValFs.textContent = fs.toFixed(3) + "x"; }
      if (devSliderRy) { devSliderRy.value = ry; devValRy.textContent = ry.toFixed(3) + " m"; }
      if (devSliderRs) { devSliderRs.value = rs; devValRs.textContent = rs.toFixed(3) + "x"; }
      if (devSliderFlz && devValFlz) { devSliderFlz.value = flz.toFixed(3); devValFlz.textContent = flz.toFixed(3) + " m"; }
      if (devSliderRlz && devValRlz) { devSliderRlz.value = rlz.toFixed(3); devValRlz.textContent = rlz.toFixed(3) + " m"; }
      if (devSliderMotoFy && devValMotoFy) { devSliderMotoFy.value = fy.toFixed(3); devValMotoFy.textContent = fy.toFixed(3) + " m"; }
      if (devSliderMotoFx && devValMotoFx) { devSliderMotoFx.value = flx.toFixed(3); devValMotoFx.textContent = fmtLat(flx); }
      if (devSliderMotoRy && devValMotoRy) { devSliderMotoRy.value = ry.toFixed(3); devValMotoRy.textContent = ry.toFixed(3) + " m"; }
      if (devSliderMotoRx && devValMotoRx) { devSliderMotoRx.value = rlx.toFixed(3); devValMotoRx.textContent = fmtLat(rlx); }
      if (devSliderRpmX) { devSliderRpmX.value = rpmX; devValRpmX.textContent = rpmX.toFixed(4); }
      if (devSliderRpmY) { devSliderRpmY.value = rpmY; devValRpmY.textContent = rpmY.toFixed(4); }
      if (devSliderSpdX) { devSliderSpdX.value = spdX; devValSpdX.textContent = spdX.toFixed(4); }
      if (devSliderSpdY) { devSliderSpdY.value = spdY; devValSpdY.textContent = spdY.toFixed(4); }
    }
    if (btnDevStudio && devPanel) {
      btnDevStudio.addEventListener("click", () => {
        const opening = devPanel.classList.contains("hidden");
        devPanel.classList.toggle("hidden", !opening);
        if (opening) syncDevSliders();
        btnDevStudio.blur();
      });
    }
    if (btnDevClose && devPanel) btnDevClose.addEventListener("click", () => devPanel.classList.add("hidden"));
    if (devPanel) {
      const devHead = devPanel.querySelector(".dev-studio-head");
      if (devHead) {
        let dragging = false, startX = 0, startY = 0, origL = 16, origT = 72;
        devHead.addEventListener("pointerdown", (e) => {
          if (e.target && e.target.closest("button")) return;
          dragging = true;
          const r = devPanel.getBoundingClientRect();
          origL = r.left;
          origT = r.top;
          startX = e.clientX;
          startY = e.clientY;
          devPanel.style.left = origL + "px";
          devPanel.style.top = origT + "px";
          devPanel.style.transform = "none";
          if (devHead.setPointerCapture) devHead.setPointerCapture(e.pointerId);
          e.preventDefault();
        });
        window.addEventListener("pointermove", (e) => {
          if (!dragging) return;
          const maxL = Math.max(8, window.innerWidth - devPanel.offsetWidth - 8);
          const maxT = Math.max(8, window.innerHeight - 60);
          const nx = Math.min(maxL, Math.max(8, origL + (e.clientX - startX)));
          const ny = Math.min(maxT, Math.max(8, origT + (e.clientY - startY)));
          devPanel.style.left = nx + "px";
          devPanel.style.top = ny + "px";
        });
        window.addEventListener("pointerup", () => { dragging = false; });
        window.addEventListener("pointercancel", () => { dragging = false; });
      }
    }
    if (devSliderY) {
      devSliderY.addEventListener("input", () => {
        const v = Number(devSliderY.value);
        devValY.textContent = v.toFixed(3) + " m";
        const parts = renderer.getCarParts && renderer.getCarParts();
        if (parts && parts.bodyTiltGroup) parts.bodyTiltGroup.position.y = v;
        saveStudioTyres();
      });
    }
    if (devSliderZ) {
      devSliderZ.addEventListener("input", () => {
        const v = Number(devSliderZ.value);
        devValZ.textContent = v.toFixed(3) + " m";
        const parts = renderer.getCarParts && renderer.getCarParts();
        if (parts && parts.bodyTiltGroup) parts.bodyTiltGroup.position.z = v;
        saveStudioTyres();
      });
    }
    if (devSliderT) {
      devSliderT.addEventListener("input", () => {
        const v = Number(devSliderT.value);
        devValT.textContent = v.toFixed(3) + " m";
        if (sim && sim.spec && sim.spec.chassis && sim.wheels) {
          sim.spec.chassis.trackFront = v;
          sim.spec.chassis.trackRear = (devOrig ? devOrig.tRear : v) + (v - (devOrig ? devOrig.t : v));
          applyWheelLateralPositions();
        }
        saveStudioTyres();
      });
    }
    const wireWheelLatSlider = (slider, valEl, idx) => {
      if (!slider) return;
      slider.addEventListener("input", () => {
        const v = Number(slider.value);
        if (valEl) valEl.textContent = (v >= 0 ? "+" : "") + v.toFixed(3) + " m";
        if (sim && sim.wheels && sim.wheels[idx]) {
          sim.wheels[idx].latOffsetM = v;
          applyWheelLateralPositions();
        }
        saveStudioTyres();
      });
    };
    wireWheelLatSlider(devSliderFlx, devValFlx, 0);
    wireWheelLatSlider(devSliderFrx, devValFrx, 1);
    wireWheelLatSlider(devSliderRlx, devValRlx, 2);
    wireWheelLatSlider(devSliderRrx, devValRrx, 3);
    const wireWheelWidthSlider = (slider, valEl, idx) => {
      if (!slider) return;
      slider.addEventListener("input", () => {
        const v = Number(slider.value);
        if (valEl) valEl.textContent = v.toFixed(3) + "x";
        if (sim && sim.wheels && sim.wheels[idx]) {
          sim.wheels[idx].widthScale = v;
        }
        const parts = renderer.getCarParts && renderer.getCarParts();
        if (parts && parts.corners && parts.corners[idx]) {
          const sg = parts.corners[idx].spinGroup;
          const s = sg.scale.y || 1;
          sg.scale.set(s * v, s, s);
        }
        saveStudioTyres();
      });
    };
    wireWheelWidthSlider(devSliderFlw, devValFlw, 0);
    wireWheelWidthSlider(devSliderFrw, devValFrw, 1);
    wireWheelWidthSlider(devSliderRlw, devValRlw, 2);
    wireWheelWidthSlider(devSliderRrw, devValRrw, 3);
    const wireAxleY = (slider, valEl, i0, i1) => {
      if (!slider) return;
      slider.addEventListener("input", () => {
        const v = Number(slider.value);
        if (valEl) valEl.textContent = v.toFixed(3) + " m";
        const parts = renderer.getCarParts && renderer.getCarParts();
        if (parts && parts.corners) {
          if (parts.corners[i0]) parts.corners[i0].spinGroup.position.y = v;
          if (parts.corners[i1]) parts.corners[i1].spinGroup.position.y = v;
        }
        saveStudioTyres();
      });
    };
    const wireAxleScale = (slider, valEl, i0, i1) => {
      if (!slider) return;
      slider.addEventListener("input", () => {
        const v = Number(slider.value);
        if (valEl) valEl.textContent = v.toFixed(3) + "x";
        const parts = renderer.getCarParts && renderer.getCarParts();
        if (parts && parts.corners) {
          for (const idx of [i0, i1]) {
            if (parts.corners[idx]) {
              const wx = (sim && sim.wheels && sim.wheels[idx] && Number.isFinite(sim.wheels[idx].widthScale)) ? sim.wheels[idx].widthScale : 1;
              parts.corners[idx].spinGroup.scale.set(v * wx, v, v);
            }
          }
        }
        saveStudioTyres();
      });
    };
    wireAxleY(devSliderFy, devValFy, 0, 1);
    wireAxleScale(devSliderFs, devValFs, 0, 1);
    wireAxleY(devSliderRy, devValRy, 2, 3);
    wireAxleScale(devSliderRs, devValRs, 2, 3);
    const wireWheelForeAft = (slider, valEl, idx) => {
      if (!slider) return;
      slider.addEventListener("input", () => {
        const v = Number(slider.value);
        if (valEl) valEl.textContent = v.toFixed(3) + " m";
        if (sim && sim.wheels && sim.wheels[idx]) {
          sim.wheels[idx].mountX = -v;
        }
        saveStudioTyres();
      });
    };
    wireWheelForeAft(devSliderFlz, devValFlz, 0);
    wireWheelForeAft(devSliderRlz, devValRlz, 2);
    const wireMirror = (mirrorSlider, mirrorVal, targetSlider, fmt) => {
      if (!mirrorSlider || !targetSlider) return;
      mirrorSlider.addEventListener("input", () => {
        targetSlider.value = mirrorSlider.value;
        targetSlider.dispatchEvent(new Event("input"));
        if (mirrorVal) mirrorVal.textContent = fmt(Number(mirrorSlider.value));
      });
    };
    wireMirror(devSliderMotoFy, devValMotoFy, devSliderFy, (v) => v.toFixed(3) + " m");
    wireMirror(devSliderMotoFx, devValMotoFx, devSliderFlx, (v) => (v >= 0 ? "+" : "") + v.toFixed(3) + " m");
    wireMirror(devSliderMotoRy, devValMotoRy, devSliderRy, (v) => v.toFixed(3) + " m");
    wireMirror(devSliderMotoRx, devValMotoRx, devSliderRlx, (v) => (v >= 0 ? "+" : "") + v.toFixed(3) + " m");
    if (devSliderRiderY) {
      devSliderRiderY.addEventListener("input", () => {
        const requested = Math.max(-0.25, Math.min(0.25, Number(devSliderRiderY.value) || 0));
        const parts = renderer.getCarParts && renderer.getCarParts();
        let applied = requested;
        if (parts && parts.custom && parts.custom.setRiderHeightOffset) {
          applied = parts.custom.setRiderHeightOffset(requested);
        } else {
          try { localStorage.setItem("bharatdrive_bullet_rider_y_v2", requested.toFixed(3)); } catch (_) {}
        }
        devSliderRiderY.value = applied.toFixed(3);
        if (devValRiderY) devValRiderY.textContent = (applied >= 0 ? "+" : "") + applied.toFixed(3) + " m";
      });
    }
    if (btnDevRiderReset && devSliderRiderY) {
      btnDevRiderReset.addEventListener("click", () => {
        devSliderRiderY.value = "0.000";
        devSliderRiderY.dispatchEvent(new Event("input"));
      });
    }
    window.addEventListener("bharatdrive:rider-ready", () => {
      if (devPanel && !devPanel.classList.contains("hidden")) syncDevSliders();
    });
    const dialSlopeZ = 0.3144 / 0.9493;
    const wireNeedleSlider = (slider, valEl, key, fallbackKey, axis) => {
      if (!slider) return;
      slider.addEventListener("input", () => {
        const v = Number(slider.value);
        if (valEl) valEl.textContent = v.toFixed(4);
        const parts = renderer.getCarParts && renderer.getCarParts();
        const bn = getActiveNeedlesObj(parts);
        const holder = bn && (bn[key] || bn[fallbackKey]);
        if (!holder) return;
        if (axis === "x") holder.position.x = v;
        else {
          holder.position.y = v;
          if (devOrig) {
            const y0 = key === "rpmHolder" ? devOrig.rpmY : devOrig.spdY;
            const z0 = key === "rpmHolder" ? devOrig.rpmZ : devOrig.spdZ;
            holder.position.z = z0 - (v - y0) * dialSlopeZ;
          }
        }
      });
    };
    wireNeedleSlider(devSliderRpmX, devValRpmX, "rpmHolder", "rpmPivot", "x");
    wireNeedleSlider(devSliderRpmY, devValRpmY, "rpmHolder", "rpmPivot", "y");
    wireNeedleSlider(devSliderSpdX, devValSpdX, "speedHolder", "speedPivot", "x");
    wireNeedleSlider(devSliderSpdY, devValSpdY, "speedHolder", "speedPivot", "y");
    function getStudioControlsRegistry() {
      if (!devPanel) return [];
      const inputs = devPanel.querySelectorAll("input[type='range'], input[type='number'], select");
      const list = [];
      for (const el of inputs) {
        if (!el.id || el.dataset.studioMirror) continue;
        const key = el.id.replace(/^dev-slider-/, "");
        const num = Number(el.value);
        list.push({
          id: el.id,
          key,
          el,
          value: Number.isFinite(num) ? num : el.value,
          raw: el.value,
        });
      }
      return list;
    }

    function exportStudioValues() {
      const reg = getStudioControlsRegistry();
      const map = {};
      for (const item of reg) map[item.key] = item.value;
      const parts = renderer.getCarParts && renderer.getCarParts();
      const bn = getActiveNeedlesObj(parts);
      const rpmNode = bn ? (bn.rpmHolder || bn.rpmPivot) : null;
      const spdNode = bn ? (bn.speedHolder || bn.speedPivot) : null;
      const rZ = rpmNode ? rpmNode.position.z : -0.59857;
      const sZ = spdNode ? spdNode.position.z : -0.59838;
      const n = (k, fb = 0) => (Number.isFinite(map[k]) ? map[k] : fb);
      const fmtSigned = (v, d = 3) => (v >= 0 ? "+" : "") + v.toFixed(d);
      const riderTxt = (sim && sim.spec && sim.spec.isMotorcycle && Number.isFinite(map["rider-y"]))
        ? ` | RiderY=${n("rider-y").toFixed(3)}` : "";
      const vid = (sim && sim.spec && sim.spec.id) || "unknown";
      const ver = getCalibVersion(vid);
      const payload = { vehicleId: vid, calibrationVersion: ver, settings: map };
      const summary = [
        `Y=${n("y").toFixed(3)}, Z=${n("z").toFixed(3)}, Track=${n("t").toFixed(3)}`,
        `InOut=(FL:${fmtSigned(n("flx"))}, FR:${fmtSigned(n("frx"))}, RL:${fmtSigned(n("rlx"))}, RR:${fmtSigned(n("rrx"))})`,
        `Width=(FL:${n("flw", 1).toFixed(3)}, FR:${n("frw", 1).toFixed(3)}, RL:${n("rlw", 1).toFixed(3)}, RR:${n("rrw", 1).toFixed(3)})`,
        `Front=(Y:${n("fy").toFixed(3)}, S:${n("fs", 1).toFixed(3)})`,
        `Rear=(Y:${n("ry").toFixed(3)}, S:${n("rs", 1).toFixed(3)})${riderTxt}`,
        `RPM=(${n("rpm-x").toFixed(5)}, ${n("rpm-y").toFixed(5)}, ${rZ.toFixed(5)})`,
        `SPD=(${n("spd-x").toFixed(5)}, ${n("spd-y").toFixed(5)}, ${sZ.toFixed(5)})`,
        `STUDIO_JSON=${JSON.stringify(payload)}`,
      ].join(" | ");
      return summary;
    }

    function importStudioValues(rawText, opts) {
      if (!rawText || typeof rawText !== "string") return { applied: 0, keys: [] };
      const reg = getStudioControlsRegistry();
      const byKey = new Map(reg.map((item) => [item.key, item]));
      const values = {};
      const skipSave = !!(opts && opts.skipSave);

      // 1. Prefer exact STUDIO_JSON (or raw JSON) payload if present
      const jsonMatch = rawText.match(/STUDIO_JSON\s*=\s*(\{[\s\S]*\})/) || (rawText.trim().startsWith("{") ? [null, rawText.trim()] : null);
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[1]);
          const srcObj = (parsed && parsed.settings && typeof parsed.settings === "object") ? parsed.settings : parsed;
          if (srcObj && typeof srcObj === "object") {
            for (const [k, v] of Object.entries(srcObj)) {
              if (Number.isFinite(Number(v))) values[k] = Number(v);
            }
          }
        } catch (_) {}
      } else {
        // 2. Backward-compatible fallback parser for legacy text format
        const grab = (re) => {
          const m = rawText.match(re);
          return m ? Number(m[1]) : NaN;
        };
        const mapNums = {
          y: grab(/\bY\s*=\s*(-?\d+(?:\.\d+)?)/),
          z: grab(/\bZ\s*=\s*(-?\d+(?:\.\d+)?)/),
          t: grab(/\bTrack\s*=\s*(-?\d+(?:\.\d+)?)/),
          "rider-y": grab(/\bRiderY\s*=\s*(-?\d+(?:\.\d+)?)/),
        };
        const ioM = rawText.match(/InOut\s*=\s*\(([^)]+)\)/);
        if (ioM) {
          for (const [k, lbl] of [["flx", "FL"], ["frx", "FR"], ["rlx", "RL"], ["rrx", "RR"]]) {
            const m = ioM[1].match(new RegExp(lbl + "\\s*:\\s*([+-]?\\d+(?:\\.\\d+)?)"));
            if (m) mapNums[k] = Number(m[1]);
          }
        }
        const wM = rawText.match(/Width\s*=\s*\(([^)]+)\)/);
        if (wM) {
          for (const [k, lbl] of [["flw", "FL"], ["frw", "FR"], ["rlw", "RL"], ["rrw", "RR"]]) {
            const m = wM[1].match(new RegExp(lbl + "\\s*:\\s*([+-]?\\d+(?:\\.\\d+)?)"));
            if (m) mapNums[k] = Number(m[1]);
          }
        }
        const fM = rawText.match(/Front\s*=\s*\(\s*Y\s*:\s*([+-]?\d+(?:\.\d+)?)\s*,\s*S\s*:\s*([+-]?\d+(?:\.\d+)?)/);
        if (fM) { mapNums.fy = Number(fM[1]); mapNums.fs = Number(fM[2]); }
        const rM = rawText.match(/Rear\s*=\s*\(\s*Y\s*:\s*([+-]?\d+(?:\.\d+)?)\s*,\s*S\s*:\s*([+-]?\d+(?:\.\d+)?)/);
        if (rM) { mapNums.ry = Number(rM[1]); mapNums.rs = Number(rM[2]); }
        const rpmM = rawText.match(/RPM\s*=\s*\(\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)/);
        if (rpmM) { mapNums["rpm-x"] = Number(rpmM[1]); mapNums["rpm-y"] = Number(rpmM[2]); }
        const spdM = rawText.match(/SPD\s*=\s*\(\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)/);
        if (spdM) { mapNums["spd-x"] = Number(spdM[1]); mapNums["spd-y"] = Number(spdM[2]); }
        for (const [k, v] of Object.entries(mapNums)) {
          if (Number.isFinite(v)) values[k] = v;
        }
      }

      const appliedKeys = [];
      for (const [k, val] of Object.entries(values)) {
        const item = byKey.get(k);
        if (!item) continue;
        const el = item.el;
        if (el.min !== "" && val < Number(el.min)) el.min = String(val);
        if (el.max !== "" && val > Number(el.max)) el.max = String(val);
        el.value = String(val);
        el.dispatchEvent(new Event("input"));
        appliedKeys.push(k);
      }
      if (skipSave) {
        const vid = sim && sim.spec && sim.spec.id;
        try { localStorage.removeItem(studioStorageKey(vid)); } catch (_) {}
      }
      updateCalibrationStatus();
      return { applied: appliedKeys.length, keys: appliedKeys };
    }

    if (btnDevRestore) {
      btnDevRestore.addEventListener("click", () => {
        applySavedStudioTyres();
        syncDevSliders();
        updateCalibrationStatus();
        btnDevRestore.textContent = "RESTORED!";
        setTimeout(() => { btnDevRestore.textContent = "RESTORE SAVED"; }, 1200);
      });
    }

    if (btnDevCopy) {
      btnDevCopy.addEventListener("click", () => {
        const txt = exportStudioValues();
        btnDevCopy.dataset.lastCopied = txt;
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(() => {});
        btnDevCopy.textContent = "COPIED!";
        setTimeout(() => { btnDevCopy.textContent = "COPY VALUES"; }, 1200);
      });
    }
    if (btnDevImport) {
      btnDevImport.addEventListener("click", async () => {
        let txt = "";
        try {
          if (navigator.clipboard && navigator.clipboard.readText) {
            txt = await navigator.clipboard.readText();
          }
        } catch (_) {}
        if (!txt) {
          txt = window.prompt("Paste copied Developer Studio values:") || "";
        }
        const res = importStudioValues(txt);
        btnDevImport.textContent = res.applied > 0 ? `RESTORED (${res.applied})` : "NO VALUES";
        setTimeout(() => { btnDevImport.textContent = "PASTE / IMPORT"; }, 1400);
      });
    }
    if (btnDevReset) {
      btnDevReset.addEventListener("click", () => {
        if (!devOrig) return;
        try { localStorage.removeItem(studioStorageKey(sim && sim.spec && sim.spec.id)); } catch (_) {}
        if (devSliderFlx) { devSliderFlx.value = "0.000"; devSliderFlx.dispatchEvent(new Event("input")); }
        if (devSliderFrx) { devSliderFrx.value = "0.000"; devSliderFrx.dispatchEvent(new Event("input")); }
        if (devSliderRlx) { devSliderRlx.value = "0.000"; devSliderRlx.dispatchEvent(new Event("input")); }
        if (devSliderRrx) { devSliderRrx.value = "0.000"; devSliderRrx.dispatchEvent(new Event("input")); }
        if (devSliderFlw) { devSliderFlw.value = "1.000"; devSliderFlw.dispatchEvent(new Event("input")); }
        if (devSliderFrw) { devSliderFrw.value = "1.000"; devSliderFrw.dispatchEvent(new Event("input")); }
        if (devSliderRlw) { devSliderRlw.value = "1.000"; devSliderRlw.dispatchEvent(new Event("input")); }
        if (devSliderRrw) { devSliderRrw.value = "1.000"; devSliderRrw.dispatchEvent(new Event("input")); }
        devSliderY.value = devOrig.y; devSliderY.dispatchEvent(new Event("input"));
        devSliderZ.value = devOrig.z; devSliderZ.dispatchEvent(new Event("input"));
        devSliderT.value = devOrig.t; devSliderT.dispatchEvent(new Event("input"));
        if (devSliderFy) { devSliderFy.value = devOrig.fy; devSliderFy.dispatchEvent(new Event("input")); }
        if (devSliderFs) { devSliderFs.value = devOrig.fs; devSliderFs.dispatchEvent(new Event("input")); }
        if (devSliderRy) { devSliderRy.value = devOrig.ry; devSliderRy.dispatchEvent(new Event("input")); }
        if (devSliderRs) { devSliderRs.value = devOrig.rs; devSliderRs.dispatchEvent(new Event("input")); }
        if (devSliderFlz && devOrig.flz !== undefined) { devSliderFlz.value = devOrig.flz; devSliderFlz.dispatchEvent(new Event("input")); }
        if (devSliderRlz && devOrig.rlz !== undefined) { devSliderRlz.value = devOrig.rlz; devSliderRlz.dispatchEvent(new Event("input")); }
        if (devSliderRiderY && sim && sim.spec && sim.spec.isMotorcycle) { devSliderRiderY.value = "0.000"; devSliderRiderY.dispatchEvent(new Event("input")); }
        if (devSliderRpmX) { devSliderRpmX.value = devOrig.rpmX; devSliderRpmX.dispatchEvent(new Event("input")); }
        if (devSliderRpmY) { devSliderRpmY.value = devOrig.rpmY; devSliderRpmY.dispatchEvent(new Event("input")); }
        if (devSliderSpdX) { devSliderSpdX.value = devOrig.spdX; devSliderSpdX.dispatchEvent(new Event("input")); }
        if (devSliderSpdY) { devSliderSpdY.value = devOrig.spdY; devSliderSpdY.dispatchEvent(new Event("input")); }
        try { localStorage.removeItem(studioStorageKey(sim && sim.spec && sim.spec.id)); } catch (_) {}
      });
    }
    const initParts = renderer.getCarParts ? renderer.getCarParts() : null;
    if (initParts && typeof initParts.readyPromise === "function") {
      initParts.readyPromise().then(() => { devOrig = null; applySavedStudioTyres(); syncDevSliders(); }).catch(() => {});
    } else {
      devOrig = null; applySavedStudioTyres(); syncDevSliders();
    }
    /* ─────────────────────────────────────────────────────────────── */

    const vehicleModifyState = {};
    function selectVehicle(vehicleId, opts) {
      if (!ApexSim.VEHICLES[vehicleId]) return;
      const previewOnly = !!(opts && opts.previewOnly);
      if (!previewOnly && ApexSim.VehicleShop && !ApexSim.VehicleShop.isOwnedForDriving(vehicleId)) {
        if (typeof ApexSim.VehicleShop.openShop === "function") {
          ApexSim.VehicleShop.openShop();
        }
        return;
      }
      if (!previewOnly && ApexSim.VehicleShop && ApexSim.VehicleShop.clearPreviewFlag) {
        ApexSim.VehicleShop.clearPreviewFlag();
      }
      if (ApexSim.VehicleShop && ApexSim.VehicleShop.updateGarageActionButton) {
        ApexSim.VehicleShop.updateGarageActionButton(vehicleId);
      }
      if (cinematicActive) toggleCinematic(true);
      const prevPos = { ...sim.pos };
      const prevQuat = { ...sim.quat };
      const prevZone = sim.zoneId;
      const prevToll = sim.toll;
      const prevRoad = sim.roadCondition;
      const prevLight = { ...sim.lighting };

      currentVehicleId = vehicleId;
      sim = ApexSim.Physics.createSimState(vehicleId, prevZone);
      const g = ApexSim.Track.getGroundSample(prevPos.x, prevPos.y, prevPos.z);
      sim.pos = { x: prevPos.x, y: prevPos.y, z: g.z + sim.derived.cgH };
      sim.prevPos = { ...sim.pos };
      sim.renderPos = { ...sim.pos };
      sim.quat = prevQuat;
      sim.prevQuat = { ...prevQuat };
      sim.renderQuat = { ...prevQuat };
      if (prevToll) sim.toll = prevToll;
      sim.roadCondition = prevRoad || "dry";
      sim.lighting = prevLight;
      sim.infotainmentPage = "map";

      const savedMod = vehicleModifyState[vehicleId];
      if (savedMod) {
        ApexSim.Physics.applySetupToSpec(sim, savedMod);
      }

      renderer.rebuildCar(sim.spec, sim);
      renderer.applyCustomization(sim.setup, sim);
      const newParts = renderer.getCarParts ? renderer.getCarParts() : null;
      if (newParts && typeof newParts.readyPromise === "function") {
        newParts.readyPromise().then(() => {
          if (vehicleModifyState[vehicleId]) {
            renderer.applyCustomization(sim.setup, sim);
          }
          devOrig = null;
          applySavedStudioTyres();
          syncDevSliders();
        }).catch(() => {});
      } else {
        devOrig = null;
        applySavedStudioTyres();
        syncDevSliders();
      }
      ui.renderVehicleCatalog(vehicleId);
      ui.buildSetupControls(sim);
      ui.syncSeatControls();
      refreshHUD();
    }

    const audioVolPrefs = {
      master: 1.0,
      engine: 1.0,
      sfx: 1.0,
      radio: radio && radio.getState ? radio.getState().volume : 0.7,
    };
    try {
      const savedVols = JSON.parse(global.localStorage.getItem("bharatdrive_audio_vols_v1") || "null");
      if (savedVols && typeof savedVols === "object") {
        if (savedVols.master !== undefined) audioVolPrefs.master = M.clamp(Number(savedVols.master), 0, 1);
        if (savedVols.engine !== undefined) audioVolPrefs.engine = M.clamp(Number(savedVols.engine), 0, 1);
        if (savedVols.sfx !== undefined) audioVolPrefs.sfx = M.clamp(Number(savedVols.sfx), 0, 1);
        if (savedVols.radio !== undefined) audioVolPrefs.radio = M.clamp(Number(savedVols.radio), 0, 1);
      }
    } catch (_) {}
    audio.setVolumes({ master: audioVolPrefs.master, engine: audioVolPrefs.engine, sfx: audioVolPrefs.sfx });
    if (radio) radio.setVolume(audioVolPrefs.radio * audioVolPrefs.master);

    let _garageMutedAudio = false;
    function clearAllDrivingInputs() {
      for (const k of Object.keys(keys)) {
        delete keys[k];
      }
      if (typeof touchState === "object" && touchState) {
        touchState.throttle = false;
        touchState.brake = false;
        touchState.left = false;
        touchState.right = false;
        touchState.handbrake = false;
        touchState.horn = false;
        touchState.wheelHorn = false;
        touchState.wheelSteer = 0;
      }
      gpPrevUp = false;
      gpPrevDown = false;
      if (sim && sim.controls) {
        sim.controls.throttle = 0;
        sim.controls.brake = 0;
        sim.controls.steer = 0;
        sim.controls.handbrake = 0;
        sim.controls.clutch = 0;
        sim.controls.horn = false;
        sim.controls.wheelHorn = false;
        if ("rawThrottle" in sim.controls) sim.controls.rawThrottle = 0;
        if ("rawBrake" in sim.controls) sim.controls.rawBrake = 0;
        if ("rawSteer" in sim.controls) sim.controls.rawSteer = 0;
        if ("targetSteer" in sim.controls) sim.controls.targetSteer = 0;
      }
    }

    function haltVehicleForGarage(resetToHouse) {
      clearAllDrivingInputs();
      if (sim) {
        if (resetToHouse) {
          currentZoneId = "house";
          if (ui && ui.els && ui.els.zoneSelect) ui.els.zoneSelect.value = "house";
          ApexSim.Physics.resetToZone(sim, "house");
        }
        sim.vel = M.vec3(0, 0, 0);
        sim.omegaBody = M.vec3(0, 0, 0);
        sim.accelBody = M.vec3(0, 0, 0);
        sim.speedKmh = 0;
        sim.speedMs = 0;
        sim.bodySteerRad = 0;
        sim.rackAngleRad = 0;
        sim.motoLeanRad = 0;
        if (sim.wheels) {
          for (let i = 0; i < sim.wheels.length; i++) {
            const w = sim.wheels[i];
            if (!w) continue;
            w.omega = 0;
            w.steerAngle = 0;
            w.renderSteerAngle = 0;
          }
        }
        if (sim.lighting) {
          sim.lighting.policeStrobe = false;
          sim.lighting.policeSiren = false;
        }
      }
      if (audio && typeof audio.setMuted === "function") {
        audio.setMuted(true);
        _garageMutedAudio = true;
      }
    }

    const ui = ApexSim.UI.createUI({
      onStartDriving() {
        audio.init();
        if (_garageMutedAudio && audio && typeof audio.setMuted === "function") {
          audio.setMuted(false);
          _garageMutedAudio = false;
        }
        clearAllDrivingInputs();
        if (ApexSim.VehicleShop && !ApexSim.VehicleShop.isOwnedForDriving(currentVehicleId)) {
          selectVehicle(ApexSim.VehicleShop.FREE_VEHICLE_ID || "scorpio_n_z8l_4wd");
        }
        if (ApexSim.BGM) ApexSim.BGM.enterDrivingGameplay();
        document.body.classList.remove("showroom-active");
        if (renderer.setShowroomMode) renderer.setShowroomMode(false);
        refreshHUD();
      },
      onEnterGarage() {
        if (ApexSim.BGM) ApexSim.BGM.enterMenuContext();
        haltVehicleForGarage(false);
        document.body.classList.add("showroom-active");
        if (renderer.setShowroomMode) renderer.setShowroomMode(false);
      },
      onReturnHome() {
        if (ApexSim.BGM) ApexSim.BGM.enterMenuContext();
        if (cinematicActive) toggleCinematic(true);
        haltVehicleForGarage(true);
        document.body.classList.add("showroom-active");
        if (renderer.setShowroomMode) renderer.setShowroomMode(false);
      },
      onSelectVehicle(vehicleId) {
        sim.lighting.policeStrobe = false;
        sim.lighting.policeSiren = false;
        const owned = !ApexSim.VehicleShop || ApexSim.VehicleShop.isOwnedForDriving(vehicleId);
        selectVehicle(vehicleId, { previewOnly: !owned });
        if (ApexSim.VehicleShop && ApexSim.VehicleShop.updateGarageActionButton) {
          ApexSim.VehicleShop.updateGarageActionButton(vehicleId);
        }
      },
      onZoneChange(zid) {
        currentZoneId = zid;
        ui.els.zoneSelect.value = zid;
        try { global.localStorage.setItem("bharatdrive_zone", zid); } catch (_) {}
        ApexSim.Physics.resetToZone(sim, zid);
        refreshHUD();
      },
      onTeleportPoint(ix, iy) {
        let tx = ix;
        let ty = iy;
        let tyaw = 0;
        const exp = ApexSim.Track.sampleExpressway(ix, iy);
        if (exp && exp.sDist !== undefined && Math.abs(exp.signedLat) <= 800) {
          const pt = ApexSim.Track.getPointAtS(exp.sDist);
          // Snap onto our left-hand eastbound carriageway (+8.5m lateral, matching dir=+1 traffic & left-side shops)
          tx = pt.x + pt.nx * 8.5;
          ty = pt.y + pt.ny * 8.5;
          tyaw = pt.yaw;
        }
        const g = ApexSim.Track.getGroundSample(tx, ty);
        sim.pos = M.vec3(tx, ty, g.z + sim.derived.cgH);
        sim.prevPos = { ...sim.pos };
        sim.renderPos = { ...sim.pos };
        sim.vel = M.vec3(0, 0, 0);
        sim.omegaBody = M.vec3(0, 0, 0);
        sim.quat = M.quatFromEulerZYX(tyaw, 0, 0);
        sim.prevQuat = { ...sim.quat };
        sim.renderQuat = { ...sim.quat };
        if (sim.wheels) {
          for (let wi = 0; wi < sim.wheels.length; wi++) {
            const w = sim.wheels[wi];
            w.u = 0;
            w.renderU = 0;
            w.uDot = 0;
            w.steerAngle = 0;
            w.renderSteerAngle = 0;
          }
        }
        sim.motoLeanRad = 0;
      },
      onCycleCamera() {
        renderer.cycleCamera();
        syncCinematicUI();
        refreshHUD();
      },
      onToggleXRay() {
        xRay = !xRay;
        renderer.setXRay(xRay);
        ui.els.btnXray.classList.toggle("active", xRay);
      },
      onTogglePause() {
        sim.paused = !sim.paused;
        refreshHUD();
      },
      onReset() {
        ApexSim.Physics.resetToZone(sim, currentZoneId);
        refreshHUD();
      },
      onResetTiming() {
        sim.timing = ApexSim.Physics.createSimState(currentVehicleId, currentZoneId).timing;
        refreshHUD();
      },
      onTransferMode(mode) {
        ApexSim.Physics.setTransferMode(sim, mode);
        if (mode === "2H") {
          sim.drivetrain.diffLockFront = false;
          sim.drivetrain.diffLockCenter = false;
        }
        refreshHUD();
      },
      onTerrainMode(mode) {
        ApexSim.Physics.setTerrainMode(sim, mode);
        refreshHUD();
      },
      onCycleTerrainMode() {
        const order = ["normal", "snow", "mud", "sand"];
        const next = order[(order.indexOf(sim.drivetrain.terrainMode) + 1) % order.length];
        ApexSim.Physics.setTerrainMode(sim, next);
        refreshHUD();
      },
      onToggleCruise() {
        ApexSim.Physics.toggleCruiseControl(sim);
        refreshHUD();
      },
      onGearboxMode(mode) {
        ApexSim.Physics.setGearboxMode(sim, mode);
        ui.buildSetupControls(sim);
        refreshHUD();
      },
      onShiftUp() {
        ApexSim.Physics.shiftUp(sim);
        refreshHUD();
      },
      onShiftDown() {
        ApexSim.Physics.shiftDown(sim);
        refreshHUD();
      },
      onShiftNeutral() {
        ApexSim.Physics.shiftNeutral(sim);
        refreshHUD();
      },
      onSelectGear(g) {
        ApexSim.Physics.selectGear(sim, g);
        refreshHUD();
      },
      onToggleDiff(which) {
        const drv = sim.drivetrain;
        const cur = which === "front" ? drv.diffLockFront : which === "rear" ? drv.diffLockRear : drv.diffLockCenter;
        ApexSim.Physics.setDiffLock(sim, which, !cur);
        refreshHUD();
      },
      onToggleAllLockers() {
        const drv = sim.drivetrain;
        const lock = !(drv.diffLockRear && (drv.diffLockFront || drv.transferMode === "2H"));
        ApexSim.Physics.setDiffLock(sim, "rear", lock);
        ApexSim.Physics.setDiffLock(sim, "front", lock);
        ApexSim.Physics.setDiffLock(sim, "center", lock);
        refreshHUD();
      },
      onToggleEngine() {
        ApexSim.Physics.toggleEngine(sim);
        refreshHUD();
      },
      onCycleEcoSportMode() {
        ApexSim.Physics.cycleDriveMode(sim);
        refreshHUD();
      },
      onCycleLights() {
        if (sim.spec.id === "mahindra_scorpio_s11" || sim.spec.id === "mahindra_bolero" || sim.spec.id === "toyota_innova" || sim.spec.id === "ford_endeavour" || sim.spec.id === "maruti_baleno") {
          sim.lighting.policeStrobe = !sim.lighting.policeStrobe;
          sim.lighting.headlights = 0;
        } else {
          sim.lighting.headlights = (sim.lighting.headlights + 1) % 3;
        }
        refreshHUD();
      },
      onToggleDrl() {
        sim.lighting.drl = sim.lighting.drl === false;
        refreshHUD();
      },
      onToggleFog() {
        sim.lighting.fog = !sim.lighting.fog;
        refreshHUD();
      },
      onToggleGrilleFlasher() {
        sim.lighting.policeStrobe = !sim.lighting.policeStrobe;
        refreshHUD();
      },
      onToggleInd(side) {
        if (side === "left") {
          sim.lighting.leftIndicator = !sim.lighting.leftIndicator;
          if (sim.lighting.leftIndicator) sim.lighting.rightIndicator = false;
        } else {
          sim.lighting.rightIndicator = !sim.lighting.rightIndicator;
          if (sim.lighting.rightIndicator) sim.lighting.leftIndicator = false;
        }
        refreshHUD();
      },
      onToggleHazard() {
        sim.lighting.hazards = !sim.lighting.hazards;
        refreshHUD();
      },
      onSetRideHeight(mm) {
        ApexSim.Physics.applySetupToSpec(sim, { rideHeightOffsetMm: mm, rideHeightFrontMm: mm, rideHeightRearMm: mm });
        renderer.applyCustomization(sim.setup, sim);
        ui.buildSetupControls(sim);
        refreshHUD();
      },
      onSetSuspMode(mode) {
        ApexSim.Physics.applySetupToSpec(sim, { suspMode: mode });
        ui.buildSetupControls(sim);
        refreshHUD();
      },
      onAdjustCornerPsi(idx, delta) {
        const cur = (sim.wheels[idx] && sim.wheels[idx].coldPsi) || 33;
        ApexSim.Physics.setCornerPsi(sim, idx, cur + delta);
        ui.buildSetupControls(sim);
        refreshHUD();
      },
      onToggleWinch() {
        ApexSim.Physics.toggleWinch(sim);
        refreshHUD();
      },
      onWinchReel(dir) {
        ApexSim.Physics.setWinchReel(sim, dir);
        refreshHUD();
      },
      onRecover() {
        ApexSim.Physics.recoverVehicle(sim);
        refreshHUD();
      },
      onDeployBoards() {
        ApexSim.Physics.deployTractionBoards(sim);
        refreshHUD();
      },
      onHornHold(down) {
        const was = touchState.horn;
        touchState.horn = !!down;
        if (down && !was) toggleCarSiren();
      },
      onToggleRoadWet() {
        sim.roadCondition = sim.roadCondition === "wet" ? "dry" : "wet";
        refreshHUD();
      },
      onEnsureCockpitView() {
        if (renderer.getCameraMode().id !== "cockpit") {
          renderer.setCameraIndex(1);
          refreshHUD();
        }
      },
      onGetSeatPrefs: () => renderer.getSeatPrefs(),
      onSetSeatPrefs: (patch) => renderer.setSeatPrefs(patch),
      onSaveSeatPrefs: () => renderer.saveSeatPrefs(),
      onResetSeatPrefs: () => renderer.resetSeatPrefs(),
      onTouchInput(name, down) {
        const was = !!touchState[name];
        touchState[name] = !!down;
        if (name === "horn" && down && !was) toggleCarSiren();
      },
      onTouchSteerAnalog(val) {
        touchState.wheelSteer = Number.isFinite(val) ? Math.max(-1, Math.min(1, val)) : 0;
      },
      onClearTouchInputs() {
        touchState.left = false;
        touchState.right = false;
        touchState.wheelSteer = 0;
        touchState.throttle = false;
        touchState.brake = false;
        touchState.handbrake = false;
        touchState.horn = false;
        touchState.wheelHorn = false;
      },
      onDeviceModeChange(mode) {
        renderer.resize();
        if (mode === "mobile") {
          try {
            const hasSavedGfx = global.localStorage.getItem("bharatdrive_gfx_v2") || global.localStorage.getItem("bharatdrive_gfx");
            if (!hasSavedGfx) {
              renderer.applyGraphicsSettings({
                preset: "medium",
                renderScale: 1.0,
                shadowQuality: "medium",
                drawDistance: 1200,
                vegetationDensity: "medium",
                envDetail: "medium",
              });
              if (ui.els.gfxPreset) ui.els.gfxPreset.value = "medium";
              if (ui.els.gfxScale) {
                ui.els.gfxScale.value = 1.0;
                ui.els.gfxScaleVal.textContent = "1.00x";
              }
              if (ui.els.gfxShadows) ui.els.gfxShadows.value = "medium";
              if (ui.els.gfxDist) {
                ui.els.gfxDist.value = 900;
                ui.els.gfxDistVal.textContent = "900 m";
              }
              if (ui.els.gfxVeg) ui.els.gfxVeg.value = "low";
            } else {
              renderer.applyGraphicsSettings({});
            }
          } catch (_) {
            renderer.applyGraphicsSettings({});
          }
        } else {
          renderer.applyGraphicsSettings({});
        }
      },
      onSetupChange(patch) {
        if (patch && sim && sim.spec) {
          const curMod = vehicleModifyState[sim.spec.id] || (vehicleModifyState[sim.spec.id] = {});
          if (patch.paintColor !== undefined) curMod.paintColor = patch.paintColor;
          if (patch.windowTint !== undefined) curMod.windowTint = patch.windowTint;
          if (patch.windowTintPreset !== undefined) curMod.windowTintPreset = patch.windowTintPreset;
        }
        const cosmeticKeys = { paintColor: 1, windowTint: 1, windowTintPreset: 1 };
        const patchKeys = patch ? Object.keys(patch) : [];
        const isCosmeticOnly = patchKeys.length > 0 && patchKeys.every((k) => cosmeticKeys[k]);
        if (isCosmeticOnly) {
          sim.setup = Object.assign({}, sim.setup, patch);
        } else {
          ApexSim.Physics.applySetupToSpec(sim, patch);
        }
        renderer.applyCustomization(sim.setup, sim);
        refreshHUD();
      },
      onCyclePaint() {
        const swatches = ["#0b0b0d", "#dfe5ed", "#1e3226", "#6d1a1a", "#9e8560", "#2f3d52"];
        const cur = ((sim.setup && sim.setup.paintColor) || sim.spec.color || "#0b0b0d").toLowerCase();
        const idx = swatches.findIndex((c) => c.toLowerCase() === cur);
        const next = swatches[(idx + 1) % swatches.length];
        if (sim && sim.spec) {
          const curMod = vehicleModifyState[sim.spec.id] || (vehicleModifyState[sim.spec.id] = {});
          curMod.paintColor = next;
        }
        sim.setup = Object.assign({}, sim.setup, { paintColor: next });
        renderer.applyCustomization(sim.setup, sim);
        refreshHUD();
      },
      onSetAbs(enabled) {
        ApexSim.Physics.setAbsEnabled(sim, enabled);
        ui.buildSetupControls(sim);
        refreshHUD();
      },
      onToggleAbs() {
        const caps = ApexSim.Physics.getElectronicsCapabilities(sim);
        if (caps.absSupported) {
          ApexSim.Physics.setAbsEnabled(sim, !caps.absEnabled);
          ui.buildSetupControls(sim);
          refreshHUD();
        }
      },
      onSetTcs(enabled) {
        const caps = ApexSim.Physics.getElectronicsCapabilities(sim);
        if (caps.tcsSupported) {
          ApexSim.Physics.setTcsEnabled(sim, enabled);
          ui.buildSetupControls(sim);
          refreshHUD();
        }
      },
      onToggleTcs() {
        const caps = ApexSim.Physics.getElectronicsCapabilities(sim);
        if (caps.tcsSupported) {
          ApexSim.Physics.setTcsEnabled(sim, !caps.tcsUserEnabled);
          ui.buildSetupControls(sim);
          refreshHUD();
        }
      },
      onSetEsc(enabled) {
        ApexSim.Physics.setEscEnabled(sim, enabled);
        ui.buildSetupControls(sim);
        refreshHUD();
      },
      onToggleEsc() {
        const caps = ApexSim.Physics.getElectronicsCapabilities(sim);
        ApexSim.Physics.setEscEnabled(sim, !caps.escEnabled);
        ui.buildSetupControls(sim);
        refreshHUD();
      },
      onSetSteerAssist(enabled) {
        ApexSim.Physics.setSteerAssist(sim, enabled);
        ui.buildSetupControls(sim);
        refreshHUD();
      },
      onToggleSteerAssist() {
        const caps = ApexSim.Physics.getElectronicsCapabilities(sim);
        ApexSim.Physics.setSteerAssist(sim, !caps.steerAssist);
        ui.buildSetupControls(sim);
        refreshHUD();
      },
      onToggleInfoScreen() {
        sim.infotainmentPage = sim.infotainmentPage === "settings" ? "map" : "settings";
        refreshHUD();
      },
      onResetSetup() {
        const fresh = ApexSim.cloneVehicleSpec(currentVehicleId);
        sim.baseSpec = ApexSim.cloneVehicleSpec(currentVehicleId);
        sim.spec = fresh;
        sim.setup = ApexSim.Physics.extractSetupFromSpec(fresh);
        ApexSim.Physics.applySetupToSpec(sim, sim.setup);
        renderer.applyCustomization(sim.setup, sim);
        ui.buildSetupControls(sim);
        refreshHUD();
      },
      onGraphicsChange(patch) {
        renderer.applyGraphicsSettings(patch);
        try {
          const full = { ...renderer.getGraphicsSettings(), perfMonitor: ui.isPerfMonitorOpen() };
          global.localStorage.setItem("bharatdrive_gfx_v2", JSON.stringify(full));
        } catch (_) {}
      },
      onTrafficDensityChange(level) {
        if (!traffic) return;
        const map = { off: 0, low: 14, normal: 26, medium: 26, high: 42, very_high: 64 };
        const count = map[level] !== undefined ? map[level] : 26;
        traffic.setEnabled(count > 0);
        traffic.setMaxActive(count);
      },
      onTogglePerfMonitor(enabled) {
        try {
          const full = { ...renderer.getGraphicsSettings(), perfMonitor: !!enabled };
          global.localStorage.setItem("bharatdrive_gfx_v2", JSON.stringify(full));
        } catch (_) {}
      },
      onSetAudio(enabled) {
        if (enabled) audio.init();
        audio.setMuted(!enabled);
      },
      onSetKbFilter(enabled) {
        kbFilterRef.enabled = !!enabled;
      },
      onResetKeys() {
        keybinds = { ...DEFAULT_KEYBINDS };
        saveKeybinds(keybinds);
        renderKeybindPanel();
      },
      onToggleTollMode() {
        if (!ApexSim.Toll) return;
        ApexSim.Toll.setPaymentMethod(sim, sim.toll.paymentMethod === "fastag" ? "manual" : "fastag");
        refreshHUD();
      },
      onPayManualToll() {
        if (!ApexSim.Toll) return;
        ApexSim.Toll.payManualToll(sim);
        refreshHUD();
      },
      onTopUpWallet(amt) {
        if (!ApexSim.Toll) return;
        ApexSim.Toll.topUpWallet(sim, amt || 500);
        refreshHUD();
      },
      onRefuel() {
        if (!ApexSim.Toll) return;
        ApexSim.Toll.refuelAtStation(sim);
        refreshHUD();
      },
      onSetTollRate(cat, plazaId, val) {
        if (!ApexSim.Toll) return;
        ApexSim.Toll.setTollRate(sim, cat, plazaId, val);
        refreshHUD();
      },
      onRadioToggle() {
        if (radio) radio.togglePlay();
      },
      onRadioPrev() {
        if (radio) radio.prevStation();
      },
      onRadioNext() {
        if (radio) radio.nextStation();
      },
      onRadioSelect(id) {
        if (radio) radio.selectStation(id, true);
      },
      onRadioAddFiles(files) {
        if (radio && radio.addLocalFiles) radio.addLocalFiles(files);
      },
      onRadioVolume(vol) {
        audioVolPrefs.radio = M.clamp(Number(vol) || 0, 0, 1);
        if (radio) radio.setVolume(audioVolPrefs.radio * audioVolPrefs.master);
      },
      onRadioMute() {
        if (radio) radio.toggleMute();
      },
      onSetAudioVolumes(patch = {}) {
        if (patch.master !== undefined) audioVolPrefs.master = M.clamp(Number(patch.master), 0, 1);
        if (patch.engine !== undefined) audioVolPrefs.engine = M.clamp(Number(patch.engine), 0, 1);
        if (patch.sfx !== undefined) audioVolPrefs.sfx = M.clamp(Number(patch.sfx), 0, 1);
        if (patch.radio !== undefined) audioVolPrefs.radio = M.clamp(Number(patch.radio), 0, 1);
        audio.setVolumes({ master: audioVolPrefs.master, engine: audioVolPrefs.engine, sfx: audioVolPrefs.sfx });
        if (radio && (patch.radio !== undefined || patch.master !== undefined)) {
          radio.setVolume(audioVolPrefs.radio * audioVolPrefs.master);
        }
        try {
          global.localStorage.setItem("bharatdrive_audio_vols_v1", JSON.stringify(audioVolPrefs));
        } catch (_) {}
        return { ...audioVolPrefs };
      },
      onGetAudioVolumes() {
        return { ...audioVolPrefs };
      },
      onEnsureCockpitCamera() {
        const cur = renderer.getCameraMode ? renderer.getCameraMode() : null;
        if (cur && cur.id !== "cockpit" && renderer.setCameraIndex) {
          renderer.setCameraIndex(1);
          refreshHUD();
        }
      },
    });

    if (radio) {
      radio.subscribe((state) => ui.updateRadio(state));
    }

    function renderKeybindPanel() {
      ui.renderKeybinds(keybinds, listeningAction, (action) => {
        listeningAction = action;
        renderKeybindPanel();
      });
    }
    renderKeybindPanel();

    ui.els.zoneSelect.value = currentZoneId;
    ui.buildSetupControls(sim);
    renderer.rebuildCar(sim.spec, sim);
    renderer.applyCustomization(sim.setup, sim);

    // Restore saved graphics settings or smart-detect profile on first visit
    try {
      const savedRaw = global.localStorage.getItem("bharatdrive_gfx_v2") || global.localStorage.getItem("bharatdrive_gfx");
      let gs;
      if (savedRaw) {
        gs = JSON.parse(savedRaw);
      } else {
        const autoProf = "medium";
        const pr = (ApexSim.Renderer.GRAPHICS_PRESETS && ApexSim.Renderer.GRAPHICS_PRESETS[autoProf]) || {};
        gs = {
          preset: autoProf,
          fpsCap: pr.fpsCap || 90,
          renderScale: pr.pixelRatioScale || 1.0,
          shadowQuality: pr.shadowQuality || "medium",
          shadowDistance: pr.shadowDistance || 75,
          drawDistance: pr.drawDist || 1200,
          vegetationDensity: pr.vegetationDensity || "medium",
          envDetail: pr.envDetail || "medium",
          postProcessing: pr.postProcessing !== false,
          antialias: pr.antialias !== false,
          perfMonitor: false,
        };
      }
      renderer.applyGraphicsSettings(gs);
      if (gs.preset && ui.els.gfxPreset) ui.els.gfxPreset.value = gs.preset;
      const gfxFpsEl = document.getElementById("gfx-fps-cap");
      if (gfxFpsEl && gs.fpsCap !== undefined) gfxFpsEl.value = String(gs.fpsCap);
      const gfxShDistEl = document.getElementById("gfx-shadow-dist");
      const gfxShDistVal = document.getElementById("gfx-shadow-dist-val");
      if (gfxShDistEl && gs.shadowDistance) {
        gfxShDistEl.value = String(gs.shadowDistance);
        if (gfxShDistVal) gfxShDistVal.textContent = `${gs.shadowDistance} m`;
      }
      const gfxPostEl = document.getElementById("gfx-post");
      if (gfxPostEl) gfxPostEl.checked = gs.postProcessing !== false;
      if (gs.renderScale && ui.els.gfxScale) {
        ui.els.gfxScale.value = gs.renderScale;
        ui.els.gfxScaleVal.textContent = `${Number(gs.renderScale).toFixed(2)}x`;
      }
      if (gs.shadowQuality && ui.els.gfxShadows) ui.els.gfxShadows.value = gs.shadowQuality;
      if (gs.drawDistance && ui.els.gfxDist) {
        ui.els.gfxDist.value = gs.drawDistance;
        ui.els.gfxDistVal.textContent = `${gs.drawDistance} m`;
      }
      if (gs.vegetationDensity && ui.els.gfxVeg) ui.els.gfxVeg.value = gs.vegetationDensity;
      if (gs.envDetail && ui.els.gfxDetail) ui.els.gfxDetail.value = gs.envDetail;
      if (ui.els.gfxAA) ui.els.gfxAA.checked = gs.antialias !== false;
      ui.togglePerfMonitor(!!gs.perfMonitor);
    } catch (_) {}

    const unlockAudio = () => {
      if (!audio.isEnabled() && ui.els.setAudio.checked) audio.init();
    };

    // Keyboard Event Handler (Supports remapped bindings + Sequential Z/X Manual Gearbox)
    global.addEventListener("keydown", (e) => {
      if (listeningAction) {
        e.preventDefault();
        if (e.code !== "Escape") {
          keybinds[listeningAction] = e.code;
          saveKeybinds(keybinds);
        }
        listeningAction = null;
        renderKeybindPanel();
        return;
      }

      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT")) return;
      unlockAudio();
      const code = e.code;
      if (code === "KeyQ") {
        if (e.ctrlKey) {
          e.preventDefault();
          const nextTx = sim.controls.gearboxMode === "auto" ? "manual" : "auto";
          ApexSim.Physics.setGearboxMode(sim, nextTx);
          ui.buildSetupControls(sim);
          refreshHUD();
          return;
        }
        if (!keys[code]) {
          keys[code] = true;
          ApexSim.Physics.cycleDriveMode(sim);
          refreshHUD();
        }
        return;
      }
      if (!keys[code]) {
        keys[code] = true;
        if (code === keybinds.shiftUp) {
          ApexSim.Physics.shiftUp(sim);
          refreshHUD();
        } else if (code === keybinds.shiftDown) {
          ApexSim.Physics.shiftDown(sim);
          refreshHUD();
        } else if (code === keybinds.neutral) {
          if (sim.drivetrain.gear === 0) ApexSim.Physics.selectGear(sim, 1);
          else ApexSim.Physics.shiftNeutral(sim);
          refreshHUD();
        } else if (code === keybinds.reverse) {
          ApexSim.Physics.selectGear(sim, -1);
          refreshHUD();
        } else if (code === keybinds.camera) {
          renderer.cycleCamera();
          syncCinematicUI();
          refreshHUD();
        } else if (code === keybinds.reset) {
          ApexSim.Physics.resetToZone(sim, currentZoneId);
          refreshHUD();
        } else if (code === keybinds.lights) {
          if (sim.spec.id === "mahindra_scorpio_s11" || sim.spec.id === "mahindra_bolero" || sim.spec.id === "toyota_innova" || sim.spec.id === "ford_endeavour" || sim.spec.id === "maruti_baleno") {
            sim.lighting.policeStrobe = !sim.lighting.policeStrobe;
            sim.lighting.headlights = 0;
          } else {
            sim.lighting.headlights = (sim.lighting.headlights + 1) % 3;
          }
          refreshHUD();
        } else if (code === keybinds.indLeft) {
          sim.lighting.leftIndicator = !sim.lighting.leftIndicator;
          if (sim.lighting.leftIndicator) sim.lighting.rightIndicator = false;
          refreshHUD();
        } else if (code === keybinds.indRight) {
          sim.lighting.rightIndicator = !sim.lighting.rightIndicator;
          if (sim.lighting.rightIndicator) sim.lighting.leftIndicator = false;
          refreshHUD();
        } else if (code === keybinds.hazard) {
          sim.lighting.hazards = !sim.lighting.hazards;
          refreshHUD();
        } else if (code === keybinds.horn) {
          toggleCarSiren();
        } else if (code === keybinds.pause) {
          sim.paused = !sim.paused;
          refreshHUD();
        } else if (code === keybinds.map) {
          ui.toggleMap();
        } else if (code === "Digit1") {
          ApexSim.Physics.setTransferMode(sim, "2H");
          sim.drivetrain.diffLockFront = false;
          sim.drivetrain.diffLockCenter = false;
          refreshHUD();
        } else if (code === "Digit2") {
          ApexSim.Physics.setTransferMode(sim, "4H");
          refreshHUD();
        } else if (code === "Digit3") {
          ApexSim.Physics.setTransferMode(sim, "4L");
          refreshHUD();
        } else if (code === keybinds.engine) {
          ApexSim.Physics.toggleEngine(sim);
          refreshHUD();
        } else if (code === keybinds.xray) {
          xRay = !xRay;
          renderer.setXRay(xRay);
        } else if (code === "KeyV") {
          ui.openSecondaryPanel("seat");
          ui.els.btnXray.classList.toggle("active", xRay);
        } else if (code === "KeyV") {
          forceVecs = !forceVecs;
          renderer.setForceVectors(forceVecs);
        } else if (code === keybinds.workshop) {
          ui.toggleSetupDrawer();
        } else if (code === keybinds.controlsPanel) {
          ui.toggleDashSettings();
          sim.infotainmentPage = sim.infotainmentPage === "settings" ? "map" : "settings";
          refreshHUD();
        } else if (code === "KeyJ") {
          const caps = ApexSim.Physics.getElectronicsCapabilities(sim);
          if (caps.absSupported) {
            ApexSim.Physics.setAbsEnabled(sim, !caps.absEnabled);
            ui.buildSetupControls(sim);
            refreshHUD();
          }
        } else if (code === "KeyK") {
          const caps = ApexSim.Physics.getElectronicsCapabilities(sim);
          if (caps.tcsSupported) {
            ApexSim.Physics.setTcsEnabled(sim, !caps.tcsUserEnabled);
            ui.buildSetupControls(sim);
            refreshHUD();
          }
        } else if (code === "Tab") {
          e.preventDefault();
          ui.toggleTelemetry();
        } else if (code === "Enter") {
          if (sim.toll && sim.toll.pendingManual && ApexSim.Toll) {
            ApexSim.Toll.payManualToll(sim);
            refreshHUD();
          } else if (sim.toll && sim.toll.atFuelStation && ApexSim.Toll) {
            ApexSim.Toll.refuelAtStation(sim);
            refreshHUD();
          }
        } else if (code === "Escape") {
          if (cinematicActive) { toggleCinematic(true); }
          else if (ui.els.tollModal && !ui.els.tollModal.classList.contains("hidden")) ui.toggleTollModal(false);
          else if (!ui.els.mapOverlay.classList.contains("hidden")) ui.toggleMap(false);
          else if (!ui.els.setupDrawer.classList.contains("hidden")) ui.toggleSetupDrawer(false);
          else ui.toggleMenu();
        } else if (code === "F5") {
          e.preventDefault();
          toggleCinematic();
        }
      }
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)) {
        e.preventDefault();
      }
    });

    global.addEventListener("keyup", (e) => {
      keys[e.code] = false;
    });

    let dragging = false;
    let downX = 0, downY = 0;
    let lastMX = 0, lastMY = 0;
    canvas.addEventListener("mousedown", (e) => {
      unlockAudio();
      dragging = true;
      downX = e.clientX;
      downY = e.clientY;
      lastMX = e.clientX;
      lastMY = e.clientY;
    });
    global.addEventListener("mouseup", (e) => {
      if (dragging && Math.hypot(e.clientX - downX, e.clientY - downY) < 6) {
        if (renderer.pickInfotainmentClick && renderer.pickInfotainmentClick(e.clientX, e.clientY, sim)) {
          refreshHUD();
        }
      }
      dragging = false;
    });
    global.addEventListener("mousemove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastMX;
      const dy = e.clientY - lastMY;
      lastMX = e.clientX;
      lastMY = e.clientY;
      const camId = renderer.getCameraMode().id;
      if (camId === "orbit" || camId === "cockpit") {
        renderer.updateOrbit(dx, dy, 0);
      }
    });
    canvas.addEventListener("wheel", (e) => {
      const camId = renderer.getCameraMode().id;
      if (camId === "orbit" || camId === "cockpit") {
        renderer.updateOrbit(0, 0, e.deltaY);
        e.preventDefault();
      }
    }, { passive: false });

    // Touch orbit drag & pinch zoom for Free Camera ("orbit") & 1st Person ("cockpit") on mobile
    let touchOrbitId = null;
    let touchOrbitX = 0, touchOrbitY = 0;
    let touchPinchDist = 0;
    canvas.addEventListener("touchstart", (e) => {
      unlockAudio();
      const camId = renderer.getCameraMode().id;
      if (camId !== "orbit" && camId !== "cockpit") return;
      if (e.touches.length === 1) {
        touchOrbitId = e.touches[0].identifier;
        touchOrbitX = e.touches[0].clientX;
        touchOrbitY = e.touches[0].clientY;
        touchPinchDist = 0;
      } else if (e.touches.length === 2) {
        touchOrbitId = null;
        touchPinchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    }, { passive: true });
    canvas.addEventListener("touchmove", (e) => {
      const camId = renderer.getCameraMode().id;
      if (camId !== "orbit" && camId !== "cockpit") return;
      if (e.touches.length === 1 && touchOrbitId !== null) {
        const t = Array.from(e.touches).find((pt) => pt.identifier === touchOrbitId) || e.touches[0];
        const dx = t.clientX - touchOrbitX;
        const dy = t.clientY - touchOrbitY;
        touchOrbitX = t.clientX;
        touchOrbitY = t.clientY;
        renderer.updateOrbit(dx, dy, 0);
        e.preventDefault();
      } else if (e.touches.length === 2) {
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        if (touchPinchDist > 0) {
          renderer.updateOrbit(0, 0, (touchPinchDist - dist) * 2.5);
        }
        touchPinchDist = dist;
        e.preventDefault();
      }
    }, { passive: false });
    canvas.addEventListener("touchend", (e) => {
      if (e.touches.length === 0) {
        touchOrbitId = null;
        touchPinchDist = 0;
      } else if (e.touches.length === 1) {
        touchOrbitId = e.touches[0].identifier;
        touchOrbitX = e.touches[0].clientX;
        touchOrbitY = e.touches[0].clientY;
        touchPinchDist = 0;
      }
    }, { passive: true });

    global.addEventListener("resize", () => renderer.resize());
    renderer.resize();
    document.body.classList.add("showroom-active");
    if (renderer.setShowroomMode) renderer.setShowroomMode(false);
    if (ApexSim.VehicleShop) {
      ApexSim.VehicleShop.configureCallbacks({
        onPreviewVehicle(vid) {
          if (sim && sim.lighting) {
            sim.lighting.policeStrobe = false;
            sim.lighting.policeSiren = false;
          }
          selectVehicle(vid, { previewOnly: true });
        },
        onSelectOwnedVehicle(vid) {
          if (sim && sim.lighting) {
            sim.lighting.policeStrobe = false;
            sim.lighting.policeSiren = false;
          }
          selectVehicle(vid);
        },
      });
      ApexSim.VehicleShop.syncState().then(() => {
        ApexSim.VehicleShop.updateGarageActionButton(currentVehicleId);
      });
    }

    function toggleCarSiren() {
      if (!sim || !sim.spec || sim.spec.isMotorcycle || !sim.lighting) return;
      const next = !sim.lighting.policeSiren;
      sim.lighting.policeSiren = next;
      if (sim.spec.id === "hyundai_creta" || sim.spec.id === "mahindra_thar_2door" || sim.spec.id === "bmw_m4" || sim.spec.id === "maruti_brezza" || sim.spec.id === "kia_seltos") {
        sim.lighting.policeStrobe = next;
      }
    }

    function readRawInputs() {
      let rawThrottle = keys[keybinds.throttle] || keys["ArrowUp"] || touchState.throttle ? 1 : 0;
      let rawBrake = keys[keybinds.brake] || keys["ArrowDown"] || touchState.brake ? 1 : 0;
      let rawSteer =
        (keys[keybinds.steerLeft] || keys["ArrowLeft"] || touchState.left ? 1 : 0) -
        (keys[keybinds.steerRight] || keys["ArrowRight"] || touchState.right ? 1 : 0);
      const usingWheelTouch = Math.abs(touchState.wheelSteer || 0) > 0.001 && !keys[keybinds.steerLeft] && !keys["ArrowLeft"] && !keys[keybinds.steerRight] && !keys["ArrowRight"];
      if (usingWheelTouch) {
        rawSteer = Math.max(-1, Math.min(1, touchState.wheelSteer));
      }
      const handbrake = keys[keybinds.handbrake] || touchState.handbrake ? 1 : 0;
      const horn = !!keys[keybinds.horn] || touchState.horn || touchState.wheelHorn;

      let usingGamepad = false;
      if (navigator.getGamepads) {
        const pads = navigator.getGamepads();
        for (let i = 0; i < pads.length; i++) {
          const gp = pads[i];
          if (!gp) continue;
          const ax0 = Math.abs(gp.axes[0]) > 0.05 ? -gp.axes[0] : 0;
          const rt = gp.buttons[7] ? gp.buttons[7].value : 0;
          const lt = gp.buttons[6] ? gp.buttons[6].value : 0;
          const rb = !!(gp.buttons[5] && gp.buttons[5].pressed);
          const lb = !!(gp.buttons[4] && gp.buttons[4].pressed);
          if (rb && !gpPrevUp) ApexSim.Physics.shiftUp(sim);
          if (lb && !gpPrevDown) ApexSim.Physics.shiftDown(sim);
          gpPrevUp = rb;
          gpPrevDown = lb;
          if (Math.abs(ax0) > 0.05 || rt > 0.05 || lt > 0.05) {
            usingGamepad = true;
            rawSteer = ax0;
            rawThrottle = rt;
            rawBrake = lt;
          }
        }
      }

      // Cruise Control closed-loop speed hold
      if (sim.cruiseControl.enabled) {
        if (rawBrake > 0.1 || handbrake > 0.1 || sim.drivetrain.gear <= 0 || rawThrottle > 0.55) {
          sim.cruiseControl.enabled = false;
        } else {
          const err = sim.cruiseControl.targetKmh - sim.speedKmh;
          rawThrottle = M.clamp(0.18 + err * 0.06, 0, 0.90);
        }
      }

      const hornOut = (sim.spec && sim.spec.isMotorcycle) ? horn : !!touchState.wheelHorn;

      const hasAnyInput = rawThrottle !== 0 || rawBrake !== 0 || rawSteer !== 0 || handbrake !== 0 || horn || sim.cruiseControl.enabled;
      if (hasAnyInput) sim.rawControls.active = true;
      sim.rawControls.throttle = rawThrottle;
      sim.rawControls.brake = rawBrake;
      sim.rawControls.steer = rawSteer;
      sim.rawControls.handbrake = handbrake;
      sim.rawControls.horn = hornOut;
      sim.rawControls.usingGamepad = usingGamepad || usingWheelTouch;
      sim.rawControls.kbFilterEnabled = kbFilterRef.enabled;
    }

    let lastTimeMs = performance.now();
    let fpsLastMs = performance.now();
    let prevRafMs = performance.now();
    let minRafDeltaMs = 16.67;
    let rafSampleCount = 0;
    let detectedHz = 60;
    let fpsSmoothed = 0;
    let frameMsSmoothed = 16.67;
    let fpsAccumSec = 0;
    let fpsFrames = 0;
    let lastHudFullMs = 0;
    let lastSpeedoMs = 0;
    let lastSpeedoShown = -1;
    const speedoValEl = document.getElementById("speed-val");
    function loop(nowMs) {
      requestAnimationFrame(loop);

      if (document.hidden) {
        lastTimeMs = nowMs;
        fpsLastMs = nowMs;
        prevRafMs = nowMs;
        return;
      }

      // Detect actual display refresh rate from raw rAF cadence
      const rawRafDt = nowMs - prevRafMs;
      prevRafMs = nowMs;
      if (rawRafDt > 2.5 && rawRafDt < 40 && rafSampleCount < 45) {
        rafSampleCount++;
        if (rawRafDt < minRafDeltaMs) minRafDeltaMs = rawRafDt;
        if (rafSampleCount >= 12) {
          const estHz = Math.round(1000 / Math.max(4, minRafDeltaMs));
          detectedHz = estHz >= 135 ? 144 : estHz >= 110 ? 120 : estHz >= 82 ? 90 : estHz >= 70 ? 75 : 60;
        }
      }

      // Proper FPS Limiter (supports 30, 45, 50, 60, 75, 90, 120, Unlimited=0)
      const gsNow = renderer.getGraphicsSettings ? renderer.getGraphicsSettings() : null;
      const fpsCap = gsNow && gsNow.fpsCap !== undefined ? Number(gsNow.fpsCap) : 90;
      if (fpsCap > 0 && fpsCap < detectedHz - 3) {
        const minInterval = 1000 / fpsCap;
        if (nowMs - lastTimeMs < minInterval - 1.2) return;
      }

      const dt = M.clamp((nowMs - lastTimeMs) / 1000, 0.001, 0.05);
      lastTimeMs = nowMs;

      const wallNow = nowMs;
      const realDt = Math.max(0.0005, (wallNow - fpsLastMs) / 1000);
      fpsLastMs = wallNow;
      fpsFrames++;
      fpsAccumSec += realDt;
      if (fpsSmoothed === 0 && fpsFrames >= 2) {
        fpsSmoothed = 1 / realDt;
        frameMsSmoothed = realDt * 1000;
      } else if (fpsAccumSec >= 0.25) {
        fpsSmoothed = fpsFrames / fpsAccumSec;
        frameMsSmoothed = (fpsAccumSec / fpsFrames) * 1000;
        fpsFrames = 0;
        fpsAccumSec = 0;
      }

      const inShowroom = !!(renderer.isShowroomMode && renderer.isShowroomMode());
      const inMenuOverlay = document.body.classList.contains("showroom-active");
      if (!inShowroom && !inMenuOverlay) {
        readRawInputs();
        ApexSim.Physics.stepFrame(sim, dt);
        if (ApexSim.VehicleShop && !sim.paused) {
          const curSpdKmh = Math.abs(sim.speedKmh || 0);
          if (curSpdKmh > 1.5) {
            ApexSim.VehicleShop.recordDrivingDistance((curSpdKmh / 3600) * dt);
          }
          ApexSim.VehicleShop.recordHighSpeed(curSpdKmh, dt);
        }
        if (traffic && !sim.paused) {
          traffic.resolvePlayerCollisions(sim);
          const camObj = renderer.getCamera ? renderer.getCamera() : null;
          traffic.update(dt, sim, camObj ? camObj.position : null, camObj);
        }
      }
      renderer.update(sim, dt);
      if (!inShowroom && !inMenuOverlay) {
        const camNow = renderer.getCameraMode();
        audio.update(sim, camNow ? camNow.id : "chase", renderer.getOrbitDist ? renderer.getOrbitDist() : 6.4);

        /* Update cinematic shot label */
        if (cinematicActive && cineShotLbl) {
          const lbl = renderer.getCinematicLabel ? renderer.getCinematicLabel() : "";
          cineShotLbl.textContent = "CINEMATIC · " + (lbl || "Showcase");
        }

        // Throttle full HUD DOM updates to ~20 Hz (50 ms); update speedometer at ~30 Hz (33 ms)
        if (nowMs - lastHudFullMs >= 50) {
          lastHudFullMs = nowMs;
          lastSpeedoMs = nowMs;
          const perfData = ui.isPerfMonitorOpen()
            ? { ...renderer.getPerfStats(), frameMs: frameMsSmoothed }
            : null;
          ui.updateHUD(sim, renderer.getCameraMode(), fpsSmoothed || (1 / realDt), perfData);
        } else if (speedoValEl && nowMs - lastSpeedoMs >= 33) {
          const spInt = Math.round(sim.speedKmh || 0);
          if (spInt !== lastSpeedoShown) {
            lastSpeedoShown = spInt;
            lastSpeedoMs = nowMs;
            speedoValEl.textContent = String(spInt);
          }
        }
      }
    }

    requestAnimationFrame(loop);

    ApexSim.app = {
      getSim: () => sim,
      getRenderer: () => renderer,
      getUI: () => ui,
      getAudio: () => audio,
      getFps: () => fpsSmoothed,
      getPerfInfo: () => {
        const gs = renderer.getGraphicsSettings ? renderer.getGraphicsSettings() : {};
        return {
          fps: Math.round(fpsSmoothed || 0),
          profile: String(gs.preset || "medium").toUpperCase(),
          fpsCap: gs.fpsCap === 0 ? "UNLIMITED" : String(gs.fpsCap || 90),
          detectedHz,
        };
      },
      getKeybinds: () => ({ ...keybinds }),
      exportStudioValues,
      importStudioValues,
      getCalibrationStatus: updateCalibrationStatus,
      selectVehicle,
      setZone: (zid) => {
        currentZoneId = zid;
        ui.els.zoneSelect.value = zid;
        ApexSim.Physics.resetToZone(sim, zid);
      },
      closeMenu: () => ui.toggleMenu(false),
      setXRay: (v) => {
        xRay = !!v;
        renderer.setXRay(xRay);
        ui.els.btnXray.classList.toggle("active", xRay);
      },
    };
  }

  global.addEventListener("DOMContentLoaded", startApp);
})(window);
