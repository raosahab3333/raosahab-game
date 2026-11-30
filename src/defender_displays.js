(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const M = ApexSim.Math;

  const CLUSTER_W = 768;
  const CLUSTER_H = 288;
  const INFO_W = 768;
  const INFO_H = 448;

  // Reusable exponential needle smoother (zero jitter, smooth startup sweep)
  function createNeedleState() {
    return { val: 0, initialized: false };
  }
  function stepNeedle(ns, target, dt, rate) {
    if (!ns.initialized) {
      ns.val = target;
      ns.initialized = true;
      return ns.val;
    }
    const alpha = 1 - Math.exp(-rate * Math.min(0.1, Math.max(0.008, dt)));
    ns.val += (target - ns.val) * alpha;
    return ns.val;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function buildClusterStatic(isOcta) {
    const c = document.createElement("canvas");
    c.width = CLUSTER_W;
    c.height = CLUSTER_H;
    const ctx = c.getContext("2d");

    const bg = ctx.createLinearGradient(0, 0, 0, CLUSTER_H);
    bg.addColorStop(0, "#07090e");
    bg.addColorStop(1, "#0d111a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CLUSTER_W, CLUSTER_H);

    // Subtle Defender geometric frame
    ctx.strokeStyle = isOcta ? "rgba(249,115,22,0.35)" : "rgba(148,163,184,0.28)";
    ctx.lineWidth = 2;
    roundRect(ctx, 6, 6, CLUSTER_W - 12, CLUSTER_H - 12, 16);
    ctx.stroke();

    const drawDialFace = (cx, cy, r, maxVal, majorStep, minorDiv, redStart, unitLbl, mult) => {
      const startA = Math.PI * 0.75;
      const endA = Math.PI * 2.25;
      const span = endA - startA;

      // Outer metallic ring
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, r, startA, endA);
      ctx.stroke();

      // Redline arc
      if (redStart < maxVal) {
        const ra = startA + (redStart / maxVal) * span;
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(cx, cy, r - 4, ra, endA);
        ctx.stroke();
      }

      // Ticks & numbers
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const steps = Math.round(maxVal / majorStep);
      for (let i = 0; i <= steps * minorDiv; i++) {
        const frac = i / (steps * minorDiv);
        const a = startA + frac * span;
        const isMajor = i % minorDiv === 0;
        const val = Math.round(frac * maxVal);
        const rIn = isMajor ? r - 18 : r - 11;
        const rOut = r - 4;
        ctx.strokeStyle = val >= redStart ? "#f87171" : isMajor ? "#e2e8f0" : "#64748b";
        ctx.lineWidth = isMajor ? 2.4 : 1.2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
        ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
        ctx.stroke();

        if (isMajor) {
          const rTxt = r - 31;
          ctx.fillStyle = val >= redStart ? "#f87171" : "#cbd5e1";
          ctx.font = "bold 13px monospace";
          ctx.fillText(String(mult ? val / mult : val), cx + Math.cos(a) * rTxt, cy + Math.sin(a) * rTxt);
        }
      }

      ctx.fillStyle = "#64748b";
      ctx.font = "bold 11px sans-serif";
      ctx.fillText(unitLbl, cx, cy + r * 0.52);
    };

    const maxKmh = isOcta ? 260 : 220;
    const maxRpm = isOcta ? 7000 : 5500;
    const redRpm = isOcta ? 6200 : 4500;
    drawDialFace(148, 150, 108, maxKmh, 20, 2, maxKmh + 10, "KM/H", 0);
    drawDialFace(620, 150, 108, maxRpm, 1000, 2, redRpm, "x1000 RPM", 1000);

    return c;
  }

  function drawNeedle(ctx, cx, cy, angle, len, accentColor) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    // Glow shadow
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(-14, -3.5);
    ctx.lineTo(len, -1.2);
    ctx.lineTo(len, 1.2);
    ctx.lineTo(-14, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Center cap
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  function createClusterDisplay(isOcta) {
    const canvas = document.createElement("canvas");
    canvas.width = CLUSTER_W;
    canvas.height = CLUSTER_H;
    const ctx = canvas.getContext("2d");
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;

    return {
      canvas,
      ctx,
      tex,
      isOcta: !!isOcta,
      staticLayer: buildClusterStatic(!!isOcta),
      lastDrawMs: 0,
      startMs: performance.now(),
      speedNeedle: createNeedleState(),
      rpmNeedle: createNeedleState(),
      auxNeedle: createNeedleState(), // Boost for OCTA, Load for D300
    };
  }

  function createInfotainmentDisplay(isOcta) {
    const canvas = document.createElement("canvas");
    canvas.width = INFO_W;
    canvas.height = INFO_H;
    const ctx = canvas.getContext("2d");
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return {
      canvas,
      ctx,
      tex,
      isOcta: !!isOcta,
      activeTab: "radio", // Default page: RADIO / MUSIC PLAYER
      lastDrawMs: 0,
      radioError: "",
      hitZones: [],
    };
  }

  function renderCluster(parts, sim) {
    const cl = parts.cluster;
    if (!cl || !cl.ctx) return;
    const now = performance.now();
    const dt = cl.lastDrawMs ? Math.min(0.1, (now - cl.lastDrawMs) * 0.001) : 0.016;
    cl.lastDrawMs = now;

    const ctx = cl.ctx;
    const isOcta = cl.isOcta;
    const accent = isOcta ? "#f97316" : "#38bdf8";

    // Startup 1.1s gauge sweep
    const elapsed = (now - cl.startMs) * 0.001;
    const maxKmh = isOcta ? 260 : 220;
    const maxRpm = isOcta ? 7000 : 5500;
    let tgtKmh = Math.max(0, sim.speedKmh || 0);
    let tgtRpm = Math.max(0, sim.drivetrain.rpm || 0);
    if (elapsed < 0.55) {
      tgtKmh = maxKmh * 0.85;
      tgtRpm = maxRpm * 0.85;
    } else if (elapsed < 1.10) {
      tgtKmh = Math.max(0, sim.speedKmh || 0);
      tgtRpm = Math.max(0, sim.drivetrain.rpm || 0);
    }

    const sKmh = stepNeedle(cl.speedNeedle, M.clamp(tgtKmh, 0, maxKmh), dt, 10.5);
    const sRpm = stepNeedle(cl.rpmNeedle, M.clamp(tgtRpm, 0, maxRpm), dt, 12.0);

    ctx.drawImage(cl.staticLayer, 0, 0);

    const startA = Math.PI * 0.75;
    const span = Math.PI * 1.5;

    // Speedometer needle + digital readout
    const spdA = startA + (sKmh / maxKmh) * span;
    drawNeedle(ctx, 148, 150, spdA, 88, accent);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 28px monospace";
    ctx.textAlign = "center";
    ctx.fillText(String(Math.round(sim.speedKmh || 0)), 148, 198);

    // Tachometer needle + digital RPM
    const rpmA = startA + (sRpm / maxRpm) * span;
    drawNeedle(ctx, 620, 150, rpmA, 88, accent);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 20px monospace";
    ctx.fillText(String(Math.round(sim.drivetrain.rpm || 0)), 620, 198);

    // Top status bar: Indicators, High Beam, Brand/Spec
    if (sim.lighting && sim.lighting.leftIndicator && sim.lighting.indicatorPhase < 0.5) {
      ctx.fillStyle = "#22c55e";
      ctx.font = "bold 22px sans-serif";
      ctx.fillText("◀", 290, 32);
    }
    if (sim.lighting && sim.lighting.rightIndicator && sim.lighting.indicatorPhase < 0.5) {
      ctx.fillStyle = "#22c55e";
      ctx.font = "bold 22px sans-serif";
      ctx.fillText("▶", 478, 32);
    }
    ctx.fillStyle = isOcta ? "#f97316" : "#94a3b8";
    ctx.font = "bold 12px sans-serif";
    ctx.fillText(isOcta ? "DEFENDER OCTA · 4.4L V8" : "DEFENDER D300 · 3.0L I6", 384, 30);

    if (sim.lighting && sim.lighting.headlights === 2) {
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 11px monospace";
      ctx.fillText("HIGH BEAM", 384, 48);
    }

    // Center MID card: Gear, Drive Mode, AWD/4WD, Fuel, Temp, Boost (OCTA) / Load (D300)
    ctx.fillStyle = "rgba(15,23,42,0.75)";
    roundRect(ctx, 292, 60, 184, 158, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(148,163,184,0.22)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const gearPfx = sim.controls && sim.controls.gearboxMode === "manual" ? "M" : "D";
    const gStr = sim.drivetrain.gear === -1 ? "R" : sim.drivetrain.gear === 0 ? "N" : `${gearPfx}${sim.drivetrain.gear}`;
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 40px sans-serif";
    ctx.fillText(gStr, 384, 98);

    const tMode = (sim.drivetrain.transferMode || "4H").toUpperCase();
    const terMode = (sim.drivetrain.terrainMode || "normal").toUpperCase();
    ctx.fillStyle = accent;
    ctx.font = "bold 13px monospace";
    ctx.fillText(isOcta ? `OCTA · ${tMode} · ${terMode}` : `${tMode} · ${terMode}`, 384, 128);

    // OCTA Boost bar vs D300 Engine Load bar
    if (isOcta) {
      const boost = sim.drivetrain.boostBar || 0;
      const bSmooth = stepNeedle(cl.auxNeedle, boost, dt, 10.0);
      const bFrac = M.clamp((bSmooth + 0.4) / 2.2, 0, 1);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "11px monospace";
      ctx.fillText(`BOOST ${bSmooth >= 0 ? "+" : ""}${bSmooth.toFixed(2)} BAR`, 384, 152);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(314, 162, 140, 8);
      ctx.fillStyle = "#f97316";
      ctx.fillRect(314, 162, 140 * bFrac, 8);
    } else {
      const loadPct = M.clamp((sim.rawControls && sim.rawControls.throttle ? sim.rawControls.throttle : 0) * 100, 0, 100);
      const lSmooth = stepNeedle(cl.auxNeedle, loadPct, dt, 8.0);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "11px monospace";
      ctx.fillText(`DIESEL LOAD ${Math.round(lSmooth)}%`, 384, 152);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(314, 162, 140, 8);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(314, 162, 140 * (lSmooth / 100), 8);
    }

    // Fuel & Engine Temp
    const fuelPct = Math.round(((sim.drivetrain.fuelLiters || 0) / Math.max(1, sim.spec.engine.fuelTankLiters || 90)) * 100);
    const tempC = Math.round(sim.drivetrain.coolantTempC || 86);
    ctx.fillStyle = fuelPct < 15 ? "#ef4444" : "#cbd5e1";
    ctx.font = "bold 12px monospace";
    ctx.fillText(`FUEL ${fuelPct}%   TEMP ${tempC}°C`, 384, 194);

    // Warning telltales row at bottom
    const caps = ApexSim.Physics.getElectronicsCapabilities ? ApexSim.Physics.getElectronicsCapabilities(sim) : { absEnabled: true, tcsEnabled: true };
    ctx.font = "bold 11px monospace";
    ctx.fillStyle = caps.absEnabled ? "#22c55e" : "#f59e0b";
    ctx.fillText(caps.absEnabled ? "ABS" : "ABS OFF", 322, 246);
    ctx.fillStyle = caps.tcsEnabled ? "#22c55e" : "#f59e0b";
    ctx.fillText(caps.tcsEnabled ? "TCS" : "TCS OFF", 384, 246);
    ctx.fillStyle = sim.braking || (sim.rawControls && sim.rawControls.handbrake) ? "#ef4444" : "#475569";
    ctx.fillText("BRAKE", 446, 246);

    cl.tex.needsUpdate = true;
  }

  function addBtn(ui, id, x, y, w, h, label, active, accent) {
    ui.hitZones.push({ id, x, y, w, h });
    return { x, y, w, h, label, active, accent };
  }

  function renderInfotainment(parts, sim) {
    const ui = parts.infotainment;
    if (!ui || !ui.ctx) return;
    const ctx = ui.ctx;
    ui.lastDrawMs = performance.now();
    ui.hitZones = [];

    const isOcta = ui.isOcta;
    const accent = isOcta ? "#f97316" : "#38bdf8";

    // Pivi Pro dark slate background
    ctx.fillStyle = "#0b0e14";
    ctx.fillRect(0, 0, INFO_W, INFO_H);

    // Left Pivi Pro sidebar navigation (96px wide)
    ctx.fillStyle = "#111622";
    ctx.fillRect(0, 0, 108, INFO_H);
    ctx.strokeStyle = "rgba(148,163,184,0.18)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(108, 0);
    ctx.lineTo(108, INFO_H);
    ctx.stroke();

    const tabs = [
      { id: "tab_radio", key: "radio", label: "RADIO" },
      { id: "tab_nav", key: "nav", label: "NAV" },
      { id: "tab_vehicle", key: "vehicle", label: "VEHICLE" },
      { id: "tab_offroad", key: "offroad", label: "OFF-ROAD" },
    ];
    for (let i = 0; i < tabs.length; i++) {
      const t = tabs[i];
      const ty = 24 + i * 102;
      const isAct = ui.activeTab === t.key;
      ui.hitZones.push({ id: t.id, x: 10, y: ty, w: 88, h: 84 });
      ctx.fillStyle = isAct ? "rgba(249,115,22,0.18)" : "rgba(30,41,59,0.45)";
      roundRect(ctx, 10, ty, 88, 84, 12);
      ctx.fill();
      if (isAct) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = isAct ? "#ffffff" : "#94a3b8";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(t.label, 54, ty + 42);
    }

    // Header bar
    const x0 = 128;
    const cw = INFO_W - x0 - 20;
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 13px monospace";
    ctx.textAlign = "left";
    ctx.fillText(isOcta ? "PIVI PRO 11.4\" · DEFENDER OCTA" : "PIVI PRO 11.4\" · DEFENDER D300", x0, 26);
    ctx.textAlign = "right";
    ctx.fillStyle = accent;
    ctx.fillText(`${Math.round(sim.speedKmh || 0)} KM/H`, INFO_W - 22, 26);

    ctx.strokeStyle = "rgba(148,163,184,0.18)";
    ctx.beginPath();
    ctx.moveTo(x0, 44);
    ctx.lineTo(INFO_W - 20, 44);
    ctx.stroke();

    const radio = ApexSim._radio;
    const rState = radio && radio.getState ? radio.getState() : null;

    if (ui.activeTab === "radio") {
      // Card: Now Playing
      ctx.fillStyle = "#141a26";
      roundRect(ctx, x0, 60, cw, 162, 14);
      ctx.fill();
      ctx.strokeStyle = "rgba(249,115,22,0.35)";
      ctx.stroke();

      const stList = (rState && rState.stations) || [];
      const curIdx = (rState && rState.stationIndex) || 0;
      const stName = stList[curIdx] ? stList[curIdx].name : "Radio Unavailable";
      const isPlaying = !!(rState && (rState.wantPlaying || rState.playing));
      const volPct = rState ? Math.round((rState.volume || 0) * 100) : 0;

      ctx.textAlign = "left";
      ctx.fillStyle = accent;
      ctx.font = "bold 13px monospace";
      ctx.fillText(isPlaying ? "● PLAYING" : "❚❚ PAUSED", x0 + 20, 90);

      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText(stName.slice(0, 28), x0 + 20, 126);

      if (ui.radioError) {
        ctx.fillStyle = "#f87171";
        ctx.font = "12px sans-serif";
        ctx.fillText(ui.radioError, x0 + 20, 152);
      }

      // Controls: Prev, Play/Pause, Next, Vol-, Vol+
      const btns = [
        { id: "rad_prev", x: x0 + 20, y: 164, w: 96, h: 42, lbl: "⏮ PREV", act: false },
        { id: "rad_play", x: x0 + 128, y: 164, w: 124, h: 42, lbl: isPlaying ? "❚❚ PAUSE" : "▶ PLAY", act: isPlaying },
        { id: "rad_next", x: x0 + 264, y: 164, w: 96, h: 42, lbl: "NEXT ⏭", act: false },
        { id: "rad_vdown", x: x0 + 388, y: 164, w: 72, h: 42, lbl: "VOL -", act: false },
        { id: "rad_vup", x: x0 + 536, y: 164, w: 72, h: 42, lbl: "VOL +", act: false },
      ];
      for (const b of btns) {
        ui.hitZones.push({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h });
        ctx.fillStyle = b.act ? accent : "#1e293b";
        roundRect(ctx, b.x, b.y, b.w, b.h, 8);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 13px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(b.lbl, b.x + b.w * 0.5, b.y + b.h * 0.5);
      }
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "bold 14px monospace";
      ctx.fillText(`${volPct}%`, x0 + 498, 185);

      // Station quick-select grid
      ctx.textAlign = "left";
      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 12px monospace";
      ctx.fillText("STATIONS", x0, 248);
      for (let s = 0; s < Math.min(6, stList.length); s++) {
        const col = s % 2;
        const row = Math.floor(s / 2);
        const sx = x0 + col * 312;
        const sy = 264 + row * 56;
        const sel = s === curIdx;
        ui.hitZones.push({ id: `rad_st_${s}`, x: sx, y: sy, w: 296, h: 46 });
        ctx.fillStyle = sel ? "rgba(249,115,22,0.22)" : "#141a26";
        roundRect(ctx, sx, sy, 296, 46, 8);
        ctx.fill();
        if (sel) { ctx.strokeStyle = accent; ctx.lineWidth = 1.5; ctx.stroke(); }
        ctx.fillStyle = sel ? "#ffffff" : "#cbd5e1";
        ctx.font = "bold 14px sans-serif";
        ctx.fillText(`${s + 1}. ${stList[s].name.slice(0, 24)}`, sx + 14, sy + 23);
      }
    } else if (ui.activeTab === "nav") {
      ctx.fillStyle = "#141a26";
      roundRect(ctx, x0, 60, cw, 368, 14);
      ctx.fill();

      const surf = ApexSim.Track && ApexSim.Track.getSurfaceInfo ? ApexSim.Track.getSurfaceInfo(sim.pos.x, sim.pos.y) : null;
      const kmPos = surf && surf.onExpressway ? (surf.s / 1000) : 0;
      const totalKm = (ApexSim.Track && ApexSim.Track.EXPRESSWAY_LENGTH_M ? ApexSim.Track.EXPRESSWAY_LENGTH_M : 55000) / 1000;
      const locLabel = surf && surf.onExpressway ? `BHARAT EXPRESSWAY · KM ${kmPos.toFixed(2)}` : "HOME RESIDENCE DRIVEWAY";

      let nextTollStr = "All Toll Plazas Cleared";
      if (ApexSim.Track && ApexSim.Track.TOLL_PLAZAS && surf) {
        for (const pl of ApexSim.Track.TOLL_PLAZAS) {
          if (pl.sCenter > surf.s) {
            nextTollStr = `${pl.shortName} · ${((pl.sCenter - surf.s) / 1000).toFixed(2)} km ahead`;
            break;
          }
        }
      }

      ctx.textAlign = "left";
      ctx.fillStyle = accent;
      ctx.font = "bold 13px monospace";
      ctx.fillText("ACTIVE ROUTE", x0 + 24, 96);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText(locLabel, x0 + 24, 132);

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "bold 16px sans-serif";
      ctx.fillText(`Next Toll: ${nextTollStr}`, x0 + 24, 174);
      ctx.fillText(`Remaining Corridor: ${Math.max(0, totalKm - kmPos).toFixed(2)} km`, x0 + 24, 208);

      // Route progress bar
      const prog = M.clamp(kmPos / totalKm, 0, 1);
      ctx.fillStyle = "#1e293b";
      roundRect(ctx, x0 + 24, 250, cw - 48, 18, 9);
      ctx.fill();
      ctx.fillStyle = accent;
      roundRect(ctx, x0 + 24, 250, Math.max(18, (cw - 48) * prog), 18, 9);
      ctx.fill();

      ctx.fillStyle = "#94a3b8";
      ctx.font = "13px monospace";
      ctx.fillText(`KM 0`, x0 + 24, 290);
      ctx.textAlign = "right";
      ctx.fillText(`KM ${totalKm.toFixed(0)}`, x0 + cw - 24, 290);
    } else if (ui.activeTab === "vehicle") {
      ctx.fillStyle = "#141a26";
      roundRect(ctx, x0, 60, cw, 368, 14);
      ctx.fill();
      const fuelPct = Math.round(((sim.drivetrain.fuelLiters || 0) / Math.max(1, sim.spec.engine.fuelTankLiters || 90)) * 100);
      const rows = [
        ["VEHICLE", sim.spec.name],
        ["ENGINE", sim.spec.engine.layout],
        ["SPEED / RPM", `${Math.round(sim.speedKmh || 0)} km/h · ${Math.round(sim.drivetrain.rpm || 0)} RPM`],
        ["GEAR / MODE", `Gear ${sim.drivetrain.gear === -1 ? "R" : sim.drivetrain.gear || "N"} · ${(sim.drivetrain.transferMode || "4H").toUpperCase()}`],
        ["FUEL / TEMP", `${fuelPct}% · ${Math.round(sim.drivetrain.coolantTempC || 86)} °C`],
        ["ODOMETER", `${(sim.odometerKm || 0).toFixed(2)} km`],
      ];
      ctx.textAlign = "left";
      for (let i = 0; i < rows.length; i++) {
        const ry = 102 + i * 52;
        ctx.fillStyle = "#94a3b8";
        ctx.font = "bold 12px monospace";
        ctx.fillText(rows[i][0], x0 + 24, ry);
        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 17px sans-serif";
        ctx.fillText(String(rows[i][1]).slice(0, 42), x0 + 170, ry);
      }
    } else if (ui.activeTab === "offroad") {
      ctx.fillStyle = "#141a26";
      roundRect(ctx, x0, 60, cw, 368, 14);
      ctx.fill();
      const pitch = (sim.pitchDeg || 0).toFixed(1);
      const roll = (sim.rollDeg || 0).toFixed(1);
      const tMode = (sim.drivetrain.transferMode || "4H").toUpperCase();
      const terMode = (sim.drivetrain.terrainMode || "normal").toUpperCase();
      const rLock = sim.drivetrain.rearDiffLocked ? "LOCKED" : "AUTO LSD";
      const cLock = sim.drivetrain.centerDiffLocked ? "LOCKED" : "ACTIVE";

      ctx.textAlign = "left";
      ctx.fillStyle = accent;
      ctx.font = "bold 14px monospace";
      ctx.fillText("TERRAIN RESPONSE & 4X4 STATUS", x0 + 24, 100);

      const cards = [
        ["TRANSFER CASE", tMode],
        ["TERRAIN PROGRAM", terMode],
        ["CENTER DIFF", cLock],
        ["REAR DIFF", rLock],
        ["PITCH ANGLE", `${pitch}°`],
        ["ROLL ANGLE", `${roll}°`],
      ];
      for (let i = 0; i < cards.length; i++) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const bx = x0 + 24 + col * 300;
        const by = 128 + row * 94;
        ctx.fillStyle = "#1e293b";
        roundRect(ctx, bx, by, 276, 76, 10);
        ctx.fill();
        ctx.fillStyle = "#94a3b8";
        ctx.font = "bold 11px monospace";
        ctx.fillText(cards[i][0], bx + 16, by + 26);
        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 20px sans-serif";
        ctx.fillText(cards[i][1], bx + 16, by + 54);
      }
    }

    ui.tex.needsUpdate = true;
  }

  function handleTouch(parts, sim, cx, cy) {
    const ui = parts && parts.infotainment;
    if (!ui || !ui.hitZones) return false;
    for (let i = 0; i < ui.hitZones.length; i++) {
      const z = ui.hitZones[i];
      if (cx >= z.x && cx <= z.x + z.w && cy >= z.y && cy <= z.y + z.h) {
        if (z.id.startsWith("tab_")) {
          ui.activeTab = z.id.slice(4);
          renderInfotainment(parts, sim);
          return true;
        }
        const radio = ApexSim._radio;
        if (!radio) {
          ui.radioError = "Audio system unavailable";
          renderInfotainment(parts, sim);
          return true;
        }
        try {
          if (z.id === "rad_play") radio.togglePlay();
          else if (z.id === "rad_prev") radio.prevStation();
          else if (z.id === "rad_next") radio.nextStation();
          else if (z.id === "rad_vdown") radio.setVolume(Math.max(0, (radio.getState().volume || 0) - 0.1));
          else if (z.id === "rad_vup") radio.setVolume(Math.min(1, (radio.getState().volume || 0) + 0.1));
          else if (z.id.startsWith("rad_st_")) radio.selectStation(Number(z.id.slice(7)), true);
          ui.radioError = "";
        } catch (_) {
          ui.radioError = "Radio playback error";
        }
        renderInfotainment(parts, sim);
        return true;
      }
    }
    return false;
  }

  ApexSim.DefenderDisplays = {
    CLUSTER_W,
    CLUSTER_H,
    INFO_W,
    INFO_H,
    createClusterDisplay,
    createInfotainmentDisplay,
    renderCluster,
    renderInfotainment,
    handleTouch,
  };
})(window);
