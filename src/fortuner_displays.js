// Fortuner 2021 Cockpit Displays: Central Vertical TFT MID + 8-inch Touchscreen Infotainment
(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const M = ApexSim.Math;

  const MID_W = 256;
  const MID_H = 416;
  const INFO_W = 768;
  const INFO_H = 480;

  const MID_PAGES = ["drive", "fuel", "trip", "odo", "vehicle"];
  const MID_LABELS = {
    drive: "DRIVE INFO",
    fuel: "FUEL ECONOMY",
    trip: "TRIP INFO",
    odo: "ODOMETER",
    vehicle: "VEHICLE INFO",
  };

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function formatDuration(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(s / 60);
    const sec = s % 60;
    const h = Math.floor(m / 60);
    if (h > 0) return `${h}:${String(m % 60).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
    return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }

  function getOrCreateTelemetry(parts, sim) {
    if (!parts.custom.fortunerTel) {
      const initFuel = sim.drivetrain && typeof sim.drivetrain.fuelLiters === "number" ? sim.drivetrain.fuelLiters : 80;
      const initOdo = sim.drivetrain && typeof sim.drivetrain.odometerKm === "number" ? sim.drivetrain.odometerKm : 0;
      parts.custom.fortunerTel = {
        midPageIdx: 0,
        lastOdoKm: initOdo,
        lastFuelL: initFuel,
        lastMs: performance.now(),
        tripAKm: 0,
        tripBKm: 0,
        tripAFuelL: 0,
        tripStartMs: performance.now(),
        totalFuelUsedL: 0,
        totalDistKm: 0,
        instKmL: null,
        avgKmL: null,
        brightness: 1, // 0: DIM, 1: NORMAL, 2: BRIGHT
      };
    }
    const t = parts.custom.fortunerTel;
    const now = performance.now();
    const dtSec = Math.max(0.01, (now - t.lastMs) * 0.001);
    t.lastMs = now;

    const curOdo = sim.drivetrain && typeof sim.drivetrain.odometerKm === "number" ? sim.drivetrain.odometerKm : t.lastOdoKm;
    const curFuel = sim.drivetrain && typeof sim.drivetrain.fuelLiters === "number" ? sim.drivetrain.fuelLiters : t.lastFuelL;

    const dKm = Math.max(0, curOdo - t.lastOdoKm);
    const dFuel = Math.max(0, t.lastFuelL - curFuel);
    t.lastOdoKm = curOdo;
    t.lastFuelL = curFuel;

    if (dKm > 0) {
      t.tripAKm += dKm;
      t.tripBKm += dKm;
      t.totalDistKm += dKm;
    }
    if (dFuel > 0) {
      t.tripAFuelL += dFuel;
      t.totalFuelUsedL += dFuel;
    }

    // Instantaneous fuel economy from simulated fuel flow or speed/throttle
    const spd = Math.abs(sim.speedKmh || 0);
    if (dFuel > 1e-6 && dKm > 1e-6) {
      const rawInst = M.clamp(dKm / dFuel, 0.5, 40.0);
      t.instKmL = t.instKmL == null ? rawInst : t.instKmL + (rawInst - t.instKmL) * 0.25;
    } else if (spd > 2) {
      const lph = sim.drivetrain && typeof sim.drivetrain.fuelRateLph === "number"
        ? Math.max(0.8, sim.drivetrain.fuelRateLph)
        : (2.2 + (sim.rawControls && sim.rawControls.throttle ? sim.rawControls.throttle * 14.0 : 0));
      const rawInst = M.clamp(spd / lph, 1.0, 35.0);
      t.instKmL = t.instKmL == null ? rawInst : t.instKmL + (rawInst - t.instKmL) * 0.2;
    } else {
      t.instKmL = 0;
    }

    if (t.totalFuelUsedL > 0.0005 && t.totalDistKm > 0.002) {
      t.avgKmL = M.clamp(t.totalDistKm / t.totalFuelUsedL, 1.0, 35.0);
    } else if (t.instKmL > 0.5 && spd > 2) {
      t.avgKmL = t.avgKmL == null ? t.instKmL : t.avgKmL + (t.instKmL - t.avgKmL) * 0.05;
    }

    return t;
  }

  function createMidDisplay() {
    const canvas = document.createElement("canvas");
    canvas.width = MID_W;
    canvas.height = MID_H;
    const ctx = canvas.getContext("2d");
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return { canvas, ctx, tex, lastKey: "" };
  }

  function createInfotainmentDisplay() {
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
      activeTab: "radio", // Default page: RADIO / MUSIC PLAYER
      radioError: "",
      hitZones: [],
      lastKey: "",
    };
  }

  function renderMid(parts, sim) {
    const mid = parts.cluster;
    if (!mid || !mid.ctx) return;
    const t = getOrCreateTelemetry(parts, sim);
    const page = MID_PAGES[t.midPageIdx % MID_PAGES.length];
    const ctx = mid.ctx;

    // Background: Toyota Fortuner Optitron dark navy TFT
    const bg = ctx.createLinearGradient(0, 0, 0, MID_H);
    bg.addColorStop(0, "#050b16");
    bg.addColorStop(0.5, "#091529");
    bg.addColorStop(1, "#040912");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, MID_W, MID_H);

    // Subtle blue frame
    ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, MID_W - 8, MID_H - 8);

    // Header: Gear badge + Page Title + 5 page dots
    const gearPfx = sim.controls && sim.controls.gearboxMode === "manual" ? "M" : "D";
    const gStr = sim.drivetrain.gear === -1 ? "R" : sim.drivetrain.gear === 0 ? "N" : `${gearPfx}${sim.drivetrain.gear}`;
    ctx.fillStyle = "#0284c7";
    roundRect(ctx, 14, 14, 52, 36, 8);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 22px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(gStr, 40, 32);

    ctx.textAlign = "left";
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 12px sans-serif";
    ctx.fillText(MID_LABELS[page], 76, 26);

    // Page indicator dots
    for (let i = 0; i < MID_PAGES.length; i++) {
      ctx.fillStyle = i === t.midPageIdx ? "#38bdf8" : "#334155";
      ctx.beginPath();
      ctx.arc(82 + i * 16, 44, i === t.midPageIdx ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(14, 62);
    ctx.lineTo(MID_W - 14, 62);
    ctx.stroke();

    const fuelL = sim.drivetrain && typeof sim.drivetrain.fuelLiters === "number" ? sim.drivetrain.fuelLiters : 0;
    const tankL = (sim.spec && sim.spec.engine && sim.spec.engine.fuelTankLiters) || 80;
    const fuelPct = Math.round((fuelL / Math.max(1, tankL)) * 100);
    const tempC = Math.round(sim.drivetrain.coolantTempC || 88);
    const spd = Math.round(Math.abs(sim.speedKmh || 0));
    const odoKm = (sim.drivetrain && typeof sim.drivetrain.odometerKm === "number") ? sim.drivetrain.odometerKm : t.totalDistKm;
    const dteStr = t.avgKmL ? `${Math.round(fuelL * t.avgKmL)} km` : "-- km";

    const drawRow = (label, val, y, accentVal) => {
      ctx.textAlign = "left";
      ctx.fillStyle = "#94a3b8";
      ctx.font = "12px sans-serif";
      ctx.fillText(label, 18, y);
      ctx.textAlign = "right";
      ctx.fillStyle = accentVal || "#f8fafc";
      ctx.font = "bold 16px monospace";
      ctx.fillText(val, MID_W - 18, y);
    };

    if (page === "drive") {
      ctx.textAlign = "center";
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 64px monospace";
      ctx.fillText(String(spd), MID_W / 2, 134);
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 14px sans-serif";
      ctx.fillText("KM/H", MID_W / 2, 174);

      drawRow("GEAR", gStr, 224, "#38bdf8");
      const mode = (sim.drivetrain.terrainMode || "normal").toUpperCase();
      drawRow("DRIVE MODE", mode, 264);
      const drv = (sim.drivetrain.transferMode || "4H").toUpperCase();
      drawRow("DRIVETRAIN", drv, 304, "#38bdf8");
    } else if (page === "fuel") {
      const avgStr = t.avgKmL ? `${t.avgKmL.toFixed(1)} km/L` : "--.- km/L";
      const instStr = t.instKmL > 0.2 ? `${t.instKmL.toFixed(1)} km/L` : "--.- km/L";
      const l100Str = t.avgKmL && t.avgKmL > 0.5 ? `${(100 / t.avgKmL).toFixed(1)} L/100` : "--.- L/100";

      ctx.textAlign = "center";
      ctx.fillStyle = "#94a3b8";
      ctx.font = "12px sans-serif";
      ctx.fillText("AVG FUEL ECONOMY", MID_W / 2, 92);
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 32px monospace";
      ctx.fillText(avgStr, MID_W / 2, 128);

      // Instant economy bar
      const barFrac = M.clamp((t.instKmL || 0) / 25, 0, 1);
      ctx.fillStyle = "#1e293b";
      roundRect(ctx, 20, 158, MID_W - 40, 12, 6);
      ctx.fill();
      ctx.fillStyle = "#0ea5e9";
      if (barFrac > 0.02) {
        roundRect(ctx, 20, 158, (MID_W - 40) * barFrac, 12, 6);
        ctx.fill();
      }

      drawRow("INSTANT", instStr, 206);
      drawRow("CONSUMPTION", l100Str, 248);
      drawRow("RANGE (DTE)", dteStr, 290, "#38bdf8");
    } else if (page === "trip") {
      const tripAvg = t.tripAFuelL > 0.0005 && t.tripAKm > 0.002 ? `${M.clamp(t.tripAKm / t.tripAFuelL, 1, 35).toFixed(1)} km/L` : "--.- km/L";
      const durStr = formatDuration(performance.now() - t.tripStartMs);
      drawRow("TRIP A", `${t.tripAKm.toFixed(2)} km`, 112, "#38bdf8");
      drawRow("TRIP B", `${t.tripBKm.toFixed(2)} km`, 164);
      drawRow("TRIP AVG", tripAvg, 216);
      drawRow("ELAPSED", durStr, 268);
    } else if (page === "odo") {
      ctx.textAlign = "center";
      ctx.fillStyle = "#94a3b8";
      ctx.font = "12px sans-serif";
      ctx.fillText("TOTAL ODOMETER", MID_W / 2, 98);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 30px monospace";
      ctx.fillText(`${odoKm.toFixed(1)} km`, MID_W / 2, 134);

      drawRow("TRIP A", `${t.tripAKm.toFixed(2)} km`, 200, "#38bdf8");
      drawRow("TRIP B", `${t.tripBKm.toFixed(2)} km`, 246);
      ctx.textAlign = "center";
      ctx.fillStyle = "#64748b";
      ctx.font = "11px sans-serif";
      ctx.fillText("Reset Trip A/B in Infotainment", MID_W / 2, 304);
    } else if (page === "vehicle") {
      drawRow("COOLANT TEMP", `${tempC} °C`, 108, tempC > 105 ? "#ef4444" : "#f8fafc");
      drawRow("FUEL LEVEL", `${fuelPct}% (${Math.round(fuelL)}L)`, 152, fuelPct < 15 ? "#ef4444" : "#38bdf8");
      drawRow("OUTSIDE TEMP", "-- °C", 196, "#64748b");
      const caps = ApexSim.Physics.getElectronicsCapabilities ? ApexSim.Physics.getElectronicsCapabilities(sim) : { absEnabled: true, tcsEnabled: true };
      const warn = fuelPct < 15 ? "LOW FUEL" : (sim.rawControls && sim.rawControls.handbrake) ? "PARK BRAKE" : (!caps.absEnabled || !caps.tcsEnabled) ? "TRACTION OFF" : "SYSTEMS OK";
      const warnCol = fuelPct < 15 || (sim.rawControls && sim.rawControls.handbrake) ? "#f59e0b" : "#22c55e";
      drawRow("STATUS", warn, 246, warnCol);
    }

    // Bottom persistent bar: ODO + Coolant + Fuel
    ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
    ctx.beginPath();
    ctx.moveTo(14, 344);
    ctx.lineTo(MID_W - 14, 344);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 12px monospace";
    ctx.fillText(`ODO ${odoKm.toFixed(1)}km`, 16, 372);
    ctx.textAlign = "right";
    ctx.fillStyle = "#38bdf8";
    ctx.fillText(`FUEL ${fuelPct}%  ${tempC}°C`, MID_W - 16, 372);

    ctx.textAlign = "center";
    ctx.fillStyle = "#64748b";
    ctx.font = "11px sans-serif";
    ctx.fillText("TAP SCREEN FOR NEXT PAGE", MID_W / 2, 398);

    mid.tex.needsUpdate = true;
  }

  function addBtn(ui, id, x, y, w, h, label, active) {
    ui.hitZones.push({ id, x, y, w, h });
    return { x, y, w, h, label, active };
  }

  function drawBtn(ctx, b) {
    ctx.fillStyle = b.active ? "#0284c7" : "#152033";
    roundRect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.strokeStyle = b.active ? "#38bdf8" : "rgba(148,163,184,0.22)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = b.active ? "#ffffff" : "#cbd5e1";
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2);
  }

  function renderInfotainment(parts, sim) {
    const ui = parts.infotainment;
    if (!ui || !ui.ctx) return;
    const ctx = ui.ctx;
    const t = getOrCreateTelemetry(parts, sim);
    ui.hitZones = [];

    // Toyota Fortuner 8-inch dark sapphire background
    const bg = ctx.createLinearGradient(0, 0, INFO_W, INFO_H);
    bg.addColorStop(0, "#070c16");
    bg.addColorStop(1, "#0d1729");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, INFO_W, INFO_H);

    // Top bar
    ctx.fillStyle = "#0a1220";
    ctx.fillRect(0, 0, INFO_W, 56);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 56);
    ctx.lineTo(INFO_W, 56);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText("TOYOTA FORTUNER · 8\" AUDIO", 20, 28);

    const tabs = [
      { id: "tab_radio", key: "radio", label: "RADIO" },
      { id: "tab_nav", key: "nav", label: "NAV" },
      { id: "tab_vehicle", key: "vehicle", label: "VEHICLE" },
      { id: "tab_settings", key: "settings", label: "SETTINGS" },
    ];
    for (let i = 0; i < tabs.length; i++) {
      const tb = tabs[i];
      drawBtn(ctx, addBtn(ui, tb.id, 300 + i * 114, 10, 104, 36, tb.label, ui.activeTab === tb.key));
    }

    const radio = ApexSim._radio;
    const rState = radio && radio.getState ? radio.getState() : null;

    if (ui.activeTab === "radio") {
      ctx.fillStyle = "#101b2e";
      roundRect(ctx, 22, 74, INFO_W - 44, 152, 14);
      ctx.fill();
      ctx.strokeStyle = "rgba(56,189,248,0.3)";
      ctx.stroke();

      const stList = (rState && rState.stations) || [];
      const curIdx = (rState && rState.stationIndex) || 0;
      const stName = stList[curIdx] ? stList[curIdx].name : "Radio Unavailable";
      const isPlaying = !!(rState && (rState.wantPlaying || rState.playing));
      const volPct = rState ? Math.round((rState.volume || 0) * 100) : 0;

      ctx.textAlign = "left";
      ctx.fillStyle = isPlaying ? "#22c55e" : "#38bdf8";
      ctx.font = "bold 13px monospace";
      ctx.fillText(isPlaying ? "● LIVE PLAYBACK" : "❚❚ PAUSED", 42, 104);

      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 26px sans-serif";
      ctx.fillText(stName.slice(0, 30), 42, 138);

      if (ui.radioError) {
        ctx.fillStyle = "#f87171";
        ctx.font = "12px sans-serif";
        ctx.fillText(ui.radioError, 42, 162);
      }

      drawBtn(ctx, addBtn(ui, "rad_prev", 42, 174, 100, 40, "⏮ PREV", false));
      drawBtn(ctx, addBtn(ui, "rad_play", 152, 174, 130, 40, isPlaying ? "❚❚ PAUSE" : "▶ PLAY", isPlaying));
      drawBtn(ctx, addBtn(ui, "rad_next", 292, 174, 100, 40, "NEXT ⏭", false));
      drawBtn(ctx, addBtn(ui, "rad_vdown", 430, 174, 80, 40, "VOL -", false));
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "bold 15px monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${volPct}%`, 550, 194);
      drawBtn(ctx, addBtn(ui, "rad_vup", 590, 174, 80, 40, "VOL +", false));

      ctx.textAlign = "left";
      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 12px monospace";
      ctx.fillText("STATIONS", 24, 248);
      const maxShow = Math.min(6, stList.length);
      for (let s = 0; s < maxShow; s++) {
        const col = s % 2;
        const row = Math.floor(s / 2);
        const sx = 22 + col * 366;
        const sy = 266 + row * 64;
        const active = s === curIdx;
        ui.hitZones.push({ id: `rad_st_${s}`, x: sx, y: sy, w: 356, h: 54 });
        ctx.fillStyle = active ? "rgba(2,132,199,0.28)" : "#101b2e";
        roundRect(ctx, sx, sy, 356, 54, 10);
        ctx.fill();
        ctx.strokeStyle = active ? "#38bdf8" : "rgba(148,163,184,0.16)";
        ctx.stroke();
        ctx.fillStyle = active ? "#ffffff" : "#cbd5e1";
        ctx.font = "bold 15px sans-serif";
        ctx.fillText(`${s + 1}. ${stList[s].name.slice(0, 26)}`, sx + 16, sy + 27);
      }
    } else if (ui.activeTab === "nav") {
      ctx.fillStyle = "#101b2e";
      roundRect(ctx, 22, 74, INFO_W - 44, 382, 14);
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
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 13px monospace";
      ctx.fillText("ACTIVE ROUTE", 46, 110);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 26px sans-serif";
      ctx.fillText(locLabel, 46, 148);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "16px sans-serif";
      ctx.fillText(`Next Toll: ${nextTollStr}`, 46, 198);
      ctx.fillText(`Remaining Corridor: ${Math.max(0, totalKm - kmPos).toFixed(2)} km`, 46, 232);

      const prog = M.clamp(kmPos / Math.max(1, totalKm), 0, 1);
      ctx.fillStyle = "#1e293b";
      roundRect(ctx, 46, 276, INFO_W - 92, 14, 7);
      ctx.fill();
      ctx.fillStyle = "#0284c7";
      roundRect(ctx, 46, 276, Math.max(18, (INFO_W - 92) * prog), 14, 7);
      ctx.fill();
    } else if (ui.activeTab === "vehicle") {
      const spd = Math.round(Math.abs(sim.speedKmh || 0));
      const rpm = Math.round(sim.drivetrain.rpm || 0);
      const fuelL = sim.drivetrain.fuelLiters || 0;
      const tankL = (sim.spec && sim.spec.engine && sim.spec.engine.fuelTankLiters) || 80;
      const fuelPct = Math.round((fuelL / Math.max(1, tankL)) * 100);
      const tempC = Math.round(sim.drivetrain.coolantTempC || 88);
      const gearPfx = sim.controls && sim.controls.gearboxMode === "manual" ? "M" : "D";
      const gStr = sim.drivetrain.gear === -1 ? "R" : sim.drivetrain.gear === 0 ? "N" : `${gearPfx}${sim.drivetrain.gear}`;

      const cards = [
        { lbl: "SPEED", val: `${spd} km/h` },
        { lbl: "ENGINE RPM", val: `${rpm}` },
        { lbl: "GEAR", val: gStr },
        { lbl: "COOLANT", val: `${tempC} °C` },
        { lbl: "FUEL", val: `${fuelPct}% (${Math.round(fuelL)}L)` },
        { lbl: "TRIP A / B", val: `${t.tripAKm.toFixed(1)} / ${t.tripBKm.toFixed(1)} km` },
      ];
      for (let i = 0; i < cards.length; i++) {
        const cx = 22 + (i % 3) * 246;
        const cy = 74 + Math.floor(i / 3) * 124;
        ctx.fillStyle = "#101b2e";
        roundRect(ctx, cx, cy, 234, 110, 12);
        ctx.fill();
        ctx.textAlign = "left";
        ctx.fillStyle = "#94a3b8";
        ctx.font = "bold 12px monospace";
        ctx.fillText(cards[i].lbl, cx + 16, cy + 30);
        ctx.fillStyle = "#38bdf8";
        ctx.font = "bold 22px sans-serif";
        ctx.fillText(cards[i].val, cx + 16, cy + 72);
      }

      // MID & Trip controls
      drawBtn(ctx, addBtn(ui, "mid_next", 22, 344, 234, 52, `MID: ${MID_LABELS[MID_PAGES[t.midPageIdx]]}`, false));
      drawBtn(ctx, addBtn(ui, "rst_trip_a", 268, 344, 234, 52, "RESET TRIP A", false));
      drawBtn(ctx, addBtn(ui, "rst_trip_b", 514, 344, 232, 52, "RESET TRIP B", false));
    } else if (ui.activeTab === "settings") {
      ctx.fillStyle = "#101b2e";
      roundRect(ctx, 22, 74, INFO_W - 44, 382, 14);
      ctx.fill();

      ctx.textAlign = "left";
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 14px monospace";
      ctx.fillText("DISPLAY BRIGHTNESS", 46, 116);
      const bNames = ["DIM", "NORMAL", "BRIGHT"];
      for (let i = 0; i < 3; i++) {
        drawBtn(ctx, addBtn(ui, `set_bri_${i}`, 46 + i * 160, 144, 144, 48, bNames[i], t.brightness === i));
      }

      ctx.textAlign = "left";
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 14px monospace";
      ctx.fillText("AUDIO & TELEMETRY", 46, 240);
      const isMuted = !!(rState && rState.muted);
      drawBtn(ctx, addBtn(ui, "set_mute", 46, 268, 220, 48, isMuted ? "AUDIO: MUTED" : "AUDIO: ACTIVE", !isMuted));
      drawBtn(ctx, addBtn(ui, "mid_next", 282, 268, 260, 48, `CYCLE MID (${MID_LABELS[MID_PAGES[t.midPageIdx]]})`, false));
    }

    ui.tex.needsUpdate = true;
  }

  function applyBrightness(parts, lvl) {
    const val = lvl === 0 ? 0.62 : lvl === 2 ? 1.15 : 0.92;
    if (parts.custom.clusterMat) parts.custom.clusterMat.emissiveIntensity = val;
    if (parts.custom.infoMat) parts.custom.infoMat.emissiveIntensity = val;
  }

  function handleTouch(parts, sim, px, py) {
    const ui = parts.infotainment;
    if (!ui || !ui.hitZones) return false;
    const t = getOrCreateTelemetry(parts, sim);

    for (const z of ui.hitZones) {
      if (px >= z.x && px <= z.x + z.w && py >= z.y && py <= z.y + z.h) {
        if (z.id.startsWith("tab_")) {
          ui.activeTab = z.id.slice(4);
          renderInfotainment(parts, sim);
          return true;
        }
        if (z.id === "mid_next") {
          t.midPageIdx = (t.midPageIdx + 1) % MID_PAGES.length;
          renderMid(parts, sim);
          renderInfotainment(parts, sim);
          return true;
        }
        if (z.id === "rst_trip_a") {
          t.tripAKm = 0;
          t.tripAFuelL = 0;
          t.tripStartMs = performance.now();
          renderMid(parts, sim);
          renderInfotainment(parts, sim);
          return true;
        }
        if (z.id === "rst_trip_b") {
          t.tripBKm = 0;
          renderMid(parts, sim);
          renderInfotainment(parts, sim);
          return true;
        }
        if (z.id.startsWith("set_bri_")) {
          t.brightness = Number(z.id.slice(8));
          applyBrightness(parts, t.brightness);
          renderInfotainment(parts, sim);
          return true;
        }
        const radio = ApexSim._radio;
        if (z.id === "set_mute") {
          if (radio && radio.toggleMute) radio.toggleMute();
          renderInfotainment(parts, sim);
          return true;
        }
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

  function cycleMidPage(parts, sim) {
    const t = getOrCreateTelemetry(parts, sim);
    t.midPageIdx = (t.midPageIdx + 1) % MID_PAGES.length;
    renderMid(parts, sim);
    renderInfotainment(parts, sim);
  }

  ApexSim.FortunerDisplays = {
    MID_W,
    MID_H,
    INFO_W,
    INFO_H,
    MID_PAGES,
    createMidDisplay,
    createInfotainmentDisplay,
    renderMid,
    renderInfotainment,
    handleTouch,
    cycleMidPage,
  };
})(window);
