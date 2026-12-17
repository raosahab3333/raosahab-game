(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const M = ApexSim.Math;

  function createDrivetrainState(spec) {
    const idleRad = (spec.engine.idleRpm * Math.PI) / 30;
    const isAuto = spec.drivetrain.transmissionType === "torque_converter_auto";
    return {
      gear: 1,            // -1 = R, 0 = N, 1..N = forward
      targetGear: 1,
      shiftTimer: 0,
      shiftCooldown: 0,
      rpm: spec.engine.idleRpm,
      omegaE: idleRad,
      boostBar: -0.35,
      throttleEffective: 0,
      clutchEngagement: isAuto ? 0.9 : 1.0,
      clutchTorqueNm: 0,
      tcLocked: false,
      tcSlipRatio: 1.0,
      engineTorqueNm: 0,
      limiterActive: false,
      limiterCutTimer: 0,
      engineRunning: true,
      cranking: false,
      stalled: false,
      transferMode: spec.drivetrain.defaultTransferMode || "4H", // "2H" | "4H" | "4L"
      terrainMode: spec.drivetrain.defaultTerrainMode || "normal", // "normal" | "snow" | "mud" | "sand"
      driveMode: "normal", // "eco" | "normal" | "sport"
      coolantTempC: 86,
      oilTempC: 92,
      fuelLiters: spec.engine.fuelTankLiters,
      fuelRateLph: 0,
      autoClutchActive: false,
      clutchRamp: 1.0,
      lastShiftDir: 0,
      bovTrigger: 0,
      odometerKm: 0,
      shiftAdvice: "",        // "UP" | "DOWN" | ""
      gearWarning: "",        // "" | "OVER-REV BLOCKED" | "STOP FOR REVERSE"
      gearWarningTimer: 0,
      shiftFlashTimer: 0,
      diffLockFront: false,
      diffLockRear: false,
      diffLockCenter: false,
      wheelDriveTorques: [0, 0, 0, 0],
    };
  }

  function getEffectiveDriveType(spec, state) {
    if (spec.drivetrain.driveType === "4WD_SELECTABLE") {
      return state.transferMode === "2H" ? "RWD" : "AWD";
    }
    return spec.drivetrain.driveType;
  }

  function getTotalGearRatio(spec, gear, transferMode = "4H") {
    if (gear === 0) return 0;
    const lowMult = transferMode === "4L" ? (spec.drivetrain.lowRangeRatio || 2.48) : 1.0;
    if (gear < 0) {
      const revRatios = spec.drivetrain.reverseRatios;
      if (revRatios && revRatios.length > 0) {
        const rIdx = Math.min(revRatios.length - 1, Math.abs(gear) - 1);
        return revRatios[rIdx] * spec.drivetrain.finalDrive * lowMult;
      }
      return spec.drivetrain.gearRatios[0] * spec.drivetrain.finalDrive * lowMult;
    }
    const ratios = spec.drivetrain.gearRatios;
    if (gear < 0 || gear >= ratios.length) return 0;
    return ratios[gear] * spec.drivetrain.finalDrive * lowMult;
  }

  function computeDiffLockTorque(diffSpec, axleTorque, wL, wR, iL, iR, tauExtL, tauExtR, isDriveSign, dt, extraLockNm = 0) {
    if (!diffSpec || (diffSpec.type === "open" && extraLockNm <= 0)) return 0;

    let cap = extraLockNm;
    if (diffSpec.type === "viscous") {
      cap += (diffSpec.viscousCoeff || 25) * Math.abs(wL - wR);
    } else if (diffSpec.type === "clutch_lsd") {
      const driven = axleTorque * isDriveSign >= 0;
      const ramp = driven ? (diffSpec.driveLock || 0.5) : (diffSpec.coastLock || 0.3);
      cap += (diffSpec.preloadNm || 0) + ramp * Math.abs(axleTorque) + (diffSpec.viscousCoeff || 0) * Math.abs(wL - wR) * 0.2;
    } else if (diffSpec.type === "torsen") {
      const br = Math.max(1.01, diffSpec.biasRatio || 2.5);
      cap += (diffSpec.preloadNm || 15) + ((br - 1) / (br + 1)) * Math.abs(axleTorque);
    } else if (diffSpec.type === "locked") {
      cap = 40000;
    }

    if (cap <= 0) return 0;

    const baseT = axleTorque * 0.5;
    const wLFree = wL + ((baseT + tauExtL) / iL) * dt;
    const wRFree = wR + ((baseT + tauExtR) / iR) * dt;
    const exactLock = (wLFree - wRFree) / (dt * (1 / iL + 1 / iR));
    return M.clamp(exactLock, -cap, cap);
  }

  /**
   * Step engine, turbo, torque converter / clutch, gearbox, 4WD transfer case, and differentials.
   */
  function stepDrivetrain(dt, spec, state, controls, wheelOmegas, wheelInertias, wheelExtTorques, carSpeedMps, reflectedAxleInertia = 0) {
    const eng = spec.engine;
    const drv = spec.drivetrain;
    const isManualMode = controls.gearboxMode === "manual";
    const isTCAuto = drv.transmissionType === "torque_converter_auto" && !isManualMode;
    const forwardGears = drv.gearRatios.length - 1;
    const idleRad = (eng.idleRpm * Math.PI) / 30;
    state.odometerKm += (Math.abs(carSpeedMps) * dt) / 1000;
    if (state.gearWarningTimer > 0) {
      state.gearWarningTimer = Math.max(0, state.gearWarningTimer - dt);
      if (state.gearWarningTimer <= 0) state.gearWarning = "";
    }
    if (state.shiftFlashTimer > 0) state.shiftFlashTimer = Math.max(0, state.shiftFlashTimer - dt);

    // 1. Engine Startup / Shutdown handling
    state.cranking = false;
    if (!state.engineRunning) {
      if (controls.ignition) {
        state.cranking = true;
        state.omegaE += 24 * dt;
        if (state.omegaE >= idleRad * 0.72) {
          state.engineRunning = true;
          state.stalled = false;
        }
      } else {
        // Friction spin-down to 0 RPM when shut off
        state.omegaE = Math.max(0, state.omegaE - (eng.frictionTorqueBaseNm / eng.inertiaKgM2) * dt);
      }
    } else if (controls.ignition && state.omegaE < idleRad * 0.65) {
      state.cranking = true;
      state.stalled = false;
      state.omegaE += 26 * dt;
    }

    // 2. Drive-mode (Eco / Normal / Sport) & Terrain-mode throttle & shift map adjustments
    let throttleMapped = M.clamp(controls.throttle, 0, 1);
    let upshiftBias = 1.0;
    let downshiftBias = 1.0;
    const isSport = state.driveMode === "sport";
    if (state.driveMode === "eco") {
      throttleMapped = Math.pow(throttleMapped, 1.32) * 0.80;
      upshiftBias *= 0.78;
      downshiftBias *= 0.86;
    } else if (isSport) {
      throttleMapped = Math.pow(throttleMapped, 0.58);
      upshiftBias *= 1.28;
      downshiftBias *= 1.32;
    }
    if (state.terrainMode === "snow") {
      throttleMapped = Math.pow(throttleMapped, 1.45) * 0.85;
      upshiftBias *= 0.82;
    } else if (state.terrainMode === "mud") {
      throttleMapped = Math.pow(throttleMapped, 0.92);
      upshiftBias *= 1.06;
      downshiftBias *= 1.15;
    } else if (state.terrainMode === "sand") {
      throttleMapped = Math.pow(throttleMapped, 0.85);
      upshiftBias *= 1.10;
      downshiftBias *= 1.20;
    }

    // 3. Automatic Gearbox Shift Logic (Manual mode never auto-shifts!)
    if (state.shiftCooldown > 0) state.shiftCooldown = Math.max(0, state.shiftCooldown - dt);

    if (controls.gearboxMode === "auto" && state.shiftTimer <= 0 && state.shiftCooldown <= 0) {
      if (state.gear > 0) {
        const kickdown = throttleMapped > 0.75 ? 1.14 : 1.0;
        const maxUpRpm = isSport
          ? eng.redlineRpm * 0.99
          : (eng.fuelType === "diesel" ? eng.redlineRpm * 0.80 : eng.redlineRpm * 0.95);
        const baseUp = isSport
          ? eng.idleRpm + (maxUpRpm - eng.idleRpm) * (0.48 + 0.52 * throttleMapped)
          : eng.idleRpm + (maxUpRpm - eng.idleRpm) * (0.20 + 0.80 * throttleMapped);
        const redlineCap = isSport ? eng.redlineRpm * 0.985 : eng.redlineRpm * 0.96;
        const upshiftRpm = Math.min(redlineCap, baseUp * upshiftBias);
        // Guarantee ratio-aware hysteresis below post-upshift RPM so 6-speed SUVs never hunt in 2nd/3rd
        const prevRatio = Math.abs(drv.gearRatios[state.gear - 1] || 1);
        const curRatio  = Math.abs(drv.gearRatios[state.gear] || 1);
        const stepRatio = curRatio / Math.max(0.1, prevRatio);
        const rawDown = (eng.idleRpm + (maxUpRpm - eng.idleRpm) * (0.12 + 0.20 * throttleMapped)) * downshiftBias * kickdown;
        const downshiftRpm = Math.min(rawDown, upshiftRpm * stepRatio * 0.82, eng.redlineRpm * 0.58);

        const minGear2Mps = eng.redlineRpm < 3000 ? 1.1 : 2.2;
        if (state.rpm > upshiftRpm && state.gear < forwardGears && throttleMapped > 0.05) {
          state.targetGear = state.gear + 1;
          state.shiftTimer = isSport ? drv.shiftTimeSec * 0.65 : (isTCAuto ? drv.shiftTimeSec * 0.80 : drv.shiftTimeSec);
          state.shiftCooldown = isSport ? 0.42 : 0.45;
          state.lastShiftDir = 1;
          state.shiftFlashTimer = 0.32;
        } else if (state.gear > 1 && (state.rpm < downshiftRpm || Math.abs(carSpeedMps) < minGear2Mps)) {
          state.targetGear = state.gear - 1;
          state.shiftTimer = isSport ? drv.shiftTimeSec * 0.55 : (isTCAuto ? drv.shiftTimeSec * 0.70 : drv.shiftTimeSec * 0.85);
          state.shiftCooldown = isSport ? 0.42 : 0.45;
          state.lastShiftDir = -1;
          state.shiftFlashTimer = 0.32;
        }
      }
    }

    let isShifting = false;
    let autoBlip = 0;
    if (state.shiftTimer > 0) {
      isShifting = true;
      state.shiftTimer -= dt;
      if (state.lastShiftDir < 0 && (controls.autoBlip || isManualMode || isSport)) autoBlip = isSport ? 0.55 : 0.45;
      if (state.shiftTimer <= 0) {
        const prevGear = state.gear;
        state.shiftTimer = 0;
        state.gear = state.targetGear;
        state.shiftFlashTimer = 0.28;
        isShifting = false;
        // Progressive clutch bite ramp when engaging a drive gear from Neutral or low speed
        if (prevGear === 0 || Math.abs(carSpeedMps) < 2.5) {
          state.clutchRamp = 0.08;
        }
      }
    }

    // 4. Engine RPM, Limiter, Turbo & Combustion Torque
    state.rpm = (state.omegaE * 30) / Math.PI;
    // Allow stall only when manual clutch is fully clamped without auto-clutch aid at very low speed
    if (state.engineRunning && state.gear !== 0 && !controls.autoClutch && state.clutchEngagement > 0.75 && state.omegaE < idleRad * 0.35) {
      state.stalled = true;
      state.engineRunning = false;
    } else if (state.engineRunning) {
      state.stalled = false;
    }

    if (state.limiterCutTimer > 0) state.limiterCutTimer -= dt;
    if (state.rpm >= eng.limiterRpm) {
      state.limiterCutTimer = 0.045;
      state.limiterActive = true;
    } else if (state.limiterCutTimer <= 0) {
      state.limiterActive = false;
    }

    let rawThrottle = throttleMapped;
    if (isShifting && state.gear !== 0) {
      rawThrottle = state.lastShiftDir > 0 ? Math.min(rawThrottle, isTCAuto ? 0.55 : 0.20) : Math.max(rawThrottle, autoBlip);
    }
    if (controls.tcsThrottleCut > 0) {
      rawThrottle *= (1 - M.clamp(controls.tcsThrottleCut, 0, 0.90));
    }
    if (state.limiterActive || state.stalled || !state.engineRunning || state.fuelLiters <= 0) {
      rawThrottle = 0;
    }

    let iacThrottle = 0;
    if (state.engineRunning && !state.stalled && state.fuelLiters > 0 && state.rpm < eng.idleRpm + 130) {
      iacThrottle = M.clamp(((eng.idleRpm + 45) - state.rpm) / 210, 0, 0.48);
    }
    state.throttleEffective = Math.max(rawThrottle, iacThrottle);

    // Turbocharger spool dynamics
    let turboMult = 1.0;
    state.bovTrigger = Math.max(0, state.bovTrigger - dt * 4);
    if (eng.turbo && eng.turbo.enabled) {
      const tb = eng.turbo;
      const spoolFactor = state.engineRunning
        ? M.smoothstep(tb.wastegateStartRpm * 0.7, tb.fullSpoolRpm, state.rpm)
        : 0;
      const sportBoostAdd = isSport ? 0.18 : 0;
      const targetBoost = state.engineRunning && rawThrottle > 0.12
        ? -0.15 + (tb.maxBoostBar + sportBoostAdd + 0.15) * spoolFactor * Math.pow(rawThrottle, 0.8)
        : (state.engineRunning ? -0.35 : 0);
      const rate = targetBoost > state.boostBar ? tb.spoolRate * (isSport ? 1.45 : 1.0) * (0.45 + 0.55 * spoolFactor) : tb.spoolRate * 2.2;
      if (state.boostBar > 0.3 && targetBoost < 0 && rawThrottle < 0.15) {
        state.bovTrigger = M.clamp(state.boostBar / tb.maxBoostBar, 0, 1);
      }
      state.boostBar += (targetBoost - state.boostBar) * Math.min(1, rate * dt);
      turboMult = 1 + Math.max(0, state.boostBar) * tb.torqueGainPerBar;
    } else {
      state.boostBar = M.lerp(-0.55, 0.0, rawThrottle);
    }

    const sportTorqueMult = isSport ? 1.18 : 1.0;
    const baseWotNm = M.sampleCurve(eng.torqueCurve, state.rpm) * turboMult * (eng.powerMult || 1.0) * sportTorqueMult;
    const frictionScale = isManualMode && rawThrottle < 0.05 ? 1.55 : 1.0;
    const frictionNm = (eng.frictionTorqueBaseNm + eng.frictionTorquePerRpm * state.rpm) * (1 + 0.45 * (1 - state.throttleEffective)) * frictionScale;
    let engineTorqueNm;
    if (state.cranking) {
      engineTorqueNm = 36; // electric starter motor overcoming compression
    } else if (!state.engineRunning || state.stalled || state.fuelLiters <= 0) {
      engineTorqueNm = -frictionNm * 1.3;
    } else {
      // Published torque curves are net flywheel torque at WOT; pumping/friction loss scales in on lift/idle
      engineTorqueNm = state.throttleEffective * baseWotNm - (1 - state.throttleEffective) * frictionNm;
    }
    state.engineTorqueNm = engineTorqueNm;

    // Fuel consumption & engine temperature
    const powerW = state.engineRunning ? Math.max(0, state.throttleEffective * baseWotNm * state.omegaE) : 0;
    const fuelMassFlowGps = state.engineRunning ? ((powerW / 1000) * (eng.bsfcGPerKwh / 3600) + 0.14) : 0;
    const fuelLps = fuelMassFlowGps / (eng.fuelType === "diesel" ? 835 : 745);
    state.fuelLiters = Math.max(0, state.fuelLiters - fuelLps * dt);
    state.fuelRateLph = fuelLps * 3600;

    const coolMult = eng.coolingMult || 1.0;
    const airflowCool = (0.015 + 0.0022 * Math.abs(carSpeedMps)) * coolMult;
    const targetCoolant = state.engineRunning ? 88 + (powerW / 180000) * 14 / coolMult : 28;
    state.coolantTempC += (targetCoolant - state.coolantTempC) * airflowCool * 1.4 * dt;
    state.oilTempC += ((state.coolantTempC + 9 + (powerW / 180000) * 16 - state.oilTempC) * airflowCool * 0.9) * dt;

    // 5. Coupling (Torque Converter Automatic OR Friction Clutch) + 4WD Transfer Case & Diffs
    const G = getTotalGearRatio(spec, state.gear, state.transferMode);
    const driveType = getEffectiveDriveType(spec, state);
    const Ie = eng.inertiaKgM2;
    const [wFL, wFR, wRL, wRR] = wheelOmegas;
    const [iFL, iFR, iRL, iRR] = wheelInertias;
    const [eFL, eFR, eRL, eRR] = wheelExtTorques;

    let wAxle = 0;
    let iAxle = 1;
    let tauExtAxle = 0;
    if (driveType === "RWD") {
      wAxle = 0.5 * (wRL + wRR);
      iAxle = iRL + iRR;
      tauExtAxle = eRL + eRR;
    } else if (driveType === "FWD") {
      wAxle = 0.5 * (wFL + wFR);
      iAxle = iFL + iFR;
      tauExtAxle = eFL + eFR;
    } else {
      const sf = state.transferMode === "4L" ? 0.50 : drv.centerDiff.frontTorqueSplit;
      wAxle = sf * 0.5 * (wFL + wFR) + (1 - sf) * 0.5 * (wRL + wRR);
      iAxle = iFL + iFR + iRL + iRR;
      tauExtAxle = eFL + eFR + eRL + eRR;
    }
    const iClutchAxle = iAxle + Math.max(0, reflectedAxleInertia);

    let tOut = 0;
    state.tcLocked = false;
    state.autoClutchActive = false;

    if (G === 0 || isShifting) {
      // Disengaged clutch/synchro: smoothly match engine RPM to target gear so shifts never flare or lurch
      if (isShifting && state.gear !== 0 && state.targetGear !== 0) {
        const nextG = getTotalGearRatio(spec, state.targetGear, state.transferMode);
        const targetOmega = Math.abs(nextG * wAxle);
        if (targetOmega > idleRad * 1.1) {
          state.omegaE += (targetOmega - state.omegaE) * Math.min(1, (isTCAuto ? 11.0 : 6.5) * dt);
        } else {
          state.omegaE = Math.max(0, state.omegaE + (engineTorqueNm / Ie) * dt);
        }
      } else {
        state.omegaE = Math.max(0, state.omegaE + (engineTorqueNm / Ie) * dt);
      }
      if (isShifting && isTCAuto && state.gear !== 0 && state.targetGear > 0 && rawThrottle > 0.05) {
        // Torque-converter overlap during auto shifts prevents sudden power-cut dip
        tOut = Math.max(0, engineTorqueNm) * 0.32 * Math.abs(G);
      }
      state.clutchTorqueNm = tOut;
      state.clutchEngagement = isShifting && isTCAuto ? 0.35 : 0;
      state.clutchRamp = isTCAuto ? 0.45 : 0.08;
      state.tcSlipRatio = 0;
    } else if (isTCAuto) {
      const tcSpec = drv.torqueConverter;
      const wIn = G * wAxle;
      const wPump = Math.max(0, state.omegaE);
      const sr = M.clamp(wIn / Math.max(wPump, 25), -0.5, 1.35);
      state.tcSlipRatio = sr;

      const lockupMinInRad = ((tcSpec.lockupMinRpm || 1350) * Math.PI) / 30;
      const canLockup =
        (rawThrottle > 0.02 || Math.abs(carSpeedMps) > 4.5) &&
        state.gear >= (tcSpec.lockupMinGear || 2) &&
        wIn >= lockupMinInRad * 0.92 &&
        sr > 0.62 &&
        sr < 1.15;

      if (canLockup) {
        state.tcLocked = true;
        state.clutchEngagement = 1.0;
        const wEFree = state.omegaE + (engineTorqueNm / Ie) * dt;
        const wInFree = G * (wAxle + (tauExtAxle / iClutchAxle) * dt);
        const tcLock = (wEFree - wInFree) / (dt * (1 / Ie + (G * G * drv.efficiency) / iClutchAxle));
        const tc = M.clamp(tcLock, -drv.clutchMaxTorqueNm, drv.clutchMaxTorqueNm);
        state.clutchTorqueNm = tc;
        state.omegaE = Math.max(0, state.omegaE + ((engineTorqueNm - tc) / Ie) * dt);
        tOut = tc * G * drv.efficiency;
      } else {
        // Fluid coupling calibrated to engine stall capacity (prevents extreme high-RPM drop on engagement)
        const stallRad = (tcSpec.stallSpeedRpm * Math.PI) / 30;
        const capFactor = 215 / (stallRad * stallRad);
        const speedDiff = wPump - wIn;
        const mult = 1.0 + (tcSpec.stallTorqueRatio - 1.0) * M.clamp((0.84 - sr) / 0.84, 0, 1);

        const maxPump = wPump * wPump * capFactor;
        const slipFrac = M.clamp((wPump - wIn) / Math.max(wPump, 45), -0.65, 1.0);
        let tPump = M.clamp(maxPump * slipFrac * 1.85, -drv.clutchMaxTorqueNm * 0.85, drv.clutchMaxTorqueNm * 0.85);
        if (speedDiff < 0) {
          // Overrun: turbine drives pump so engine doesn't lag behind wheels
          tPump = Math.min(tPump, speedDiff * 3.5);
        }

        // Prevent automatic idle creep: zero out positive drive torque unless accelerator is pressed
        if (rawThrottle <= 0.01) {
          tPump = Math.abs(carSpeedMps) < 1.0 ? 0 : Math.min(0, tPump);
        } else if (tPump > 0) {
          tPump *= M.smoothstep(0.01, 0.06, rawThrottle);
        }

        const maxNoFlip = Math.abs(speedDiff) / (dt * (1 / Ie + (G * G * drv.efficiency) / iClutchAxle));
        if (Math.abs(tPump) > maxNoFlip && Math.abs(speedDiff) > 0.1) {
          tPump = Math.sign(speedDiff) * maxNoFlip * 0.9;
        }
        if (controls.brake > 0.25 && Math.abs(wIn) < 8) {
          tPump *= 0.45;
        }

        state.clutchTorqueNm = tPump;
        state.clutchEngagement = M.clamp(sr, 0, 1);
        state.omegaE = Math.max(0, state.omegaE + ((engineTorqueNm - tPump) / Ie) * dt);
        const tTurbine = tPump > 0 ? tPump * mult : tPump * 0.85;
        tOut = tTurbine * G * drv.efficiency;
      }
    } else {
      // Friction Clutch with genuine pedal override, progressive launch slip modulation & anti-stall
      const pedalEngage = 1 - M.clamp(controls.clutch, 0, 1);
      state.clutchRamp = Math.min(1.0, (state.clutchRamp !== undefined ? state.clutchRamp : 1.0) + dt * (rawThrottle > 0.2 ? 3.2 : 2.2));
      let clutchEngage = pedalEngage * state.clutchRamp;

      const transInRpm = Math.abs(wAxle * G) * 30 / Math.PI;
      let launchActiveSlip = false;
      let launchCapNm = drv.clutchMaxTorqueNm;
      if (controls.autoClutch && transInRpm < eng.idleRpm * 1.35) {
        if (rawThrottle < 0.05) {
          clutchEngage = 0;
          state.autoClutchActive = true;
        } else {
          // Hold engine inside launch powerband rather than bogging below stall floor on high-RPM shift
          const rpmBand = Math.max(800, eng.redlineRpm - eng.idleRpm);
          const launchFloorRpm = eng.idleRpm * 1.15 + rpmBand * 0.16 * Math.pow(rawThrottle, 0.85);
          const lockRatio = M.clamp((transInRpm - eng.idleRpm * 0.80) / (eng.idleRpm * 0.55), 0, 1);
          const rpmMod = M.smoothstep(launchFloorRpm, launchFloorRpm + rpmBand * 0.22, state.rpm);
          const launchClamp = M.lerp(0.06 + 0.64 * rpmMod, 1.0, lockRatio);
          clutchEngage = Math.min(clutchEngage, launchClamp);
          launchActiveSlip = lockRatio < 0.99;
          launchCapNm = M.lerp(Math.max(120, baseWotNm * (0.55 + 0.65 * rpmMod)), drv.clutchMaxTorqueNm, lockRatio);
          state.autoClutchActive = clutchEngage < 0.98;
        }
      }
      state.clutchEngagement = clutchEngage;
      if (clutchEngage <= 0.001) {
        state.omegaE = Math.max(0, state.omegaE + (engineTorqueNm / Ie) * dt);
        state.clutchTorqueNm = 0;
      } else {
        const cap = Math.min(clutchEngage * drv.clutchMaxTorqueNm, launchActiveSlip ? launchCapNm : drv.clutchMaxTorqueNm);
        const wEFree = state.omegaE + (engineTorqueNm / Ie) * dt;
        const wInFree = G * (wAxle + (tauExtAxle / iClutchAxle) * dt);
        const tcLock = (wEFree - wInFree) / (dt * (1 / Ie + (G * G * drv.efficiency) / iClutchAxle));
        const tc = M.clamp(tcLock, -cap, cap);
        state.clutchTorqueNm = tc;
        state.omegaE = Math.max(0, state.omegaE + ((engineTorqueNm - tc) / Ie) * dt);
        tOut = tc * G * drv.efficiency;
      }
    }

    // 6. Distribute Axle & Differential Torques
    let tFL = 0, tFR = 0, tRL = 0, tRR = 0;
    const driveSign = Math.sign(G) || 1;
    // Extra Rear/Front/Center locking from explicit Diff Lock switches, 4L, or Mud mode
    const rearExtraLock = state.diffLockRear ? 26000 : (state.transferMode === "4L" ? 1400 : (state.terrainMode === "mud" ? 750 : 0));

    if (G !== 0 && !isShifting) {
      if (driveType === "RWD") {
        const lockR = computeDiffLockTorque(drv.rearDiff, tOut, wRL, wRR, iRL, iRR, eRL, eRR, driveSign, dt, rearExtraLock);
        tRL = tOut * 0.5 - lockR;
        tRR = tOut * 0.5 + lockR;
      } else if (driveType === "FWD") {
        const frontLockExtra = state.diffLockFront ? 26000 : 0;
        const lockF = computeDiffLockTorque(drv.frontDiff, tOut, wFL, wFR, iFL, iFR, eFL, eFR, driveSign, dt, frontLockExtra);
        tFL = tOut * 0.5 - lockF;
        tFR = tOut * 0.5 + lockF;
      } else {
        const sf = state.transferMode === "4L" ? 0.50 : drv.centerDiff.frontTorqueSplit;
        const wF = 0.5 * (wFL + wFR);
        const wR = 0.5 * (wRL + wRR);
        const iF = iFL + iFR;
        const iR = iRL + iRR;
        const tFBase = tOut * sf;
        const tRBase = tOut * (1 - sf);
        const wFFree = wF + ((tFBase + eFL + eFR) / iF) * dt;
        const wRFree = wR + ((tRBase + eRL + eRR) / iR) * dt;
        const cCap = state.diffLockCenter ? 26000 : (state.transferMode === "4L" ? 4500 : (drv.centerDiff.lockNm || 450));
        const cLock = M.clamp((wFFree - wRFree) / (dt * (1 / iF + 1 / iR)), -cCap, cCap);

        const tFrontTotal = tFBase - cLock;
        const tRearTotal = tRBase + cLock;

        // Brake-Locking Diff simulation or explicit Front Diff Lock in 4H/4L
        const frontBldCap = state.diffLockFront ? 26000 : (state.transferMode === "4L" ? 850 : 380);
        const lockF = computeDiffLockTorque(drv.frontDiff, tFrontTotal, wFL, wFR, iFL, iFR, eFL, eFR, driveSign, dt, frontBldCap);
        const lockR = computeDiffLockTorque(drv.rearDiff, tRearTotal, wRL, wRR, iRL, iRR, eRL, eRR, driveSign, dt, rearExtraLock);

        tFL = tFrontTotal * 0.5 - lockF;
        tFR = tFrontTotal * 0.5 + lockF;
        tRL = tRearTotal * 0.5 - lockR;
        tRR = tRearTotal * 0.5 + lockR;
      }
    }

    state.wheelDriveTorques[0] = tFL;
    state.wheelDriveTorques[1] = tFR;
    state.wheelDriveTorques[2] = tRL;
    state.wheelDriveTorques[3] = tRR;
    state.rpm = (state.omegaE * 30) / Math.PI;

    // 7. Shift-Up / Shift-Down Advice for Manual HUD & Cluster
    if (isManualMode && state.gear > 0) {
      if (state.gear < forwardGears && state.rpm >= eng.redlineRpm * 0.84) {
        state.shiftAdvice = "UP";
      } else if (state.gear > 1 && state.rpm < eng.idleRpm * 1.45 && Math.abs(carSpeedMps) > 3.5) {
        state.shiftAdvice = "DOWN";
      } else {
        state.shiftAdvice = "";
      }
    } else {
      state.shiftAdvice = "";
    }
  }

  ApexSim.Drivetrain = {
    createDrivetrainState,
    getEffectiveDriveType,
    getTotalGearRatio,
    stepDrivetrain,
  };
})(window);
