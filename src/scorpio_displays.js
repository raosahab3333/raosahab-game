(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const M = ApexSim.Math;

  const CLUSTER_W = 1024;
  const CLUSTER_H = 320;
  const INFO_W = 768;
  const INFO_H = 512;

  const DIAL_START = Math.PI * 0.75; // 135 deg (7:30 o'clock)
  const DIAL_SWEEP = Math.PI * 1.5;  // 270 deg clockwise

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function skewCardPath(ctx, x, y, w, h, skewPx) {
    ctx.beginPath();
    ctx.moveTo(x + skewPx, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - skewPx, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
  }

  function getClusterThemePalette(themeId) {
    if (themeId === "trailhead") {
      return {
        midBgTop: "#15100c",
        midBgBot: "#080605",
        accent: "#f97316",
        accentSoft: "rgba(249,115,22,0.28)",
        dialRing: "#7c2d12",
        barFill: "#fb923c",
      };
    }
    if (themeId === "ice") {
      return {
        midBgTop: "#081726",
        midBgBot: "#040b14",
        accent: "#7dd3fc",
        accentSoft: "rgba(125,211,252,0.28)",
        dialRing: "#1e3a5f",
        barFill: "#38bdf8",
      };
    }
    // Default factory AdrenoX Midnight Blue
    return {
      midBgTop: "#0c1830",
      midBgBot: "#050912",
      accent: "#38bdf8",
      accentSoft: "rgba(56,189,248,0.28)",
      dialRing: "#1e293b",
      barFill: "#38bdf8",
    };
  }

  // Pre-render high-resolution static analogue tachometer & speedometer faces for zero per-frame dial overhead
  function buildClusterStaticLayer(canvas, themeId) {
    const ctx = canvas.getContext("2d");
    const pal = getClusterThemePalette(themeId);

    ctx.clearRect(0, 0, CLUSTER_W, CLUSTER_H);
    ctx.fillStyle = "#05070b";
    ctx.fillRect(0, 0, CLUSTER_W, CLUSTER_H);

    // Central 7-inch TFT MID housing panel
    const midGrad = ctx.createLinearGradient(0, 14, 0, CLUSTER_H - 14);
    midGrad.addColorStop(0, pal.midBgTop);
    midGrad.addColorStop(1, pal.midBgBot);
    ctx.fillStyle = midGrad;
    roundRectPath(ctx, 326, 14, 372, CLUSTER_H - 28, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Blue/cyan horizontal divider under MID header (matches factory reference photo)
    const hdrLine = ctx.createLinearGradient(340, 0, 684, 0);
    hdrLine.addColorStop(0, "rgba(56,189,248,0.04)");
    hdrLine.addColorStop(0.5, pal.accent);
    hdrLine.addColorStop(1, "rgba(56,189,248,0.04)");
    ctx.strokeStyle = hdrLine;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(340, 44);
    ctx.lineTo(684, 44);
    ctx.stroke();

    // Helper for drawing authentic circular analogue dial face
    const drawAnalogueDial = (cx, cy, R, maxVal, majorStep, minorCount, redFrom, labelText, labelDiv) => {
      // Deep dial face radial gradient
      const rg = ctx.createRadialGradient(cx, cy, R * 0.15, cx, cy, R);
      rg.addColorStop(0, "#101622");
      rg.addColorStop(0.76, "#090d14");
      rg.addColorStop(1, "#04060a");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();

      // Subtle machined metallic outer ring
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx, cy, R - 2, 0, Math.PI * 2);
      ctx.stroke();

      // Inner blue-slate guide arc (factory cluster ring)
      ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, R - 24, DIAL_START, DIAL_START + DIAL_SWEEP);
      ctx.stroke();

      // Fine minor + bold major tick marks
      const numMajors = Math.round(maxVal / majorStep);
      const totalSub = numMajors * minorCount;
      for (let i = 0; i <= totalSub; i++) {
        const frac = i / totalSub;
        const val = frac * maxVal;
        const ang = DIAL_START + frac * DIAL_SWEEP;
        const isMajor = i % minorCount === 0;
        const isMid = !isMajor && minorCount >= 4 && i % Math.floor(minorCount / 2) === 0;
        const inRed = redFrom !== null && val >= redFrom;

        const rOuter = R - 8;
        const rInner = isMajor ? R - 23 : isMid ? R - 18 : R - 14;
        ctx.strokeStyle = inRed ? "#ef4444" : isMajor ? "#f8fafc" : "rgba(226, 232, 240, 0.58)";
        ctx.lineWidth = isMajor ? 2.8 : isMid ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner);
        ctx.lineTo(cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
        ctx.stroke();
      }

      // Crisp bold white numerals positioned along inner circle
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const rNum = R - 39;
      for (let i = 0; i <= numMajors; i++) {
        const val = i * majorStep;
        const ang = DIAL_START + (val / maxVal) * DIAL_SWEEP;
        const nx = cx + Math.cos(ang) * rNum;
        const ny = cy + Math.sin(ang) * rNum;
        const inRed = redFrom !== null && val >= redFrom;
        ctx.fillStyle = inRed ? "#fca5a5" : "#f1f5f9";
        ctx.font = numMajors <= 8 ? "700 22px 'Segoe UI', Arial, sans-serif" : "700 17px 'Segoe UI', Arial, sans-serif";
        ctx.fillText(String(labelDiv ? Math.round(val / labelDiv) : val), nx, ny);
      }

      // Unit sub-label ("x 1000 rpm" / "km/h")
      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 12px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(labelText, cx, cy - 42);
    };

    // Left: 0..7 x1000 rpm Tachometer (red zone at 5..7)
    drawAnalogueDial(178, 162, 128, 7000, 1000, 5, 5000, "x 1000 rpm", 1000);
    // Right: 0..220 km/h Speedometer
    drawAnalogueDial(846, 162, 128, 220, 20, 4, null, "km/h", null);
  }

  function createClusterDisplay() {
    const canvas = document.createElement("canvas");
    canvas.width = CLUSTER_W;
    canvas.height = CLUSTER_H;
    const staticCanvas = document.createElement("canvas");
    staticCanvas.width = CLUSTER_W;
    staticCanvas.height = CLUSTER_H;
    buildClusterStaticLayer(staticCanvas, "adrenox");

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;

    return {
      canvas,
      ctx: canvas.getContext("2d"),
      tex,
      staticCanvas,
      bakedTheme: "adrenox",
    };
  }

  function createInfotainmentDisplay() {
    const canvas = document.createElement("canvas");
    canvas.width = INFO_W;
    canvas.height = INFO_H;
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;

    return {
      canvas,
      ctx: canvas.getContext("2d"),
      tex,
      uiState: {
        page: "home", // "home" | "radio" | "music" | "phone" | "vehicle" | "settings"
        radioPageOffset: 0,
        eqPreset: "SONY 3D",
        phoneNotice: "",
        phoneNoticeUntil: 0,
      },
    };
  }

  function drawGaugeNeedle(ctx, cx, cy, angle, len, hubR) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    // Subtle glowing pointer aura
    ctx.shadowColor = "rgba(186, 230, 253, 0.7)";
    ctx.shadowBlur = 7;

    // Tapered pure white Mahindra needle
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.moveTo(-12, -3.2);
    ctx.lineTo(len, -1.0);
    ctx.lineTo(len + 4, 0);
    ctx.lineTo(len, 1.0);
    ctx.lineTo(-12, 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    // Sculpted dark metallic + silver bezel center hub cap
    const capGrad = ctx.createRadialGradient(-3, -3, 2, 0, 0, hubR);
    capGrad.addColorStop(0, "#334155");
    capGrad.addColorStop(0.75, "#0f172a");
    capGrad.addColorStop(1, "#020617");
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.arc(0, 0, hubR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, hubR - 1, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  function drawSegmentedMiniGauge(ctx, x, y, w, leftLbl, rightLbl, frac, fillColor, warnColor) {
    const f = M.clamp(frac, 0, 1);
    const segs = 8;
    const gap = 2.5;
    const innerW = w - 38;
    const segW = (innerW - (segs - 1) * gap) / segs;

    ctx.textBaseline = "middle";
    ctx.font = "700 12px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = warnColor || "#cbd5e1";
    ctx.fillText(leftLbl, x, y + 6);

    ctx.textAlign = "right";
    ctx.fillStyle = "#cbd5e1";
    ctx.fillText(rightLbl, x + w, y + 6);

    const startX = x + 19;
    const litCount = Math.round(f * segs);
    for (let i = 0; i < segs; i++) {
      const sx = startX + i * (segW + gap);
      const isLit = i < litCount;
      ctx.fillStyle = isLit ? (warnColor || fillColor) : "rgba(148,163,184,0.18)";
      roundRectPath(ctx, sx, y + 2, segW, 8, 2);
      ctx.fill();
    }
  }

  function renderCluster(parts, sim) {
    const cl = parts.cluster;
    if (!cl || !cl.ctx) return;
    const ctx = cl.ctx;
    const themeId = (sim.setup && sim.setup.clusterTheme) || "adrenox";
    if (cl.bakedTheme !== themeId) {
      buildClusterStaticLayer(cl.staticCanvas, themeId);
      cl.bakedTheme = themeId;
    }

    const pal = getClusterThemePalette(themeId);
    const caps = ApexSim.Physics.getElectronicsCapabilities(sim);

    // 1. Copy crisp pre-baked dual dial backdrop
    ctx.drawImage(cl.staticCanvas, 0, 0);

    // 2. MID Top Header (Time, Screen Title, Ambient Temp, Turn Arrows)
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    ctx.textBaseline = "middle";
    ctx.font = "600 13px 'Segoe UI', Arial, sans-serif";
    ctx.fillStyle = "#cbd5e1";
    ctx.textAlign = "left";
    ctx.fillText(`${hh}:${mm}`, 346, 28);

    ctx.textAlign = "center";
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 13px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("<   Drive & Fuel Info   >", 512, 28);

    ctx.textAlign = "right";
    ctx.fillStyle = "#cbd5e1";
    ctx.fillText("26°C", 678, 28);

    // Turn indicators (flanking header in green)
    const blinkOn = sim.lighting.indicatorPhase < 0.5;
    if ((sim.lighting.leftIndicator || sim.lighting.hazards) && blinkOn) {
      ctx.fillStyle = "#22c55e";
      ctx.beginPath();
      ctx.moveTo(318, 28); ctx.lineTo(332, 20); ctx.lineTo(332, 36);
      ctx.closePath(); ctx.fill();
    }
    if ((sim.lighting.rightIndicator || sim.lighting.hazards) && blinkOn) {
      ctx.fillStyle = "#22c55e";
      ctx.beginPath();
      ctx.moveTo(706, 28); ctx.lineTo(692, 20); ctx.lineTo(692, 36);
      ctx.closePath(); ctx.fill();
    }

    // 3. MID Central Telemetry Card (Digital Speed + Fuel Economy Range + 4XPLOR)
    roundRectPath(ctx, 344, 54, 336, 130, 8);
    ctx.fillStyle = "rgba(15, 29, 56, 0.72)";
    ctx.fill();
    ctx.strokeStyle = pal.accentSoft;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Left half of MID card: crisp digital km/h + Shift advice
    ctx.textAlign = "center";
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 44px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(String(Math.round(sim.speedKmh)), 424, 102);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 12px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("km/h", 424, 134);

    if (sim.drivetrain.shiftAdvice === "UP") {
      ctx.fillStyle = "#f97316";
      ctx.font = "700 12px 'Segoe UI', Arial, sans-serif";
      ctx.fillText("▲ SHIFT UP", 424, 68);
    } else if (sim.cruiseControl && sim.cruiseControl.enabled) {
      ctx.fillStyle = "#4ade80";
      ctx.font = "700 12px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(`CRUISE ${Math.round(sim.cruiseControl.targetKmh)}`, 424, 68);
    } else {
      ctx.fillStyle = pal.accent;
      ctx.font = "600 11px 'Segoe UI', Arial, sans-serif";
      ctx.fillText("DIGITAL SPEED", 424, 68);
    }

    // Subtle vertical divider inside MID card
    ctx.strokeStyle = "rgba(148,163,184,0.20)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(504, 66);
    ctx.lineTo(504, 172);
    ctx.stroke();

    // Right half of MID card: Factory "Fuel Economy" Range + Avg + Blue Consumption Bar + 4XPLOR
    const fuelPct = M.clamp(sim.drivetrain.fuelLiters / Math.max(1, sim.spec.engine.fuelTankLiters), 0, 1);
    const estRangeKm = Math.round(sim.drivetrain.fuelLiters * 12.2);
    const instEconomy = sim.speedKmh > 6
      ? M.clamp(16.5 - sim.rawControls.throttle * 7.5 - Math.max(0, sim.speedKmh - 95) * 0.05, 5.2, 19.4)
      : 0.0;

    ctx.textAlign = "left";
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 12px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("Fuel Economy", 518, 70);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 12px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("Range", 518, 96);
    ctx.fillText("Instant", 518, 120);

    ctx.textAlign = "right";
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 16px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(`${estRangeKm} km`, 666, 96);
    ctx.fillText(sim.speedKmh > 6 ? `${instEconomy.toFixed(1)} km/l` : "--.- km/l", 666, 120);

    // Blue instant fuel bar graph (signature graphic in reference photo)
    roundRectPath(ctx, 518, 138, 148, 8, 3);
    ctx.fillStyle = "rgba(148,163,184,0.18)";
    ctx.fill();
    const ecoFrac = sim.speedKmh > 6 ? M.clamp(instEconomy / 20, 0.08, 1) : 0.04;
    roundRectPath(ctx, 518, 138, 148 * ecoFrac, 8, 3);
    ctx.fillStyle = pal.barFill;
    ctx.fill();

    ctx.textAlign = "left";
    ctx.fillStyle = pal.accent;
    ctx.font = "700 12px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(`${sim.drivetrain.transferMode} · ${sim.drivetrain.terrainMode.toUpperCase()}`, 518, 166);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 11px monospace";
    ctx.fillText(`${Math.round(sim.drivetrain.rpm)} RPM`, 356, 166);

    // 4. Warning Telltales + Odometer row
    const odoKm = Number(sim.odometerKm || 0).toFixed(1);
    ctx.textAlign = "right";
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 13px monospace";
    ctx.fillText(`ODO ${odoKm} km`, 674, 214);

    // Active Telltale Pills on left of ODO row (and inside analogue dials!)
    const drawBadge = (bx, by, txt, col, bg) => {
      roundRectPath(ctx, bx, by - 10, 48, 20, 4);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = col;
      ctx.font = "700 10px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(txt, bx + 24, by + 0.5);
    };
    let ttX = 346;
    if (sim.lighting.headlights > 0) {
      const hi = sim.lighting.headlights === 2;
      drawBadge(ttX, 214, hi ? "HIGH" : "LOW", hi ? "#60a5fa" : "#4ade80", "rgba(15,23,42,0.85)");
      ttX += 54;
    }
    if (!caps.absEnabled || sim.absActive) {
      drawBadge(ttX, 214, "ABS", sim.absActive ? "#38bdf8" : "#f59e0b", "rgba(120,53,15,0.35)");
      ttX += 54;
    }
    if (caps.tcsSupported && (!caps.tcsEnabled || sim.tcsActive)) {
      drawBadge(ttX, 214, "TCS", sim.tcsActive ? "#38bdf8" : "#f59e0b", "rgba(120,53,15,0.35)");
    }

    // Dial lower-corner telltales (Engine warning inside Tach, Park Brake inside Speedo)
    if (!sim.drivetrain.engineRunning || sim.damagePct > 65) {
      drawBadge(154, 244, "ENG", "#f59e0b", "rgba(120,53,15,0.4)");
    }
    if (sim.rawControls.handbrake > 0.1) {
      drawBadge(822, 244, "( ! )", "#ef4444", "rgba(127,29,29,0.5)");
    }

    // 5. Bottom Factory Status Strip: Fuel E..F | Giant Gear | Coolant C..H
    const fuelWarn = fuelPct < 0.15 ? "#ef4444" : fuelPct < 0.25 ? "#f59e0b" : null;
    drawSegmentedMiniGauge(ctx, 344, 266, 126, "E", "F", fuelPct, "#f8fafc", fuelWarn);

    const tempC = sim.drivetrain.coolantTempC || 88;
    const tempFrac = M.clamp((tempC - 40) / 80, 0.08, 1);
    const tempWarn = tempC > 108 ? "#ef4444" : null;
    drawSegmentedMiniGauge(ctx, 554, 266, 126, "C", "H", tempFrac, "#f8fafc", tempWarn);

    // Center Gear Indicator ("R", "N", "D1".."D6", "M1".."M6")
    const gearPfx = sim.controls.gearboxMode === "manual" ? "M" : "D";
    const gStr = sim.drivetrain.gear === -1 ? "R" : sim.drivetrain.gear === 0 ? "N" : `${gearPfx}${sim.drivetrain.gear}`;
    ctx.textAlign = "center";
    ctx.fillStyle = sim.drivetrain.gear === -1 ? "#f87171" : "#f8fafc";
    ctx.font = "700 32px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(gStr, 512, 272);

    // 6. Analogue Pointer Needles (Left: RPM 0..7000, Right: Speed 0..220 km/h)
    const rpmFrac = M.clamp((sim.drivetrain.rpm || 0) / 7000, 0, 1);
    const rpmAng = DIAL_START + rpmFrac * DIAL_SWEEP;
    drawGaugeNeedle(ctx, 178, 162, rpmAng, 102, 17);

    const spdFrac = M.clamp((sim.speedKmh || 0) / 220, 0, 1);
    const spdAng = DIAL_START + spdFrac * DIAL_SWEEP;
    drawGaugeNeedle(ctx, 846, 162, spdAng, 102, 17);

    // 7. Subtle protective acrylic glass reflection sheen across upper dial lens
    const sheen = ctx.createLinearGradient(0, 0, CLUSTER_W * 0.65, CLUSTER_H * 0.7);
    sheen.addColorStop(0, "rgba(255,255,255,0.03)");
    sheen.addColorStop(0.35, "rgba(255,255,255,0.01)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, CLUSTER_W, CLUSTER_H);

    cl.tex.needsUpdate = true;
  }

  // ==================== 8-INCH ADRENOX INFOTAINMENT UI ====================

  function drawTopBar(ictx, uiState, radioState) {
    ictx.fillStyle = "#060b16";
    ictx.fillRect(0, 0, INFO_W, 44);

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");

    ictx.textBaseline = "middle";
    ictx.textAlign = "left";
    ictx.fillStyle = "#e2e8f0";
    ictx.font = "700 17px 'Segoe UI', Arial, sans-serif";
    ictx.fillText(`28 NOV · ${hh}:${mm}`, 20, 22);

    // Signal strength bars + BT badge
    for (let b = 0; b < 4; b++) {
      ictx.fillStyle = b < 3 ? "#e2e8f0" : "rgba(226,232,240,0.3)";
      ictx.fillRect(184 + b * 6, 28 - (b + 1) * 3.5, 4, (b + 1) * 3.5);
    }
    ictx.fillStyle = "#38bdf8";
    ictx.font = "700 12px 'Segoe UI', Arial, sans-serif";
    ictx.fillText("5G  BT", 218, 22);

    // Top-right quick buttons: Speaker/Mute, Profile, Settings Gear, Home
    const isMuted = radioState && (radioState.muted || radioState.volume === 0);
    const drawIconBtn = (x, label, active) => {
      roundRectPath(ictx, x, 6, 46, 32, 7);
      ictx.fillStyle = active ? "rgba(56,189,248,0.22)" : "rgba(255,255,255,0.05)";
      ictx.fill();
      if (active) {
        ictx.strokeStyle = "#38bdf8";
        ictx.lineWidth = 1.5;
        ictx.stroke();
      }
      ictx.textAlign = "center";
      ictx.fillStyle = active ? "#ffffff" : "#cbd5e1";
      ictx.font = "700 16px 'Segoe UI', Arial, sans-serif";
      ictx.fillText(label, x + 23, 23);
    };

    drawIconBtn(540, isMuted ? "🔇" : "🔊", isMuted);
    drawIconBtn(594, "👤", false);
    drawIconBtn(648, "⚙", uiState.page === "settings");
    drawIconBtn(702, "⌂", uiState.page === "home");

    // Top AdrenoX Menu Strip (y = 44..80 — always 100% unobstructed above HUD cards!)
    ictx.fillStyle = "#080f1e";
    ictx.fillRect(0, 44, INFO_W, 36);
    ictx.strokeStyle = "rgba(56, 189, 248, 0.22)";
    ictx.lineWidth = 1;
    ictx.beginPath();
    ictx.moveTo(0, 80);
    ictx.lineTo(INFO_W, 80);
    ictx.stroke();

    const tabs = [
      { id: "home", lbl: "HOME" },
      { id: "radio", lbl: "RADIO" },
      { id: "music", lbl: "MUSIC" },
      { id: "phone", lbl: "PHONE" },
      { id: "vehicle", lbl: "4XPLOR" },
      { id: "settings", lbl: "SETTINGS" },
    ];
    const startX = 18;
    const tabW = 116;
    const gap = 7;
    for (let i = 0; i < tabs.length; i++) {
      const t = tabs[i];
      const tx = startX + i * (tabW + gap);
      const active = uiState.page === t.id;
      roundRectPath(ictx, tx, 48, tabW, 28, 6);
      ictx.fillStyle = active ? "rgba(79, 70, 229, 0.62)" : "rgba(255, 255, 255, 0.05)";
      ictx.fill();
      if (active) {
        ictx.strokeStyle = "#818cf8";
        ictx.lineWidth = 1.5;
        ictx.stroke();
      }
      ictx.textAlign = "center";
      ictx.fillStyle = active ? "#ffffff" : "#94a3b8";
      ictx.font = "700 13px 'Segoe UI', Arial, sans-serif";
      ictx.fillText(t.lbl, tx + tabW * 0.5, 62);
    }
  }

  function drawBottomClimateBar(ictx, uiState) {
    const y0 = INFO_H - 50;
    ictx.fillStyle = "#050914";
    ictx.fillRect(0, y0, INFO_W, 50);
    ictx.strokeStyle = "rgba(148, 163, 184, 0.18)";
    ictx.lineWidth = 1;
    ictx.beginPath();
    ictx.moveTo(0, y0);
    ictx.lineTo(INFO_W, y0);
    ictx.stroke();

    ictx.textBaseline = "middle";
    ictx.textAlign = "left";
    ictx.fillStyle = "#e2e8f0";
    ictx.font = "600 18px 'Segoe UI', Arial, sans-serif";
    ictx.fillText("LO°C  ↗", 24, y0 + 25);

    ictx.textAlign = "center";
    ictx.fillStyle = "#64748b";
    ictx.font = "600 13px 'Segoe UI', Arial, sans-serif";
    ictx.fillText(`ADRENOX · ${uiState.page.toUpperCase()}   ▲`, INFO_W * 0.5, y0 + 25);

    ictx.textAlign = "right";
    ictx.fillStyle = "#e2e8f0";
    ictx.font = "600 18px 'Segoe UI', Arial, sans-serif";
    ictx.fillText("5  ✦  LO°C", INFO_W - 24, y0 + 25);
  }

  function renderHomePage(ictx, radioState) {
    const cardY = 96;
    const cardH = 342;
    const skew = 22;

    // 1. Left Card: Purple-Indigo "Radio" Tile (matches ref_infotainment.jpg!)
    const gRadio = ictx.createLinearGradient(30, cardY, 270, cardY + cardH);
    gRadio.addColorStop(0, "#7c3aed");
    gRadio.addColorStop(0.55, "#5b21b6");
    gRadio.addColorStop(1, "#3730a3");
    skewCardPath(ictx, 30, cardY, 240, cardH, skew);
    ictx.fillStyle = gRadio;
    ictx.fill();
    ictx.strokeStyle = "rgba(196,181,253,0.35)";
    ictx.lineWidth = 1.5;
    ictx.stroke();

    ictx.textAlign = "left";
    ictx.textBaseline = "middle";
    ictx.fillStyle = "#ffffff";
    ictx.font = "600 28px 'Segoe UI', Arial, sans-serif";
    ictx.fillText("Radio", 62, cardY + 42);

    const stName = radioState && radioState.station ? radioState.station.name : "Hindi Gold Radio";
    const stGenre = radioState && radioState.station ? radioState.station.genre : "Hindi Classics";
    const stStatus = radioState ? radioState.statusText : "OFF";
    const isPlaying = radioState && (radioState.wantPlaying || radioState.status === "live");

    // Radio LIVE pill
    roundRectPath(ictx, 58, cardY + 68, 92, 24, 12);
    ictx.fillStyle = radioState && radioState.status === "live" ? "rgba(34,197,94,0.28)" : "rgba(15,23,42,0.45)";
    ictx.fill();
    ictx.textAlign = "center";
    ictx.fillStyle = radioState && radioState.status === "live" ? "#86efac" : "#e2e8f0";
    ictx.font = "700 12px 'Segoe UI', Arial, sans-serif";
    ictx.fillText(`● ${stStatus}`, 104, cardY + 80);

    // Transport Controls inside Radio Tile (|<  ■/▶  >|)
    ictx.fillStyle = "#ffffff";
    ictx.font = "700 28px 'Segoe UI', Arial, sans-serif";
    ictx.fillText("⏮", 84, cardY + 178);
    roundRectPath(ictx, 122, cardY + 150, 52, 52, 26);
    ictx.fillStyle = "rgba(255,255,255,0.22)";
    ictx.fill();
    ictx.fillStyle = "#ffffff";
    ictx.font = "700 24px 'Segoe UI', Arial, sans-serif";
    ictx.fillText(isPlaying ? "❚❚" : "▶", 148, cardY + 177);
    ictx.font = "700 28px 'Segoe UI', Arial, sans-serif";
    ictx.fillText("⏭", 210, cardY + 178);

    // Bottom frequency/station name on Radio Tile
    ictx.textAlign = "left";
    ictx.fillStyle = "#f8fafc";
    ictx.font = "700 16px 'Segoe UI', Arial, sans-serif";
    ictx.fillText(stName.length > 18 ? stName.slice(0, 17) + "…" : stName, 44, cardY + 278);
    ictx.fillStyle = "#ddd6fe";
    ictx.font = "500 13px 'Segoe UI', Arial, sans-serif";
    ictx.fillText(stGenre, 44, cardY + 302);

    // 2. Center Card: Deep Royal Blue "Music" Tile
    const gMusic = ictx.createLinearGradient(264, cardY, 504, cardY + cardH);
    gMusic.addColorStop(0, "#2563eb");
    gMusic.addColorStop(0.55, "#1d4ed8");
    gMusic.addColorStop(1, "#1e3a8a");
    skewCardPath(ictx, 264, cardY, 240, cardH, skew);
    ictx.fillStyle = gMusic;
    ictx.fill();
    ictx.strokeStyle = "rgba(147,197,253,0.35)";
    ictx.lineWidth = 1.5;
    ictx.stroke();

    ictx.textAlign = "left";
    ictx.fillStyle = "#ffffff";
    ictx.font = "600 28px 'Segoe UI', Arial, sans-serif";
    ictx.fillText("Music", 298, cardY + 42);

    ictx.textAlign = "center";
    ictx.fillStyle = "#ffffff";
    ictx.font = "700 28px 'Segoe UI', Arial, sans-serif";
    ictx.fillText("⏮", 318, cardY + 178);
    ictx.font = "700 34px 'Segoe UI', Arial, sans-serif";
    ictx.fillText(isPlaying ? "❚❚" : "▶", 384, cardY + 178);
    ictx.font = "700 28px 'Segoe UI', Arial, sans-serif";
    ictx.fillText("⏭", 446, cardY + 178);

    ictx.textAlign = "left";
    ictx.fillStyle = "#bfdbfe";
    ictx.font = "600 14px 'Segoe UI', Arial, sans-serif";
    ictx.fillText("Sony 3D Audio Stage", 282, cardY + 286);

    // 3. Right Card: Bright Cyan-Azure "Phone" Tile
    const gPhone = ictx.createLinearGradient(498, cardY, 738, cardY + cardH);
    gPhone.addColorStop(0, "#0ea5e9");
    gPhone.addColorStop(0.6, "#0284c7");
    gPhone.addColorStop(1, "#0369a1");
    skewCardPath(ictx, 498, cardY, 240, cardH, skew);
    ictx.fillStyle = gPhone;
    ictx.fill();
    ictx.strokeStyle = "rgba(186,230,253,0.40)";
    ictx.lineWidth = 1.5;
    ictx.stroke();

    ictx.textAlign = "left";
    ictx.fillStyle = "#ffffff";
    ictx.font = "600 28px 'Segoe UI', Arial, sans-serif";
    ictx.fillText("Phone", 532, cardY + 42);

    // Stylized Bluetooth phone glyph cluster matching ref_infotainment.jpg
    ictx.textAlign = "center";
    ictx.fillStyle = "rgba(255,255,255,0.92)";
    ictx.font = "700 44px 'Segoe UI', Arial, sans-serif";
    ictx.fillText("📞  📱  👤", 614, cardY + 178);
    ictx.textAlign = "left";
    ictx.fillStyle = "#e0f2fe";
    ictx.font = "600 14px 'Segoe UI', Arial, sans-serif";
    ictx.fillText("BT Connected · Driver", 516, cardY + 286);
  }

  function renderRadioPage(ictx, uiState, radioState) {
    const stations = (radioState && radioState.stations) || [];
    const curStation = (radioState && radioState.station) || { id: "", name: "Indian Radio", genre: "Live" };
    const statusText = (radioState && radioState.statusText) || "OFF";
    const isPlaying = radioState && (radioState.wantPlaying || radioState.status === "live" || radioState.status === "buffering");
    const volPct = radioState ? Math.round((radioState.volume || 0) * 100) : 70;

    // Left Now-Playing AdrenoX Purple-Blue Card (x: 20..286, y: 92..448)
    const npGrad = ictx.createLinearGradient(20, 92, 286, 448);
    npGrad.addColorStop(0, "#4c1d95");
    npGrad.addColorStop(0.5, "#1e1b4b");
    npGrad.addColorStop(1, "#0f172a");
    roundRectPath(ictx, 20, 92, 266, 356, 12);
    ictx.fillStyle = npGrad;
    ictx.fill();
    ictx.strokeStyle = "rgba(167,139,250,0.4)";
    ictx.lineWidth = 1.5;
    ictx.stroke();

    ictx.textBaseline = "middle";
    ictx.textAlign = "left";
    ictx.fillStyle = "#c4b5fd";
    ictx.font = "700 13px 'Segoe UI', Arial, sans-serif";
    ictx.fillText("ADRENOX INDIAN RADIO", 36, 114);

    // LIVE Badge
    roundRectPath(ictx, 36, 134, 108, 26, 13);
    ictx.fillStyle = radioState && radioState.status === "live" ? "rgba(34,197,94,0.28)" : radioState && radioState.status === "error" ? "rgba(239,68,68,0.28)" : "rgba(255,255,255,0.12)";
    ictx.fill();
    ictx.textAlign = "center";
    ictx.fillStyle = radioState && radioState.status === "live" ? "#4ade80" : radioState && radioState.status === "error" ? "#fca5a5" : "#e2e8f0";
    ictx.font = "700 12px 'Segoe UI', Arial, sans-serif";
    ictx.fillText(`● ${statusText}`, 90, 147);

    // Active station title & genre
    ictx.textAlign = "left";
    ictx.fillStyle = "#ffffff";
    ictx.font = "700 22px 'Segoe UI', Arial, sans-serif";
    const sNm = curStation.name;
    ictx.fillText(sNm.length > 20 ? sNm.slice(0, 19) + "…" : sNm, 36, 194);
    ictx.fillStyle = "#93c5fd";
    ictx.font = "600 15px 'Segoe UI', Arial, sans-serif";
    ictx.fillText(curStation.genre || "Indian FM", 36, 222);

    // Transport Buttons (Prev, Play/Pause, Next)
    const drawCircleBtn = (cx, cy, r, lbl, active) => {
      ictx.beginPath();
      ictx.arc(cx, cy, r, 0, Math.PI * 2);
      ictx.fillStyle = active ? "#6366f1" : "rgba(255,255,255,0.14)";
      ictx.fill();
      ictx.strokeStyle = active ? "#a5b4fc" : "rgba(255,255,255,0.22)";
      ictx.lineWidth = 1.5;
      ictx.stroke();
      ictx.textAlign = "center";
      ictx.fillStyle = "#ffffff";
      ictx.font = r > 26 ? "700 22px 'Segoe UI', Arial, sans-serif" : "700 18px 'Segoe UI', Arial, sans-serif";
      ictx.fillText(lbl, cx, cy + 1);
    };
    drawCircleBtn(76, 302, 24, "⏮", false);
    drawCircleBtn(153, 302, 32, isPlaying ? "❚❚" : "▶", isPlaying);
    drawCircleBtn(230, 302, 24, "⏭", false);

    // Volume Bar + "-" / "+" Controls
    ictx.textAlign = "left";
    ictx.fillStyle = "#cbd5e1";
    ictx.font = "600 13px 'Segoe UI', Arial, sans-serif";
    ictx.fillText(`VOLUME ${radioState && radioState.muted ? "MUTED" : volPct + "%"}`, 36, 368);

    roundRectPath(ictx, 36, 388, 40, 34, 8);
    ictx.fillStyle = "rgba(255,255,255,0.12)";
    ictx.fill();
    ictx.textAlign = "center";
    ictx.fillStyle = "#ffffff";
    ictx.font = "700 20px 'Segoe UI', Arial, sans-serif";
    ictx.fillText("−", 56, 405);

    roundRectPath(ictx, 228, 388, 40, 34, 8);
    ictx.fillStyle = "rgba(255,255,255,0.12)";
    ictx.fill();
    ictx.fillStyle = "#ffffff";
    ictx.fillText("+", 248, 405);

    roundRectPath(ictx, 86, 400, 132, 10, 5);
    ictx.fillStyle = "rgba(255,255,255,0.15)";
    ictx.fill();
    roundRectPath(ictx, 86, 400, 132 * (volPct / 100), 10, 5);
    ictx.fillStyle = "#818cf8";
    ictx.fill();

    // Right Column: Station Selector List (6 rows per page + page ▲/▼)
    roundRectPath(ictx, 302, 92, 446, 356, 12);
    ictx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ictx.fill();
    ictx.strokeStyle = "rgba(56,189,248,0.24)";
    ictx.lineWidth = 1.2;
    ictx.stroke();

    ictx.textAlign = "left";
    ictx.fillStyle = "#e2e8f0";
    ictx.font = "700 14px 'Segoe UI', Arial, sans-serif";
    const totalPages = Math.max(1, Math.ceil(stations.length / 6));
    const pageIdx = M.clamp(uiState.radioPageOffset || 0, 0, totalPages - 1);
    ictx.fillText(`STATIONS (${stations.length}) · PAGE ${pageIdx + 1}/${totalPages}`, 318, 114);

    // Up / Down pagination pills
    roundRectPath(ictx, 646, 98, 42, 30, 6);
    ictx.fillStyle = "rgba(56,189,248,0.18)";
    ictx.fill();
    ictx.textAlign = "center";
    ictx.fillStyle = "#e2e8f0";
    ictx.font = "700 14px 'Segoe UI', Arial, sans-serif";
    ictx.fillText("▲", 667, 113);

    roundRectPath(ictx, 694, 98, 42, 30, 6);
    ictx.fillStyle = "rgba(56,189,248,0.18)";
    ictx.fill();
    ictx.fillStyle = "#e2e8f0";
    ictx.fillText("▼", 715, 113);

    const startIdx = pageIdx * 6;
    for (let r = 0; r < 6; r++) {
      const s = stations[startIdx + r];
      if (!s) break;
      const ry = 136 + r * 50;
      const isCur = s.id === curStation.id;
      roundRectPath(ictx, 314, ry, 422, 44, 8);
      ictx.fillStyle = isCur ? "rgba(99, 102, 241, 0.36)" : "rgba(255, 255, 255, 0.04)";
      ictx.fill();
      if (isCur) {
        ictx.strokeStyle = "#818cf8";
        ictx.lineWidth = 1.5;
        ictx.stroke();
      }
      ictx.textAlign = "left";
      ictx.fillStyle = isCur ? "#ffffff" : "#e2e8f0";
      ictx.font = "700 16px 'Segoe UI', Arial, sans-serif";
      ictx.fillText(s.name, 328, ry + 22);

      ictx.textAlign = "right";
      ictx.fillStyle = isCur ? "#a5b4fc" : "#94a3b8";
      ictx.font = "600 13px 'Segoe UI', Arial, sans-serif";
      ictx.fillText(s.genre, 722, ry + 22);
    }
  }

  function renderMusicPage(ictx, uiState, radioState) {
    const g = ictx.createLinearGradient(24, 76, 744, 428);
    g.addColorStop(0, "#172554");
    g.addColorStop(1, "#090f20");
    roundRectPath(ictx, 24, 76, 720, 352, 14);
    ictx.fillStyle = g;
    ictx.fill();
    ictx.strokeStyle = "rgba(59,130,246,0.35)";
    ictx.lineWidth = 1.5;
    ictx.stroke();

    const stName = radioState && radioState.station ? radioState.station.name : "Indian Radio Stream";
    const isPlaying = radioState && (radioState.wantPlaying || radioState.status === "live");

    ictx.textBaseline = "middle";
    ictx.textAlign = "left";
    ictx.fillStyle = "#60a5fa";
    ictx.font = "700 14px 'Segoe UI', Arial, sans-serif";
    ictx.fillText("MEDIA PLAYER · SONY 12-SPEAKER 3D", 48, 110);

    ictx.fillStyle = "#ffffff";
    ictx.font = "700 28px 'Segoe UI', Arial, sans-serif";
    ictx.fillText(stName, 48, 152);
    ictx.fillStyle = "#93c5fd";
    ictx.font = "600 16px 'Segoe UI', Arial, sans-serif";
    ictx.fillText(`Audio Mode: ${uiState.eqPreset}   ·   Status: ${(radioState && radioState.statusText) || "OFF"}`, 48, 188);

    // Subtle animated spectrum visualizer bars
    const phase = Date.now() * 0.005;
    for (let i = 0; i < 20; i++) {
      const h = isPlaying ? 16 + Math.abs(Math.sin(phase + i * 0.55)) * 52 : 10;
      roundRectPath(ictx, 48 + i * 32, 290 - h, 18, h, 4);
      ictx.fillStyle = isPlaying ? "#38bdf8" : "rgba(148,163,184,0.22)";
      ictx.fill();
    }

    // Play/Prev/Next + EQ preset cycle
    const btnRowY = 362;
    const drawBtn = (x, w, lbl, hi) => {
      roundRectPath(ictx, x, btnRowY - 24, w, 48, 10);
      ictx.fillStyle = hi ? "#2563eb" : "rgba(255,255,255,0.12)";
      ictx.fill();
      ictx.textAlign = "center";
      ictx.fillStyle = "#ffffff";
      ictx.font = "700 18px 'Segoe UI', Arial, sans-serif";
      ictx.fillText(lbl, x + w * 0.5, btnRowY);
    };
    drawBtn(48, 92, "⏮ PREV", false);
    drawBtn(156, 130, isPlaying ? "❚❚ PAUSE" : "▶ PLAY", isPlaying);
    drawBtn(302, 92, "NEXT ⏭", false);
    drawBtn(454, 260, `SOUND STAGE: ${uiState.eqPreset}`, false);
  }

  function renderPhonePage(ictx, uiState) {
    roundRectPath(ictx, 24, 76, 720, 352, 14);
    ictx.fillStyle = "rgba(8, 22, 42, 0.92)";
    ictx.fill();
    ictx.strokeStyle = "rgba(14,165,233,0.35)";
    ictx.lineWidth = 1.5;
    ictx.stroke();

    ictx.textBaseline = "middle";
    ictx.textAlign = "left";
    ictx.fillStyle = "#38bdf8";
    ictx.font = "700 14px 'Segoe UI', Arial, sans-serif";
    ictx.fillText("BLUETOOTH HANDSFREE · DRIVER PHONE CONNECTED", 48, 110);

    if (uiState.phoneNotice && Date.now() < uiState.phoneNoticeUntil) {
      roundRectPath(ictx, 48, 138, 672, 42, 8);
      ictx.fillStyle = "rgba(34,197,94,0.20)";
      ictx.fill();
      ictx.fillStyle = "#86efac";
      ictx.font = "700 16px 'Segoe UI', Arial, sans-serif";
      ictx.fillText(uiState.phoneNotice, 66, 159);
    }

    const contacts = [
      { name: "Home Residence", num: "Speed Dial 1 · Residence Gate", tag: "CALL" },
      { name: "NHAI Highway Helpline", num: "1033 · Toll & Expressway Assist", tag: "CALL" },
      { name: "Emergency SOS", num: "112 · Vehicle Accident Assist", tag: "SOS" },
    ];
    for (let i = 0; i < contacts.length; i++) {
      const c = contacts[i];
      const ry = 198 + i * 72;
      roundRectPath(ictx, 48, ry, 672, 58, 10);
      ictx.fillStyle = "rgba(255,255,255,0.06)";
      ictx.fill();
      ictx.textAlign = "left";
      ictx.fillStyle = "#ffffff";
      ictx.font = "700 19px 'Segoe UI', Arial, sans-serif";
      ictx.fillText(c.name, 68, ry + 20);
      ictx.fillStyle = "#94a3b8";
      ictx.font = "500 14px 'Segoe UI', Arial, sans-serif";
      ictx.fillText(c.num, 68, ry + 42);

      roundRectPath(ictx, 606, ry + 11, 96, 36, 8);
      ictx.fillStyle = c.tag === "SOS" ? "#dc2626" : "#0284c7";
      ictx.fill();
      ictx.textAlign = "center";
      ictx.fillStyle = "#ffffff";
      ictx.font = "700 14px 'Segoe UI', Arial, sans-serif";
      ictx.fillText(c.tag, 654, ry + 29);
    }
  }

  function renderVehicleInfoPage(ictx, sim) {
    roundRectPath(ictx, 24, 76, 720, 352, 14);
    ictx.fillStyle = "rgba(10, 18, 34, 0.94)";
    ictx.fill();
    ictx.strokeStyle = "rgba(56,189,248,0.35)";
    ictx.lineWidth = 1.5;
    ictx.stroke();

    ictx.textBaseline = "middle";
    ictx.textAlign = "left";
    ictx.fillStyle = "#38bdf8";
    ictx.font = "700 14px 'Segoe UI', Arial, sans-serif";
    ictx.fillText("SCORPIO-N 4XPLOR · LIVE VEHICLE INFORMATION", 48, 108);

    const cards = [
      { lbl: "DRIVETRAIN", val: `${sim.drivetrain.transferMode} · ${sim.drivetrain.terrainMode.toUpperCase()}`, col: "#38bdf8" },
      { lbl: "SPEED / RPM", val: `${Math.round(sim.speedKmh)} km/h · ${Math.round(sim.drivetrain.rpm)} RPM`, col: "#f8fafc" },
      { lbl: "TORQUE / BOOST", val: `${Math.round(sim.drivetrain.engineTorqueNm || 0)} Nm · ${(sim.drivetrain.boostBar || 0).toFixed(2)} bar`, col: "#a5b4fc" },
      { lbl: "FUEL / COOLANT", val: `${Math.round((sim.drivetrain.fuelLiters / Math.max(1, sim.spec.engine.fuelTankLiters)) * 100)}% · ${Math.round(sim.drivetrain.coolantTempC)}°C`, col: "#4ade80" },
      { lbl: "TYRE PSI (F / R)", val: `${Math.round(sim.wheels[0].psi || 33)} / ${Math.round(sim.wheels[2].psi || 33)} PSI`, col: "#fde047" },
      { lbl: "PITCH / ROLL", val: `${(sim.pitchDeg || 0).toFixed(1)}° / ${(sim.rollDeg || 0).toFixed(1)}°`, col: "#fb923c" },
    ];
    for (let i = 0; i < cards.length; i++) {
      const colIdx = i % 2;
      const rowIdx = Math.floor(i / 2);
      const cx = 44 + colIdx * 346;
      const cy = 136 + rowIdx * 82;
      roundRectPath(ictx, cx, cy, 330, 68, 10);
      ictx.fillStyle = "rgba(255,255,255,0.05)";
      ictx.fill();
      ictx.strokeStyle = "rgba(148,163,184,0.20)";
      ictx.lineWidth = 1;
      ictx.stroke();
      ictx.textAlign = "left";
      ictx.fillStyle = "#94a3b8";
      ictx.font = "700 12px 'Segoe UI', Arial, sans-serif";
      ictx.fillText(cards[i].lbl, cx + 16, cy + 20);
      ictx.fillStyle = cards[i].col;
      ictx.font = "700 19px 'Segoe UI', Arial, sans-serif";
      ictx.fillText(cards[i].val, cx + 16, cy + 46);
    }
    ictx.textAlign = "left";
    ictx.fillStyle = "#cbd5e1";
    ictx.font = "600 13px 'Segoe UI', Arial, sans-serif";
    ictx.fillText(`LOCATION: ${sim.currentZoneName || "Expressway"}   ·   TAP 4XPLOR TO CYCLE TERRAIN`, 48, 404);
  }

  function renderSettingsPage(ictx, sim, caps, radioState) {
    roundRectPath(ictx, 24, 76, 720, 352, 14);
    ictx.fillStyle = "rgba(10, 18, 34, 0.94)";
    ictx.fill();
    ictx.strokeStyle = "rgba(56,189,248,0.35)";
    ictx.lineWidth = 1.5;
    ictx.stroke();

    ictx.textBaseline = "middle";
    ictx.textAlign = "left";
    ictx.fillStyle = "#38bdf8";
    ictx.font = "700 14px 'Segoe UI', Arial, sans-serif";
    ictx.fillText("ADRENOX SETTINGS (TAP ROW TO TOGGLE)", 48, 108);

    const rows = [
      { lbl: "ABS ANTI-LOCK BRAKING [J]", val: caps.absEnabled ? "ON" : "OFF", col: caps.absEnabled ? "#4ade80" : "#f59e0b" },
      { lbl: "TRACTION CONTROL (TCS) [K]", val: !caps.tcsSupported ? "LOCKED" : caps.tcsEnabled ? "ON" : "OFF", col: caps.tcsEnabled ? "#4ade80" : "#f59e0b" },
      { lbl: "4XPLOR TRANSFER CASE [1/2/3]", val: `${sim.drivetrain.transferMode} · ${sim.drivetrain.terrainMode.toUpperCase()}`, col: "#38bdf8" },
      { lbl: "CLUSTER THEME", val: ((sim.setup && sim.setup.clusterTheme) || "adrenox").toUpperCase(), col: "#a5b4fc" },
      { lbl: "RADIO AUDIO VOLUME", val: radioState && radioState.muted ? "MUTED" : `${Math.round(((radioState && radioState.volume) || 0.7) * 100)}%`, col: "#e2e8f0" },
    ];
    for (let i = 0; i < rows.length; i++) {
      const ry = 132 + i * 56;
      roundRectPath(ictx, 44, ry, 680, 46, 8);
      ictx.fillStyle = "rgba(255,255,255,0.06)";
      ictx.fill();
      ictx.strokeStyle = "rgba(148,163,184,0.22)";
      ictx.lineWidth = 1;
      ictx.stroke();

      ictx.textAlign = "left";
      ictx.fillStyle = "#e2e8f0";
      ictx.font = "700 16px 'Segoe UI', Arial, sans-serif";
      ictx.fillText(rows[i].lbl, 64, ry + 23);

      ictx.textAlign = "right";
      ictx.fillStyle = rows[i].col;
      ictx.font = "700 16px 'Segoe UI', Arial, sans-serif";
      ictx.fillText(rows[i].val, 704, ry + 23);
    }
  }

  function renderInfotainment(parts, sim) {
    const inf = parts.infotainment;
    if (!inf || !inf.ctx) return;
    const ictx = inf.ctx;
    const uiState = inf.uiState;
    const caps = ApexSim.Physics.getElectronicsCapabilities(sim);
    const radio = ApexSim._radio;
    const radioState = radio ? radio.getState() : null;

    // Sync external [U] toggle into settings <-> home cleanly
    if (sim.infotainmentPage === "settings" && uiState.page !== "settings") {
      uiState.page = "settings";
    } else if (sim.infotainmentPage === "map" && uiState.page === "settings") {
      uiState.page = "home";
    }

    // Midnight AdrenoX screen backdrop
    const bg = ictx.createLinearGradient(0, 0, 0, INFO_H);
    bg.addColorStop(0, "#070c18");
    bg.addColorStop(1, "#0b1428");
    ictx.fillStyle = bg;
    ictx.fillRect(0, 0, INFO_W, INFO_H);

    drawTopBar(ictx, uiState, radioState);

    if (uiState.page === "radio") renderRadioPage(ictx, uiState, radioState);
    else if (uiState.page === "music") renderMusicPage(ictx, uiState, radioState);
    else if (uiState.page === "phone") renderPhonePage(ictx, uiState);
    else if (uiState.page === "vehicle") renderVehicleInfoPage(ictx, sim);
    else if (uiState.page === "settings") renderSettingsPage(ictx, sim, caps, radioState);
    else renderHomePage(ictx, radioState);

    drawBottomClimateBar(ictx, uiState);

    // Subtle glass screen reflection highlight
    const refl = ictx.createLinearGradient(0, 0, INFO_W * 0.75, INFO_H * 0.65);
    refl.addColorStop(0, "rgba(255,255,255,0.035)");
    refl.addColorStop(0.4, "rgba(255,255,255,0.01)");
    refl.addColorStop(1, "rgba(255,255,255,0)");
    ictx.fillStyle = refl;
    ictx.fillRect(0, 0, INFO_W, INFO_H);

    inf.tex.needsUpdate = true;
  }

  function handleTouch(parts, sim, cx, cy) {
    if (!parts || !parts.infotainment) return false;
    const uiState = parts.infotainment.uiState;
    const radio = ApexSim._radio;

    // 1. Top status bar buttons
    if (cy < 44) {
      if (cx >= 538 && cx <= 586 && radio) radio.toggleMute();
      else if (cx >= 646 && cx <= 696) { uiState.page = "settings"; sim.infotainmentPage = "settings"; }
      else if (cx >= 700 && cx <= 752) { uiState.page = "home"; sim.infotainmentPage = "home"; }
      renderInfotainment(parts, sim);
      return true;
    }

    // 2. Top AdrenoX Menu Strip (y = 44..82)
    if (cy >= 44 && cy <= 82) {
      const tabs = ["home", "radio", "music", "phone", "vehicle", "settings"];
      const startX = 18;
      const tabW = 116;
      const gap = 7;
      for (let i = 0; i < tabs.length; i++) {
        const tx = startX + i * (tabW + gap);
        if (cx >= tx && cx <= tx + tabW) {
          uiState.page = tabs[i];
          sim.infotainmentPage = tabs[i];
          renderInfotainment(parts, sim);
          return true;
        }
      }
      return false;
    }

    // 3. Page-specific touch targets
    if (uiState.page === "home") {
      if (cx >= 24 && cx <= 268) {
        if (cy >= 230 && cy <= 306 && radio) {
          if (cx < 114) radio.prevStation();
          else if (cx <= 182) radio.togglePlay();
          else radio.nextStation();
        } else {
          uiState.page = "radio";
          sim.infotainmentPage = "radio";
        }
      } else if (cx >= 270 && cx <= 500) {
        if (cy >= 230 && cy <= 306 && radio) {
          if (cx < 348) radio.prevStation();
          else if (cx <= 414) radio.togglePlay();
          else radio.nextStation();
        } else {
          uiState.page = "music";
          sim.infotainmentPage = "music";
        }
      } else if (cx >= 502) {
        uiState.page = "phone";
        sim.infotainmentPage = "phone";
      }
    } else if (uiState.page === "radio" && radio) {
      const st = radio.getState();
      const totalPages = Math.max(1, Math.ceil(st.stations.length / 6));
      if (cx <= 290) {
        // Left player controls
        if (cy >= 264 && cy <= 340) {
          if (cx < 112) radio.prevStation();
          else if (cx <= 192) radio.togglePlay();
          else radio.nextStation();
        } else if (cy >= 380 && cy <= 432) {
          if (cx <= 90) radio.setVolume(st.volume - 0.1);
          else if (cx >= 220) radio.setVolume(st.volume + 0.1);
        }
      } else if (cx >= 302) {
        if (cy >= 94 && cy <= 132) {
          if (cx >= 644 && cx <= 688) uiState.radioPageOffset = Math.max(0, uiState.radioPageOffset - 1);
          else if (cx >= 692 && cx <= 740) uiState.radioPageOffset = Math.min(totalPages - 1, uiState.radioPageOffset + 1);
        } else {
          const r = Math.floor((cy - 136) / 50);
          const idx = (uiState.radioPageOffset || 0) * 6 + r;
          if (r >= 0 && r < 6 && st.stations[idx]) {
            radio.selectStation(st.stations[idx].id, true);
          }
        }
      }
    } else if (uiState.page === "music") {
      if (cy >= 330 && cy <= 395) {
        if (cx < 146 && radio) radio.prevStation();
        else if (cx <= 292 && radio) radio.togglePlay();
        else if (cx <= 400 && radio) radio.nextStation();
        else if (cx >= 450) {
          const modes = ["SONY 3D", "BASS+", "VOCAL"];
          uiState.eqPreset = modes[(modes.indexOf(uiState.eqPreset) + 1) % modes.length];
        }
      }
    } else if (uiState.page === "phone") {
      const labels = ["Home Residence", "NHAI Helpline 1033", "Emergency SOS 112"];
      const r = Math.floor((cy - 198) / 72);
      if (r >= 0 && r < 3) {
        uiState.phoneNotice = `Handsfree Calling: ${labels[r]}...`;
        uiState.phoneNoticeUntil = Date.now() + 4000;
      }
    } else if (uiState.page === "vehicle") {
      const nextMap = { normal: "snow", snow: "mud", mud: "sand", sand: "normal" };
      ApexSim.Physics.setTerrainMode(sim, nextMap[sim.drivetrain.terrainMode] || "normal");
    } else if (uiState.page === "settings") {
      const caps = ApexSim.Physics.getElectronicsCapabilities(sim);
      const r = Math.floor((cy - 132) / 56);
      if (r === 0 && caps.absSupported) {
        ApexSim.Physics.setAbsEnabled(sim, !caps.absEnabled);
      } else if (r === 1 && caps.tcsSupported) {
        ApexSim.Physics.setTcsEnabled(sim, !caps.tcsUserEnabled);
      } else if (r === 2) {
        const order = ["2H", "4H", "4L"];
        const nxt = order[(order.indexOf(sim.drivetrain.transferMode) + 1) % order.length];
        ApexSim.Physics.setTransferMode(sim, nxt);
      } else if (r === 3) {
        const themes = ["adrenox", "trailhead", "ice"];
        const cur = (sim.setup && sim.setup.clusterTheme) || "adrenox";
        sim.setup.clusterTheme = themes[(themes.indexOf(cur) + 1) % themes.length];
        renderCluster(parts, sim);
      } else if (r === 4 && radio) {
        radio.toggleMute();
      }
    }

    renderInfotainment(parts, sim);
    return true;
  }

  function setPage(parts, sim, pageName) {
    if (!parts || !parts.infotainment) return;
    const valid = ["home", "radio", "music", "phone", "vehicle", "settings"];
    if (valid.includes(pageName)) {
      parts.infotainment.uiState.page = pageName;
      sim.infotainmentPage = pageName;
      renderInfotainment(parts, sim);
    }
  }

  ApexSim.ScorpioDisplays = {
    CLUSTER_W,
    CLUSTER_H,
    INFO_W,
    INFO_H,
    createClusterDisplay,
    createInfotainmentDisplay,
    renderCluster,
    renderInfotainment,
    handleTouch,
    setPage,
  };
})(window);
