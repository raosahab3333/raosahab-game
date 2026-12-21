(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const M = ApexSim.Math;

  const WHEEL_NAMES = ["FL", "FR", "RL", "RR"];
  const WHEEL_SIDES = [1, -1, 1, -1]; // +1 = Left, -1 = Right
  const FIXED_DT = 1 / 120; // 120 Hz fixed physics step
  const INTERNAL_SUBSTEPS = 2; // 240 Hz internal solver substep

  function createSimState(vehicleId = "scorpio_n_z8l_4wd", zoneId = "house") {
    const baseSpec = ApexSim.cloneVehicleSpec(vehicleId);
    const spec = ApexSim.cloneVehicleSpec(vehicleId);
    const sim = {
      baseSpec,
      spec,
      setup: extractSetupFromSpec(baseSpec),
      zoneId,
      timeSec: 0,
      accumulator: 0,
      paused: false,
      pos: M.vec3(0, 0, 0),
      prevPos: M.vec3(0, 0, 0),
      renderPos: M.vec3(0, 0, 0),
      vel: M.vec3(0, 0, 0),
      quat: M.quatIdentity(),
      prevQuat: M.quatIdentity(),
      renderQuat: M.quatIdentity(),
      omegaBody: M.vec3(0, 0, 0),
      accelBody: M.vec3(0, 0, 0),
      gForceLat: 0,
      gForceLong: 0,
      gForceVert: 1,
      rollDeg: 0,
      pitchDeg: 0,
      motoLeanRad: 0,
      rollover: false,
      damagePct: 0,
      lastImpactImpulse: 0,
      speedMps: 0,
      speedKmh: 0,
      speedMph: 0,
      bodySteerRad: 0,
      rackAngleRad: 0,
      satTorqueNm: 0,
      ffbNorm: 0,
      drsActive: false,
      aeroDownforceFrontN: 0,
      aeroDownforceRearN: 0,
      aeroDragN: 0,
      absActive: false,
      tcsActive: false,
      escActive: false,
      absWheelActive: [false, false, false, false],
      escWheelBrake: [0, 0, 0, 0],
      tcsThrottleCut: 0,
      tcsWheelBrake: [0, 0, 0, 0],
      roadCondition: "dry", // "dry" | "wet"
      currentZoneName: "Home Residence",
      lighting: {
        headlights: 0, // 0 = off, 1 = low, 2 = high
        drl: true,
        fog: false,
        hazards: false,
        auxLightBar: false,
        rearWorkLights: false,
        leftIndicator: false,
        rightIndicator: false,
        indicatorPhase: 0,
      },
      winch: {
        active: false,
        cableLengthM: 18,
        maxForceN: 28000,
        anchorWorld: null,
        reeling: 0, // -1 out, 0 hold, +1 in
        tensionN: 0,
      },
      tractionBoards: {
        active: false,
        timerSec: 0,
        cooldownSec: 0,
      },
      cruiseControl: {
        enabled: false,
        targetKmh: 80,
      },
      drivetrain: ApexSim.Drivetrain.createDrivetrainState(spec),
      wheels: [],
      controls: {
        throttle: 0,
        brake: 0,
        handbrake: 0,
        clutch: 0,
        steer: 0,
        gearboxMode: (spec.drivetrain.transmissionType === "torque_converter_auto" || spec.drivetrain.transmissionType === "dct") ? "auto" : "manual",
        autoClutch: true,
        autoBlip: true,
        steerAssist: true,
        ignition: false,
        horn: false,
        tcsThrottleCut: 0,
        drsRequest: false,
      },
      rawControls: {
        active: false,
        throttle: 0,
        brake: 0,
        steer: 0,
        handbrake: 0,
        horn: false,
        usingGamepad: false,
        kbFilterEnabled: true,
      },
      inputFilter: {
        throttle: 0,
        brake: 0,
        steer: 0,
        autoReverseHoldTimer: 0,
        prevOutThrottle: 0,
        prevOutBrake: 0,
        prevOutSteer: 0,
      },
      timing: createTimingState(),
      traceBuffer: [],
      traceSampleAccum: 0,
      toll: ApexSim.Toll ? ApexSim.Toll.createTollState(spec) : null,
    };

    initWheels(sim);
    resetToZone(sim, zoneId);
    applySetupToSpec(sim, {});
    return sim;
  }

  function getElectronicsCapabilities(sim) {
    const s = sim.spec;
    const drv = sim.drivetrain;
    const absSupported = s.electronics.absSupported !== false;
    const absEnabled = absSupported && s.electronics.absMode !== "off";

    let tcsSupported = s.electronics.tcsSupported !== false;
    let tcsReason = "Ready";
    if (!tcsSupported) {
      tcsReason = "Not Equipped";
    } else if (drv.transferMode === "4L") {
      tcsSupported = false;
      tcsReason = "N/A in 4L";
    } else if (drv.terrainMode === "sand") {
      tcsSupported = false;
      tcsReason = "Off in Sand";
    }
    const tcsUserEnabled = (s.electronics.tcsLevel || 0) > 0;
    const tcsEnabled = tcsSupported && tcsUserEnabled;
    const escSupported = s.electronics.escSupported !== false;
    const escEnabled = escSupported && s.electronics.escMode !== "off";
    return {
      absSupported,
      absEnabled,
      absMode: s.electronics.absMode,
      tcsSupported,
      tcsUserEnabled,
      tcsEnabled,
      tcsLevel: s.electronics.tcsLevel,
      tcsReason,
      escSupported,
      escEnabled,
      escMode: s.electronics.escMode,
      steerAssist: !!sim.controls.steerAssist,
      frontDiffSupported: drv.transferMode !== "2H",
      rearDiffSupported: true,
      centerDiffSupported: drv.transferMode !== "2H",
    };
  }

  function setAbsEnabled(sim, enabled) {
    applySetupToSpec(sim, { absMode: enabled ? "street" : "off" });
  }

  function setTcsEnabled(sim, enabled) {
    const curLvl = sim.setup.tcsLevel > 0 ? sim.setup.tcsLevel : 2;
    applySetupToSpec(sim, { tcsLevel: enabled ? curLvl : 0 });
  }

  function setEscEnabled(sim, enabled) {
    applySetupToSpec(sim, { escMode: enabled ? "on" : "off" });
  }

  function setSteerAssist(sim, enabled) {
    sim.controls.steerAssist = !!enabled;
    sim.setup.steerAssist = !!enabled;
  }

  function setDiffLock(sim, which, locked) {
    const drv = sim.drivetrain;
    if (which === "front") drv.diffLockFront = !!locked && drv.transferMode !== "2H";
    else if (which === "rear") drv.diffLockRear = !!locked;
    else if (which === "center") drv.diffLockCenter = !!locked && drv.transferMode !== "2H";
  }

  function setCornerPsi(sim, idx, psi) {
    const clamped = M.clamp(Math.round(psi * 2) / 2, 14, 48);
    if (!Array.isArray(sim.setup.psiCorners)) {
      sim.setup.psiCorners = [sim.setup.coldPsiFront, sim.setup.coldPsiFront, sim.setup.coldPsiRear, sim.setup.coldPsiRear];
    }
    sim.setup.psiCorners[idx] = clamped;
    sim.setup.coldPsiFront = (sim.setup.psiCorners[0] + sim.setup.psiCorners[1]) * 0.5;
    sim.setup.coldPsiRear = (sim.setup.psiCorners[2] + sim.setup.psiCorners[3]) * 0.5;
    sim.spec.tires.front.coldPsi = sim.setup.coldPsiFront;
    sim.spec.tires.rear.coldPsi = sim.setup.coldPsiRear;
    if (sim.wheels[idx]) sim.wheels[idx].coldPsi = clamped;
  }

  function setGearboxMode(sim, mode) {
    if (mode !== "auto" && mode !== "manual") return;
    sim.controls.gearboxMode = mode;
    sim.setup.gearboxMode = mode;
    if (mode === "manual" && sim.drivetrain.gear === 0) {
      // Keep neutral if stopped, or keep current gear cleanly
    }
  }

  function createTimingState() {
    return {
      accelState: "idle", // "idle" | "running" | "done"
      accelStartSec: 0,
      accelStartPos: null,
      time0to60Kmh: null,
      time0to100Kmh: null,
      time100m: null,
      time200m: null,
      time400m: null,
      trapSpeedKmh: null,
      brakeTestActive: false,
      brakeStartPos: null,
      brakeDist100to0M: null,
      peakDecelG: 0,
      peakLatG: 0,
      peakSpeedKmh: 0,
    };
  }

  function extractSetupFromSpec(spec) {
    const r = spec.drivetrain.gearRatios;
    return {
      presetId: "stock",
      // Core setup & calibration (preserved keys)
      compound: spec.tires.compound,
      coldPsiFront: spec.tires.front.coldPsi,
      coldPsiRear: spec.tires.rear.coldPsi,
      psiCorners: [spec.tires.front.coldPsi, spec.tires.front.coldPsi, spec.tires.rear.coldPsi, spec.tires.rear.coldPsi],
      springFrontKNm: Math.round(spec.suspension.front.springRateNPerM / 1000),
      springRearKNm: Math.round(spec.suspension.rear.springRateNPerM / 1000),
      arbFrontKNm: Math.round(spec.suspension.front.arbStiffnessNPerM / 1000),
      arbRearKNm: Math.round(spec.suspension.rear.arbStiffnessNPerM / 1000),
      camberFrontDeg: spec.suspension.front.camberDeg,
      camberRearDeg: spec.suspension.rear.camberDeg,
      toeFrontDeg: spec.suspension.front.toeDeg,
      toeRearDeg: spec.suspension.rear.toeDeg,
      casterDeg: spec.suspension.front.casterDeg,
      ackermannPct: Math.round(spec.steering.ackermannPct * 100),
      rideHeightOffsetMm: 0,
      rideHeightFrontMm: 0,
      rideHeightRearMm: 0,
      brakeBiasPct: Math.round(spec.brakes.defaultBiasFront * 100),
      finalDrive: spec.drivetrain.finalDrive,
      rearDiffType: spec.drivetrain.rearDiff.type,
      frontDiffType: spec.drivetrain.frontDiff.type,
      absMode: spec.electronics.absMode,
      tcsLevel: (spec.id === "hyundai_creta" || spec.id === "bmw_m4") ? (spec.electronics.tcsLevel || 2) : 0,
      escMode: (spec.id === "hyundai_creta" || spec.id === "bmw_m4") ? (spec.electronics.escMode || "on") : "off",
      // Engine
      ecuMap: "stock",
      turboBoostBar: spec.engine.turbo ? spec.engine.turbo.maxBoostBar : 0,
      powerMult: 1.0,
      limiterRpm: spec.engine.limiterRpm,
      throttleResponse: 1.0,
      coolingMult: 1.0,
      exhaustType: "stock",
      // Drive & Transmission
      gearboxMode: (spec.drivetrain.transmissionType === "torque_converter_auto" || spec.drivetrain.transmissionType === "dct") ? "auto" : "manual",
      gear1Ratio: r[1] || 4.17,
      gear2Ratio: r[2] || 2.34,
      gear3Ratio: r[3] || 1.52,
      gear4Ratio: r[4] || 1.14,
      gear5Ratio: r[5] || 0.87,
      gear6Ratio: r[6] || 0.69,
      gear7Ratio: r[7] || 0.84,
      gear8Ratio: r[8] || 0.67,
      lowRangeRatio: spec.drivetrain.lowRangeRatio || 2.48,
      centerFrontSplitPct: Math.round((spec.drivetrain.centerDiff.frontTorqueSplit || 0.42) * 100),
      shiftTimeSec: spec.drivetrain.shiftTimeSec,
      clutchMaxTorqueNm: spec.drivetrain.clutchMaxTorqueNm,
      // Suspension extended
      suspMode: "normal",
      compDampMult: 1.0,
      rebDampMult: 1.0,
      maxTravelMm: Math.round(spec.suspension.front.maxTravelM * 1000),
      bumpStopMult: 1.0,
      // Tyres & Wheels extended
      tireWidthMm: Math.round(spec.tires.front.widthM * 1000),
      wheelDiameterIn: spec.tires.front.radiusM > 0.395 ? 20 : 18,
      sidewallPct: spec.tires.front.radiusM > 0.395 ? 55 : 60,
      tireGripMult: 1.0,
      wheelStyle: "z8l_diamond",
      wheelColor: "#e6ebf2",
      wheelOffsetMm: 0,
      spareWheelMounted: true,
      // Brakes extended
      brakeForceMult: 1.0,
      brakeCoolingMult: 1.0,
      handbrakeMult: 1.0,
      brakeResponseMult: 1.0,
      // Weight
      massOffsetKg: 0,
      frontWeightBiasPct: Math.round(spec.chassis.frontWeightBias * 100),
      frontBallastKg: 0,
      rearBallastKg: 0,
      roofLoadKg: 0,
      cargoKg: 0,
      recoveryGearKg: 0,
      // Armour
      bullBar: "none",
      rearBumper: "stock",
      skidPlate: "stock",
      rockSliders: false,
      diffGuard: false,
      fuelGuard: false,
      recoveryPoints: true,
      rollCage: false,
      // Exterior
      paintColor: spec.color || "#121419",
      metallic: 0.62,
      gloss: 0.92,
      windowTint: 0.34,
      grilleStyle: "chrome",
      bonnetScoop: false,
      roofRack: "none",
      sideSteps: "stock",
      mudFlaps: true,
      rearSpoiler: true,
      spareCarrier: false,
      fenderFlares: "stock",
      snorkel: false,
      // Lighting
      headlightStyle: "xenon",
      auxFrontLeds: false,
      roofLightBar: false,
      fogColor: "white",
      roofWorkLights: false,
      rearWorkLights: false,
      // Interior
      seatMaterial: "leather_tan",
      interiorTrim: "espresso",
      steeringStyle: "leather",
      dashFinish: "piano",
      clusterTheme: "adrenox",
      dashGrabHandle: true,
      // Electronics extended
      steerAssist: true,
      cruiseEnabled: true,
      defaultTerrainMode: spec.drivetrain.defaultTerrainMode || "normal",
    };
  }

  function applySetupToSpec(sim, setup) {
    const base = sim.baseSpec || ApexSim.cloneVehicleSpec(sim.spec.id);
    // Sync per-corner PSI when coldPsiFront / coldPsiRear explicitly patched
    if (setup.coldPsiFront !== undefined && setup.psiCorners === undefined && Array.isArray(sim.setup.psiCorners)) {
      sim.setup.psiCorners[0] = setup.coldPsiFront;
      sim.setup.psiCorners[1] = setup.coldPsiFront;
    }
    if (setup.coldPsiRear !== undefined && setup.psiCorners === undefined && Array.isArray(sim.setup.psiCorners)) {
      sim.setup.psiCorners[2] = setup.coldPsiRear;
      sim.setup.psiCorners[3] = setup.coldPsiRear;
    }
    if (Array.isArray(setup.psiCorners)) {
      setup = {
        ...setup,
        coldPsiFront: (setup.psiCorners[0] + setup.psiCorners[1]) * 0.5,
        coldPsiRear: (setup.psiCorners[2] + setup.psiCorners[3]) * 0.5,
      };
    }
    if (setup.rideHeightOffsetMm !== undefined && setup.rideHeightFrontMm === undefined && setup.rideHeightRearMm === undefined) {
      setup = { ...setup, rideHeightFrontMm: setup.rideHeightOffsetMm, rideHeightRearMm: setup.rideHeightOffsetMm };
    } else if (setup.rideHeightFrontMm !== undefined || setup.rideHeightRearMm !== undefined) {
      const f = setup.rideHeightFrontMm !== undefined ? setup.rideHeightFrontMm : sim.setup.rideHeightFrontMm;
      const r = setup.rideHeightRearMm !== undefined ? setup.rideHeightRearMm : sim.setup.rideHeightRearMm;
      setup = { ...setup, rideHeightOffsetMm: (f + r) * 0.5 };
    }

    sim.setup = Object.assign({}, sim.setup, setup);
    const st = sim.setup;
    const s = sim.spec;

    // Suspension mode damping multiplier
    const suspModeMap = {
      comfort: { damp: 0.78, arb: 0.85 },
      normal: { damp: 1.0, arb: 1.0 },
      sport: { damp: 1.28, arb: 1.25 },
      offroad: { damp: 0.92, arb: 0.68 },
    };
    const sm = suspModeMap[st.suspMode] || suspModeMap.normal;

    // Tires & Wheel Dimensions
    s.tires.compound = TIRE_COMPOUNDS_SAFE(st.compound);
    s.tires.front.coldPsi = st.coldPsiFront;
    s.tires.rear.coldPsi = st.coldPsiRear;
    const rimIn = st.wheelDiameterIn || 18;
    const widthMm = st.tireWidthMm || 255;
    const wallPct = st.sidewallPct || 60;
    if (base.id === "swaraj_855") {
      s.tires.front.radiusM = base.tires.front.radiusM;
      s.tires.rear.radiusM = base.tires.rear.radiusM;
      s.tires.front.widthM = base.tires.front.widthM;
      s.tires.rear.widthM = base.tires.rear.widthM;
    } else {
      const radiusM = M.clamp((rimIn * 0.0254 * 0.5) + (widthMm * 0.001 * (wallPct / 100)), 0.30, 0.52);
      const widthM = M.clamp(widthMm * 0.001, 0.20, 0.36);
      s.tires.front.radiusM = radiusM;
      s.tires.rear.radiusM = radiusM;
      s.tires.front.widthM = widthM;
      s.tires.rear.widthM = widthM;
    }
    const psiStiffF = M.clamp(st.coldPsiFront / 33, 0.62, 1.32);
    const psiStiffR = M.clamp(st.coldPsiRear / 33, 0.62, 1.32);
    s.tires.front.verticalStiffnessNPerM = base.tires.front.verticalStiffnessNPerM * psiStiffF;
    s.tires.rear.verticalStiffnessNPerM = base.tires.rear.verticalStiffnessNPerM * psiStiffR;
    if (sim.wheels && sim.wheels.length === 4 && Array.isArray(st.psiCorners)) {
      for (let i = 0; i < 4; i++) sim.wheels[i].coldPsi = st.psiCorners[i];
    }

    // Suspension
    s.suspension.front.springRateNPerM = st.springFrontKNm * 1000;
    s.suspension.rear.springRateNPerM = st.springRearKNm * 1000;
    s.suspension.front.arbStiffnessNPerM = st.arbFrontKNm * 1000 * sm.arb;
    s.suspension.rear.arbStiffnessNPerM = st.arbRearKNm * 1000 * sm.arb;
    s.suspension.front.camberDeg = st.camberFrontDeg;
    s.suspension.rear.camberDeg = st.camberRearDeg;
    s.suspension.front.toeDeg = st.toeFrontDeg;
    s.suspension.rear.toeDeg = st.toeRearDeg;
    s.suspension.front.casterDeg = st.casterDeg;
    const compM = (st.compDampMult || 1) * sm.damp;
    const rebM = (st.rebDampMult || 1) * sm.damp;
    s.suspension.front.slowBump = base.suspension.front.slowBump * compM;
    s.suspension.front.fastBump = base.suspension.front.fastBump * compM;
    s.suspension.front.slowRebound = base.suspension.front.slowRebound * rebM;
    s.suspension.front.fastRebound = base.suspension.front.fastRebound * rebM;
    s.suspension.rear.slowBump = base.suspension.rear.slowBump * compM;
    s.suspension.rear.fastBump = base.suspension.rear.fastBump * compM;
    s.suspension.rear.slowRebound = base.suspension.rear.slowRebound * rebM;
    s.suspension.rear.fastRebound = base.suspension.rear.fastRebound * rebM;
    const travelM = M.clamp((st.maxTravelMm || 215) * 0.001, 0.14, 0.38);
    s.suspension.front.maxTravelM = travelM;
    s.suspension.rear.maxTravelM = travelM + 0.02;
    s.suspension.front.bumpStopNPerM = base.suspension.front.bumpStopNPerM * (st.bumpStopMult || 1);
    s.suspension.rear.bumpStopNPerM = base.suspension.rear.bumpStopNPerM * (st.bumpStopMult || 1);

    // Steering & Spacers
    s.steering.ackermannPct = st.ackermannPct / 100;
    const spacerM = ((st.wheelOffsetMm || 0) * 2) * 0.001;
    s.chassis.trackFront = base.chassis.trackFront + spacerM;
    s.chassis.trackRear = base.chassis.trackRear + spacerM;

    // Weight & Armour Mass
    const armourKg =
      (st.bullBar === "winch_bumper" ? 58 : st.bullBar === "nudge" ? 24 : 0) +
      (st.rearBumper === "heavy" ? 36 : 0) +
      (st.skidPlate === "steel" ? 28 : st.skidPlate === "aluminum" ? 14 : 0) +
      (st.rockSliders ? 32 : 0) +
      (st.diffGuard ? 10 : 0) +
      (st.fuelGuard ? 12 : 0) +
      (st.rollCage ? 48 : 0) +
      (st.roofRack === "expedition" ? 26 : 0) +
      (st.spareWheelMounted ? 0 : -28);
    const totalExtraKg =
      (st.massOffsetKg || 0) +
      (st.frontBallastKg || 0) +
      (st.rearBallastKg || 0) +
      (st.roofLoadKg || 0) +
      (st.cargoKg || 0) +
      (st.recoveryGearKg || 0) +
      armourKg;
    s.chassis.massKg = Math.max(1250, base.chassis.massKg + totalExtraKg);
    const fBiasDelta = ((st.frontBallastKg || 0) - (st.rearBallastKg || 0) + (st.bullBar !== "none" ? 35 : 0)) / s.chassis.massKg * 0.5;
    s.chassis.frontWeightBias = M.clamp((st.frontWeightBiasPct / 100) + fBiasDelta, 0.40, 0.62);
    s.chassis.cgHeight = base.chassis.cgHeight + ((st.roofLoadKg || 0) * 0.0012);

    // Engine & ECU
    const ecuBoostMap = { stock: 0, eco: -0.20, stage1: 0.22, stage2: 0.42, race: 0.58 };
    const ecuPowerMap = { stock: 1.0, eco: 0.86, stage1: 1.14, stage2: 1.28, race: 1.42 };
    const exPowerMap = { stock: 1.0, sport: 1.04, straight: 1.07 };
    if (s.engine.turbo) {
      const targetBoost = setup.turboBoostBar !== undefined ? setup.turboBoostBar : Math.max(base.engine.turbo.maxBoostBar + (ecuBoostMap[st.ecuMap] || 0), st.turboBoostBar);
      s.engine.turbo.maxBoostBar = M.clamp(targetBoost, 0.4, 2.4);
    }
    s.engine.powerMult = (st.powerMult || 1.0) * (ecuPowerMap[st.ecuMap] || 1.0) * (exPowerMap[st.exhaustType] || 1.0);
    s.engine.limiterRpm = st.limiterRpm || base.engine.limiterRpm;
    const redlineOffset = Math.max(120, (base.engine.limiterRpm || 6500) - (base.engine.redlineRpm || 6250));
    s.engine.redlineRpm = Math.max((base.engine.idleRpm || 700) + 600, s.engine.limiterRpm - redlineOffset);
    s.engine.throttleResponse = st.throttleResponse || 1.0;
    s.engine.coolingMult = st.coolingMult || 1.0;

    // Drivetrain & Gearbox Ratios
    const fgCount = base.drivetrain.gearRatios.length - 1;
    for (let g = 1; g <= fgCount; g++) {
      const k = `gear${g}Ratio`;
      if (st[k] !== undefined) s.drivetrain.gearRatios[g] = st[k];
    }
    s.drivetrain.finalDrive = st.finalDrive;
    s.drivetrain.lowRangeRatio = st.lowRangeRatio || base.drivetrain.lowRangeRatio;
    s.drivetrain.centerDiff.frontTorqueSplit = M.clamp((st.centerFrontSplitPct || 42) / 100, 0.15, 0.55);
    s.drivetrain.shiftTimeSec = M.clamp(st.shiftTimeSec || base.drivetrain.shiftTimeSec, 0.06, 0.45);
    s.drivetrain.clutchMaxTorqueNm = M.clamp(st.clutchMaxTorqueNm || base.drivetrain.clutchMaxTorqueNm, 450, 2200);
    s.drivetrain.rearDiff.type = st.rearDiffType;
    s.drivetrain.frontDiff.type = st.frontDiffType || "open";
    if (base.id === "swaraj_855") {
      sim.controls.gearboxMode = "auto";
    } else if (st.gearboxMode === "auto" || st.gearboxMode === "manual") {
      sim.controls.gearboxMode = st.gearboxMode;
    }

    // Brakes
    s.brakes.defaultBiasFront = st.brakeBiasPct / 100;
    const bfMult = st.brakeForceMult || 1.0;
    s.brakes.maxTorqueFrontNm = base.brakes.maxTorqueFrontNm * bfMult;
    s.brakes.maxTorqueRearNm = base.brakes.maxTorqueRearNm * bfMult;
    s.brakes.coolingCoeff = base.brakes.coolingCoeff * (st.brakeCoolingMult || 1.0);
    s.brakes.handbrakeTorqueNm = base.brakes.handbrakeTorqueNm * (st.handbrakeMult || 1.0);

    // Electronics
    s.electronics.absMode = st.absMode;
    s.electronics.tcsLevel = st.tcsLevel;
    s.electronics.escMode = st.escMode;
    if (st.steerAssist !== undefined) sim.controls.steerAssist = !!st.steerAssist;

    // Color sync
    s.color = st.paintColor || base.color;

    const prevWheelCalib = sim.wheels
      ? sim.wheels.map((w) => ({
          mountX: w.mountX,
          baseMountX: w.baseMountX,
          mountY: w.mountY,
          zFreeBody: w.zFreeBody,
          latOffsetM: w.latOffsetM,
        }))
      : null;
    recomputeCornerGeometry(sim);
    if (prevWheelCalib && sim.wheels) {
      for (let i = 0; i < Math.min(prevWheelCalib.length, sim.wheels.length); i++) {
        const pc = prevWheelCalib[i];
        const w = sim.wheels[i];
        if (pc.mountX !== undefined) w.mountX = pc.mountX;
        if (pc.baseMountX !== undefined) w.baseMountX = pc.baseMountX;
        if (pc.mountY !== undefined) w.mountY = pc.mountY;
        if (pc.zFreeBody !== undefined) w.zFreeBody = pc.zFreeBody;
        if (pc.latOffsetM !== undefined) w.latOffsetM = pc.latOffsetM;
      }
    }
  }

  function TIRE_COMPOUNDS_SAFE(id) {
    return ApexSim.TIRE_COMPOUNDS[id] ? id : "all_terrain";
  }

  function getTotalMassKg(sim) {
    const s = sim.spec;
    const fuelDensity = s.engine.fuelType === "diesel" ? 0.835 : 0.745;
    const fuelDeltaKg = (sim.drivetrain.fuelLiters - s.engine.fuelTankLiters) * fuelDensity;
    return Math.max(900, s.chassis.massKg + fuelDeltaKg);
  }

  function recomputeCornerGeometry(sim) {
    const s = sim.spec;
    const L = s.chassis.wheelbase;
    const wf = s.chassis.frontWeightBias;
    const a = L * (1 - wf);
    const b = L * wf;
    const totalMass = getTotalMassKg(sim);
    const unsprungTotal = 2 * s.chassis.unsprungMassFrontKg + 2 * s.chassis.unsprungMassRearKg;
    const sprungMass = totalMass - unsprungTotal;
    const rideF = (sim.setup.rideHeightFrontMm !== undefined ? sim.setup.rideHeightFrontMm : (sim.setup.rideHeightOffsetMm || 0)) * 0.001;
    const rideR = (sim.setup.rideHeightRearMm !== undefined ? sim.setup.rideHeightRearMm : (sim.setup.rideHeightOffsetMm || 0)) * 0.001;
    const rideOffsetM = 0.5 * (rideF + rideR);
    const cgH = s.chassis.cgHeight + rideOffsetM;

    // Scale rotational inertia cleanly with current total vehicle mass & roof/cargo loads
    const baseMass = (sim.baseSpec && sim.baseSpec.chassis.massKg) || s.chassis.massKg;
    const massRatio = totalMass / Math.max(900, baseMass);
    const roofInertiaExtra = ((sim.setup && sim.setup.roofLoadKg) || 0) * 1.45;
    const derivedInertia = {
      x: s.chassis.inertia.x * massRatio + roofInertiaExtra,
      y: s.chassis.inertia.y * massRatio + roofInertiaExtra * 1.6,
      z: s.chassis.inertia.z * massRatio,
    };

    const specs = [
      { x: a, y: s.chassis.trackFront * 0.5, isFront: true, rideM: rideF, axle: s.suspension.front, tire: s.tires.front, mu: s.chassis.unsprungMassFrontKg, wfShare: wf * 0.5 },
      { x: a, y: -s.chassis.trackFront * 0.5, isFront: true, rideM: rideF, axle: s.suspension.front, tire: s.tires.front, mu: s.chassis.unsprungMassFrontKg, wfShare: wf * 0.5 },
      { x: -b, y: s.chassis.trackRear * 0.5, isFront: false, rideM: rideR, axle: s.suspension.rear, tire: s.tires.rear, mu: s.chassis.unsprungMassRearKg, wfShare: (1 - wf) * 0.5 },
      { x: -b, y: -s.chassis.trackRear * 0.5, isFront: false, rideM: rideR, axle: s.suspension.rear, tire: s.tires.rear, mu: s.chassis.unsprungMassRearKg, wfShare: (1 - wf) * 0.5 },
    ];

    for (let i = 0; i < 4; i++) {
      const w = sim.wheels[i];
      const sp = specs[i];
      const wheelRate = sp.axle.springRateNPerM * sp.axle.motionRatio * sp.axle.motionRatio;
      const staticTotalFz = sp.wfShare * totalMass * M.GRAVITY;
      const staticSprungFz = staticTotalFz - sp.mu * M.GRAVITY;
      const staticSpringDefl = staticSprungFz / wheelRate;
      const staticTireDefl = staticTotalFz / sp.tire.verticalStiffnessNPerM;
      const zHubStaticBody = (sp.tire.radiusM - staticTireDefl) - (s.chassis.cgHeight + sp.rideM);

      const latOff = Number.isFinite(w.latOffsetM) ? w.latOffsetM : 0;
      const sideSign = (i % 2 === 0) ? 1 : -1;
      w.mountX = sp.x;
      w.mountY = sp.y + sideSign * latOff;
      w.baseMountX = sp.x;
      w.baseMountY = sp.y;
      w.isFront = sp.isFront;
      w.side = WHEEL_SIDES[i];
      w.unsprungMass = sp.mu;
      w.wheelRate = wheelRate;
      w.staticSpringDefl = staticSpringDefl;
      w.zFreeBody = zHubStaticBody - staticSpringDefl;
      w.uBumpStop = staticSpringDefl + sp.axle.maxTravelM * 0.55;
      w.uMax = w.uBumpStop + 0.048;
      w.uMin = -0.015;
    }

    sim.derived = { a, b, cgH, totalMass, sprungMass, inertia: derivedInertia };
    sim._geomMassSnapshot = totalMass;
    sim._geomDirty = false;
  }

  function initWheels(sim) {
    const compound = ApexSim.TIRE_COMPOUNDS[sim.spec.tires.compound];
    sim.wheels = [];
    for (let i = 0; i < 4; i++) {
      const isFront = i < 2;
      const wheelSpec = isFront ? sim.spec.tires.front : sim.spec.tires.rear;
      sim.wheels.push({
        index: i,
        name: WHEEL_NAMES[i],
        side: WHEEL_SIDES[i],
        isFront,
        mountX: 0,
        mountY: 0,
        unsprungMass: 48,
        wheelRate: 50000,
        staticSpringDefl: 0.08,
        zFreeBody: -0.4,
        uBumpStop: 0.18,
        uMax: 0.23,
        uMin: -0.015,
        u: 0.08,
        prevU: 0.08,
        renderU: 0.08,
        uDot: 0,
        impactPulse: 0,
        omega: 0,
        spinAngle: 0,
        prevSpinAngle: 0,
        renderSpinAngle: 0,
        steerAngle: 0,
        prevSteerAngle: 0,
        renderSteerAngle: 0,
        camberBodyRad: 0,
        camberRoadRad: 0,
        tireDefl: 0,
        loadedRadius: wheelSpec.radiusM,
        suspForceN: 0,
        geomForceN: 0,
        brakeTorqueN: 0,
        rotorTempC: 35,
        brakeFadeMult: 1,
        surfaceType: "asphalt",
        surfaceMu: 1.0,
        worldHubPos: M.vec3(),
        worldContactPos: M.vec3(),
        worldForce: M.vec3(),
        tire: ApexSim.Tire.createTireState(compound, wheelSpec),
      });
    }
    const prevWheelCalib = sim.wheels
      ? sim.wheels.map((w) => ({
          mountX: w.mountX,
          baseMountX: w.baseMountX,
          mountY: w.mountY,
          zFreeBody: w.zFreeBody,
          latOffsetM: w.latOffsetM,
        }))
      : null;
    recomputeCornerGeometry(sim);
    if (prevWheelCalib && sim.wheels) {
      for (let i = 0; i < Math.min(prevWheelCalib.length, sim.wheels.length); i++) {
        const pc = prevWheelCalib[i];
        const w = sim.wheels[i];
        if (pc.mountX !== undefined) w.mountX = pc.mountX;
        if (pc.baseMountX !== undefined) w.baseMountX = pc.baseMountX;
        if (pc.mountY !== undefined) w.mountY = pc.mountY;
        if (pc.zFreeBody !== undefined) w.zFreeBody = pc.zFreeBody;
        if (pc.latOffsetM !== undefined) w.latOffsetM = pc.latOffsetM;
      }
    }
    for (let i = 0; i < 4; i++) {
      sim.wheels[i].u = sim.wheels[i].staticSpringDefl;
      sim.wheels[i].prevU = sim.wheels[i].u;
      sim.wheels[i].renderU = sim.wheels[i].u;
    }
  }

  function resetToZone(sim, zoneId) {
    const zones = ApexSim.Track.SPAWN_ZONES;
    const zInfo = zones[zoneId] || zones.house;
    sim.zoneId = zInfo.id;

    const sx = zInfo.x;
    const sy = zInfo.y;
    const syaw = zInfo.yawDeg * M.DEG2RAD;
    const ground = ApexSim.Track.getGroundSample(sx, sy);

    const prevWheelCalib = sim.wheels
      ? sim.wheels.map((w) => ({
          mountX: w.mountX,
          baseMountX: w.baseMountX,
          mountY: w.mountY,
          zFreeBody: w.zFreeBody,
          latOffsetM: w.latOffsetM,
        }))
      : null;
    recomputeCornerGeometry(sim);
    if (prevWheelCalib && sim.wheels) {
      for (let i = 0; i < Math.min(prevWheelCalib.length, sim.wheels.length); i++) {
        const pc = prevWheelCalib[i];
        const w = sim.wheels[i];
        if (pc.mountX !== undefined) w.mountX = pc.mountX;
        if (pc.baseMountX !== undefined) w.baseMountX = pc.baseMountX;
        if (pc.mountY !== undefined) w.mountY = pc.mountY;
        if (pc.zFreeBody !== undefined) w.zFreeBody = pc.zFreeBody;
        if (pc.latOffsetM !== undefined) w.latOffsetM = pc.latOffsetM;
      }
    }
    sim.pos = M.vec3(sx, sy, ground.z + sim.derived.cgH);
    sim.prevPos = { ...sim.pos };
    sim.renderPos = { ...sim.pos };
    sim.vel = M.vec3(0, 0, 0);
    sim.quat = M.quatFromEulerZYX(syaw, 0, 0);
    sim.prevQuat = { ...sim.quat };
    sim.renderQuat = { ...sim.quat };
    sim.omegaBody = M.vec3(0, 0, 0);
    sim.accelBody = M.vec3(0, 0, 0);
    sim.rollDeg = 0;
    sim.pitchDeg = 0;
    sim.motoLeanRad = 0;
    sim.rollover = false;
    sim.damagePct = 0;
    sim.bodySteerRad = 0;
    sim.rackAngleRad = 0;
    sim.currentZoneName = ground.zoneName;

    const compound = ApexSim.TIRE_COMPOUNDS[sim.spec.tires.compound];
    for (let i = 0; i < 4; i++) {
      const w = sim.wheels[i];
      const wheelSpec = w.isFront ? sim.spec.tires.front : sim.spec.tires.rear;
      w.u = w.staticSpringDefl;
      w.prevU = w.u;
      w.renderU = w.u;
      w.uDot = 0;
      w.omega = 0;
      w.steerAngle = 0;
      w.rotorTempC = 35;
      w.tire = ApexSim.Tire.createTireState(compound, wheelSpec);
    }

    sim.drivetrain.gear = 1;
    sim.drivetrain.targetGear = 1;
    sim.drivetrain.shiftTimer = 0;
    sim.drivetrain.engineRunning = true;
    sim.drivetrain.omegaE = (sim.spec.engine.idleRpm * Math.PI) / 30;
    sim.drivetrain.rpm = sim.spec.engine.idleRpm;
    sim.drivetrain.boostBar = -0.35;
    sim.drivetrain.stalled = false;
    sim.drivetrain.wheelDriveTorques = [0, 0, 0, 0];
    sim.drivetrain.clutchRamp = 1.0;
    if (sim.inputFilter) {
      sim.inputFilter.throttle = 0;
      sim.inputFilter.brake = 0;
      sim.inputFilter.steer = 0;
      sim.inputFilter.autoReverseHoldTimer = 0;
      sim.inputFilter.prevOutThrottle = 0;
      sim.inputFilter.prevOutBrake = 0;
      sim.inputFilter.prevOutSteer = 0;
    }

    sim.timing = createTimingState();
    if (ApexSim.Toll) ApexSim.Toll.resetCrossingLatches(sim);
  }

  function setTransferMode(sim, mode) {
    if (["2H", "4H", "4L"].includes(mode)) {
      sim.drivetrain.transferMode = mode;
    }
  }

  function setTerrainMode(sim, mode) {
    if (["normal", "snow", "mud", "sand"].includes(mode)) {
      sim.drivetrain.terrainMode = mode;
    }
  }

  function setDriveMode(sim, mode) {
    if (["eco", "normal", "sport"].includes(mode)) {
      sim.drivetrain.driveMode = mode;
    }
  }

  function cycleDriveMode(sim) {
    const order = ["eco", "normal", "sport"];
    const cur = sim.drivetrain.driveMode || "normal";
    const next = order[(order.indexOf(cur) + 1) % order.length];
    sim.drivetrain.driveMode = next;
    return next;
  }

  function toggleEngine(sim) {
    sim.drivetrain.engineRunning = !sim.drivetrain.engineRunning;
    if (sim.drivetrain.engineRunning) {
      sim.drivetrain.stalled = false;
      sim.drivetrain.omegaE = Math.max(sim.drivetrain.omegaE, (sim.spec.engine.idleRpm * Math.PI) / 30 * 0.85);
    }
  }

  function shiftUp(sim) {
    const drv = sim.drivetrain;
    const forwardGears = sim.spec.drivetrain.gearRatios.length - 1;
    if (drv.shiftTimer > 0) return false;
    const cur = drv.gear;
    const next = Math.min(forwardGears, cur + 1);
    if (next === cur) {
      drv.gearWarning = "TOP GEAR";
      drv.gearWarningTimer = 1.0;
      return false;
    }
    if (cur < 0 && next >= 0 && Math.abs(sim.speedMps) > 2.2) {
      drv.gearWarning = "SLOW TO LEAVE R";
      drv.gearWarningTimer = 1.3;
      return false;
    }
    drv.targetGear = next;
    drv.shiftTimer = sim.controls.gearboxMode === "manual" ? Math.min(0.14, sim.spec.drivetrain.shiftTimeSec) : sim.spec.drivetrain.shiftTimeSec;
    drv.lastShiftDir = 1;
    drv.gearWarning = "";
    return true;
  }

  function shiftDown(sim) {
    const drv = sim.drivetrain;
    if (drv.shiftTimer > 0) return false;
    const cur = drv.gear;
    const minGear = (sim.spec.drivetrain.reverseRatios && sim.spec.drivetrain.reverseRatios.length > 1)
      ? -sim.spec.drivetrain.reverseRatios.length
      : -1;
    const next = Math.max(minGear, cur - 1);
    if (next === cur) {
      drv.gearWarning = "REVERSE MAX";
      drv.gearWarningTimer = 1.0;
      return false;
    }
    // Reverse engagement safeguard: must be stationary or crawling
    if (cur >= 0 && next < 0 && Math.abs(sim.speedMps) > 1.35) {
      drv.gearWarning = "STOP TO ENGAGE R";
      drv.gearWarningTimer = 1.8;
      return false;
    }
    // Over-rev protection when downshifting between forward gears
    if (next >= 1) {
      const nextRatio = Math.abs(ApexSim.Drivetrain.getTotalGearRatio(sim.spec, next, drv.transferMode));
      const driveOmega = Math.abs(0.5 * (sim.wheels[2].omega + sim.wheels[3].omega));
      const projRpm = (driveOmega * nextRatio * 30) / Math.PI;
      if (projRpm > sim.spec.engine.limiterRpm * 1.08) {
        drv.gearWarning = "OVER-REV BLOCKED";
        drv.gearWarningTimer = 1.8;
        return false;
      }
    }
    drv.targetGear = next;
    drv.shiftTimer = sim.controls.gearboxMode === "manual" ? Math.min(0.12, sim.spec.drivetrain.shiftTimeSec * 0.85) : sim.spec.drivetrain.shiftTimeSec * 0.85;
    drv.lastShiftDir = -1;
    drv.gearWarning = "";
    return true;
  }

  function shiftNeutral(sim) {
    sim.drivetrain.gear = 0;
    sim.drivetrain.targetGear = 0;
    sim.drivetrain.shiftTimer = 0;
    sim.drivetrain.gearWarning = "";
  }

  function selectGear(sim, target) {
    const drv = sim.drivetrain;
    const forwardGears = sim.spec.drivetrain.gearRatios.length - 1;
    const minGear = (sim.spec.drivetrain.reverseRatios && sim.spec.drivetrain.reverseRatios.length > 1)
      ? -sim.spec.drivetrain.reverseRatios.length
      : -1;
    const clamped = M.clamp(Math.round(target), minGear, forwardGears);
    if (clamped === drv.gear) return true;
    if (clamped < 0 && drv.gear >= 0 && Math.abs(sim.speedMps) > 1.35) {
      drv.gearWarning = "STOP TO ENGAGE R";
      drv.gearWarningTimer = 1.8;
      return false;
    }
    if (clamped >= 1 && clamped < drv.gear) {
      const nextRatio = Math.abs(ApexSim.Drivetrain.getTotalGearRatio(sim.spec, clamped, drv.transferMode));
      const driveOmega = Math.abs(0.5 * (sim.wheels[2].omega + sim.wheels[3].omega));
      const projRpm = (driveOmega * nextRatio * 30) / Math.PI;
      if (projRpm > sim.spec.engine.limiterRpm * 1.08) {
        drv.gearWarning = "OVER-REV BLOCKED";
        drv.gearWarningTimer = 1.8;
        return false;
      }
    }
    drv.targetGear = clamped;
    drv.shiftTimer = sim.controls.gearboxMode === "manual" ? Math.min(0.12, sim.spec.drivetrain.shiftTimeSec) : sim.spec.drivetrain.shiftTimeSec;
    drv.lastShiftDir = clamped > drv.gear ? 1 : -1;
    drv.gearWarning = "";
    return true;
  }

  function toggleWinch(sim) {
    const w = sim.winch;
    if (w.active) {
      w.active = false;
      w.anchorWorld = null;
      w.reeling = 0;
      w.tensionN = 0;
      return false;
    }
    const fwd = M.quatRotateVec(sim.quat, { x: 1, y: 0, z: 0 });
    const ax = sim.pos.x + fwd.x * 26;
    const ay = sim.pos.y + fwd.y * 26;
    const ag = ApexSim.Track.getGroundSample(ax, ay);
    w.anchorWorld = M.vec3(ax, ay, ag.z + 0.65);
    w.cableLengthM = M.vec3Len(M.vec3Sub(w.anchorWorld, sim.pos));
    w.active = true;
    w.reeling = 0;
    return true;
  }

  function setWinchReel(sim, dir) {
    if (!sim.winch.active) toggleWinch(sim);
    sim.winch.reeling = M.clamp(dir, -1, 1);
  }

  function recoverVehicle(sim) {
    const g = ApexSim.Track.getGroundSample(sim.pos.x, sim.pos.y, sim.pos.z);
    const fwd = M.quatRotateVec(sim.quat, { x: 1, y: 0, z: 0 });
    const yaw = Math.atan2(fwd.y, fwd.x);
    sim.pos.z = g.z + sim.derived.cgH + 0.35;
    sim.prevPos = { ...sim.pos };
    sim.renderPos = { ...sim.pos };
    sim.vel = M.vec3(0, 0, 0);
    sim.omegaBody = M.vec3(0, 0, 0);
    sim.quat = M.quatFromEulerZYX(yaw, 0, 0);
    sim.prevQuat = { ...sim.quat };
    sim.renderQuat = { ...sim.quat };
    sim.rollover = false;
    sim.winch.active = false;
    sim.winch.reeling = 0;
    for (let i = 0; i < 4; i++) sim.wheels[i].omega = 0;
  }

  function deployTractionBoards(sim) {
    if (sim.tractionBoards.active) {
      sim.tractionBoards.active = false;
      sim.tractionBoards.timerSec = 0;
      return false;
    }
    sim.tractionBoards.active = true;
    sim.tractionBoards.timerSec = 9.0;
    return true;
  }

  function toggleCruiseControl(sim) {
    const cc = sim.cruiseControl;
    if (cc.enabled) {
      cc.enabled = false;
      return false;
    }
    if (sim.drivetrain.gear > 0) {
      cc.enabled = true;
      cc.targetKmh = M.clamp(Math.round(Math.max(30, sim.speedKmh) / 5) * 5, 25, 160);
      return true;
    }
    return false;
  }

  function adjustCruiseSpeed(sim, deltaKmh) {
    sim.cruiseControl.targetKmh = M.clamp(sim.cruiseControl.targetKmh + deltaKmh, 20, 180);
  }

  const _steerOut = [0, 0, 0, 0];
  function computeSteerAngles(sim, steerInput) {
    const st = sim.spec.steering;
    const maxSteer = st.maxWheelAngleDeg * M.DEG2RAD;
    const speedFactor = st.speedSensitive
      ? M.lerp(1.0, st.highSpeedSteerScale || 0.34, M.smoothstep(8.0, 55.0, M.vec3Len(sim.vel)))
      : 1.0;
    const avg = steerInput * maxSteer * speedFactor;
    const L = sim.spec.chassis.wheelbase;
    const Tf = sim.spec.chassis.trackFront;
    const ack = st.ackermannPct;

    let dFL = 0, dFR = 0;
    if (Math.abs(avg) > 1e-5) {
      const absAvg = Math.abs(avg);
      const R = L / Math.tan(absAvg);
      const inner100 = Math.atan(L / Math.max(0.35, R - Tf * 0.5));
      const outer100 = Math.atan(L / (R + Tf * 0.5));
      const inner = M.lerp(absAvg, inner100, ack);
      const outer = M.lerp(absAvg, outer100, ack);
      if (avg > 0) {
        dFL = inner;
        dFR = outer;
      } else {
        dFL = -outer;
        dFR = -inner;
      }
    }

    const frontToe = sim.spec.suspension.front.toeDeg * M.DEG2RAD;
    const rearToe = sim.spec.suspension.rear.toeDeg * M.DEG2RAD;
    _steerOut[0] = dFL - 1 * frontToe;
    _steerOut[1] = dFR - (-1) * frontToe;
    _steerOut[2] = -1 * rearToe;
    _steerOut[3] = 1 * rearToe;
    return _steerOut;
  }

  function computeDamperForce(axle, uDot) {
    if (uDot >= 0) {
      if (uDot <= axle.kneeVelMps) return axle.slowBump * uDot;
      return axle.slowBump * axle.kneeVelMps + axle.fastBump * (uDot - axle.kneeVelMps);
    }
    const v = -uDot;
    if (v <= axle.kneeVelMps) return -(axle.slowRebound * v);
    return -(axle.slowRebound * axle.kneeVelMps + axle.fastRebound * (v - axle.kneeVelMps));
  }

  function resolveBuildingCollisions(sim) {
    const colliders = ApexSim.Track.COLLIDERS;
    const hw = sim.spec.chassis.width ? sim.spec.chassis.width * 0.5 : sim.spec.style.width * 0.48;
    const hl = sim.spec.style.length * 0.48;
    const rCar = Math.max(hw, 1.05);
    const fwd = M.quatRotateVec(sim.quat, { x: 1, y: 0, z: 0 });
    const sampleOffsets = [-hl * 0.68, 0, hl * 0.68];

    sim.lastImpactImpulse = 0;

    for (let c = 0; c < colliders.length; c++) {
      const box = colliders[c];
      if (sim.pos.z > box.maxZ + 1.5) continue;
      // Quick broadphase
      if (sim.pos.x + hl + 1 < box.minX || sim.pos.x - hl - 1 > box.maxX ||
          sim.pos.y + hl + 1 < box.minY || sim.pos.y - hl - 1 > box.maxY) {
        continue;
      }

      for (const off of sampleOffsets) {
        const px = sim.pos.x + fwd.x * off;
        const py = sim.pos.y + fwd.y * off;
        const cx = M.clamp(px, box.minX, box.maxX);
        const cy = M.clamp(py, box.minY, box.maxY);
        const dx = px - cx;
        const dy = py - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < rCar) {
          let nx = 1, ny = 0, pen = rCar - dist;
          if (dist > 1e-4) {
            nx = dx / dist;
            ny = dy / dist;
          } else {
            // Inside AABB: push out closest edge
            const dL = Math.abs(px - box.minX);
            const dR = Math.abs(box.maxX - px);
            const dB = Math.abs(py - box.minY);
            const dT = Math.abs(box.maxY - py);
            const m = Math.min(dL, dR, dB, dT);
            if (m === dL) { nx = -1; ny = 0; }
            else if (m === dR) { nx = 1; ny = 0; }
            else if (m === dB) { nx = 0; ny = -1; }
            else { nx = 0; ny = 1; }
            pen = rCar + m;
          }
          sim.pos.x += nx * pen;
          sim.pos.y += ny * pen;
          const vn = sim.vel.x * nx + sim.vel.y * ny;
          if (vn < 0) {
            const impulse = -vn * 1.25;
            sim.vel.x -= vn * 1.28 * nx;
            sim.vel.y -= vn * 1.28 * ny;
            // Friction scrape
            sim.vel.x *= 0.92;
            sim.vel.y *= 0.92;
            if (impulse > 2.5) {
              sim.lastImpactImpulse = Math.max(sim.lastImpactImpulse, impulse);
              sim.damagePct = M.clamp(sim.damagePct + (impulse - 2.5) * 0.85, 0, 100);
            }
          }
        }
      }
    }
  }

  // Pre-allocated substep scratch buffers (zero heap churn at 240 Hz)
  const _wheelContacts = [
    { surfaceType: "asphalt", rollingMult: 1.0, fz: 0 },
    { surfaceType: "asphalt", rollingMult: 1.0, fz: 0 },
    { surfaceType: "asphalt", rollingMult: 1.0, fz: 0 },
    { surfaceType: "asphalt", rollingMult: 1.0, fz: 0 },
  ];
  const _wheelVx = [0, 0, 0, 0];
  const _wheelVy = [0, 0, 0, 0];
  const _wheelFwds = [M.vec3(), M.vec3(), M.vec3(), M.vec3()];
  const _wheelLefts = [M.vec3(), M.vec3(), M.vec3(), M.vec3()];
  const _wheelGroundNormals = [M.vec3(0, 0, 1), M.vec3(0, 0, 1), M.vec3(0, 0, 1), M.vec3(0, 0, 1)];
  const _arbForces = [0, 0, 0, 0];
  const _absScale = [1, 1, 1, 1];
  const _wheelOmegas = [0, 0, 0, 0];
  const _wheelInertias = [0, 0, 0, 0];
  const _wheelExtTorques = [0, 0, 0, 0];
  const _wheelBrakeCaps = [0, 0, 0, 0];
  const _wheelRollTorques = [0, 0, 0, 0];
  const _cornerSuspForces = [0, 0, 0, 0];
  const _cornerTireBody = [M.vec3(), M.vec3(), M.vec3(), M.vec3()];
  const _cornerGeomForces = [0, 0, 0, 0];

  function stepSubstep(sim, dt) {
    const s = sim.spec;
    const drv = sim.drivetrain;
    const ctrl = sim.controls;
    const compound = ApexSim.TIRE_COMPOUNDS[s.tires.compound];
    if (!sim.derived || sim._geomDirty || Math.abs(getTotalMassKg(sim) - (sim._geomMassSnapshot || 0)) > 1.5) {
      const prevWheelCalib = sim.wheels
      ? sim.wheels.map((w) => ({
          mountX: w.mountX,
          baseMountX: w.baseMountX,
          mountY: w.mountY,
          zFreeBody: w.zFreeBody,
          latOffsetM: w.latOffsetM,
        }))
      : null;
    recomputeCornerGeometry(sim);
    if (prevWheelCalib && sim.wheels) {
      for (let i = 0; i < Math.min(prevWheelCalib.length, sim.wheels.length); i++) {
        const pc = prevWheelCalib[i];
        const w = sim.wheels[i];
        if (pc.mountX !== undefined) w.mountX = pc.mountX;
        if (pc.baseMountX !== undefined) w.baseMountX = pc.baseMountX;
        if (pc.mountY !== undefined) w.mountY = pc.mountY;
        if (pc.zFreeBody !== undefined) w.zFreeBody = pc.zFreeBody;
        if (pc.latOffsetM !== undefined) w.latOffsetM = pc.latOffsetM;
      }
    }
    }

    const { a, b, cgH, totalMass, sprungMass } = sim.derived;

    sim.bodySteerRad = M.clamp(ctrl.steer, -1, 1);
    sim.rackAngleRad = sim.bodySteerRad * s.steering.maxWheelAngleDeg * M.DEG2RAD * s.steering.steeringRatio;
    const steerAngles = computeSteerAngles(sim, sim.bodySteerRad);

    const bodyUpW = M.quatRotateVec(sim.quat, M.vec3(0, 0, 1));
    const omegaWorld = M.quatRotateVec(sim.quat, sim.omegaBody);
    const velBody = M.quatUnrotateVec(sim.quat, sim.vel);
    const gBody = M.quatUnrotateVec(sim.quat, M.vec3(0, 0, -M.GRAVITY));

    const airSpeed = M.vec3Len(velBody);
    const qDyn = 0.5 * 1.225 * airSpeed * airSpeed;
    const wingScale = sim.setup.rearWingScale || 1.0;
    const drsOn = s.aero.drsAvailable && ctrl.drsRequest && airSpeed > 18 && ctrl.brake < 0.1;
    sim.drsActive = drsOn;

    const cd = s.aero.cd * (drsOn ? s.aero.drsDragFactor : 1.0);
    const dragMag = qDyn * cd * s.aero.frontalArea;
    const aeroDragBody = airSpeed > 0.2 ? M.vec3Scale(velBody, -dragMag / airSpeed) : M.vec3(0, 0, 0);

    const pitchDiff = (sim.wheels[0].u + sim.wheels[1].u - sim.wheels[2].u - sim.wheels[3].u) * 0.5;
    const pitchMult = M.clamp(1 + pitchDiff * s.aero.pitchSensitivity * 8, 0.75, 1.35);
    const dfFront = qDyn * s.aero.frontalArea * s.aero.downforceCoeffFront * pitchMult;
    const dfRear = qDyn * s.aero.frontalArea * s.aero.downforceCoeffRear * wingScale * (drsOn ? s.aero.drsRearDfFactor : 1.0);

    sim.aeroDragN = dragMag;
    sim.aeroDownforceFrontN = dfFront;
    sim.aeroDownforceRearN = dfRear;

    const casterRad = s.suspension.front.casterDeg * M.DEG2RAD;
    const wetRoads = sim.roadCondition === "wet";
    const wetSurfaceSpec = ApexSim.Track.SURFACES.wet_asphalt;

    const arbF = s.suspension.front.arbStiffnessNPerM * (sim.wheels[0].u - sim.wheels[1].u);
    const arbR = s.suspension.rear.arbStiffnessNPerM * (sim.wheels[2].u - sim.wheels[3].u);
    _arbForces[0] = arbF; _arbForces[1] = -arbF; _arbForces[2] = arbR; _arbForces[3] = -arbR;

    for (let i = 0; i < 4; i++) {
      const w = sim.wheels[i];
      const axle = w.isFront ? s.suspension.front : s.suspension.rear;
      const wheelSpec = w.isFront ? s.tires.front : s.tires.rear;

      w.steerAngle = steerAngles[i];
      const relTravel = w.u - w.staticSpringDefl;
      const camberBody = w.side * (axle.camberDeg * M.DEG2RAD + axle.camberGainDegPerM * M.DEG2RAD * relTravel) +
        (w.isFront ? Math.sin(casterRad) * Math.sin(w.steerAngle) : 0);
      w.camberBodyRad = camberBody;

      const hubBody = M.vec3(w.mountX, w.mountY, w.zFreeBody + w.u);
      const rHubWorld = M.quatRotateVec(sim.quat, hubBody);
      const hubWorld = M.vec3Add(sim.pos, rHubWorld);
      w.worldHubPos = hubWorld;

      const ground = ApexSim.Track.getGroundSample(hubWorld.x, hubWorld.y, hubWorld.z);
      let effSurface = ground.surfaceType;
      let effMu = ground.mu;
      let effRollMult = ground.rollingMult;
      if (wetRoads && (effSurface === "asphalt" || effSurface === "concrete" || effSurface === "broken_asphalt") && wetSurfaceSpec) {
        const wasBroken = effSurface === "broken_asphalt";
        effSurface = "wet_asphalt";
        effMu = wasBroken ? wetSurfaceSpec.mu * 0.90 : wetSurfaceSpec.mu;
        effRollMult = wetSurfaceSpec.rollingMult;
      }
      w.surfaceType = effSurface;
      w.surfaceMu = effMu;
      const nG = _wheelGroundNormals[i];
      nG.x = ground.nx; nG.y = ground.ny; nG.z = ground.nz;

      const hubVelWorld = M.vec3Add(
        M.vec3Add(sim.vel, M.vec3Cross(omegaWorld, rHubWorld)),
        M.vec3Scale(bodyUpW, w.uDot)
      );

      // Contact-patch translational velocity omits vertical suspension stroke uDot so squat/bump never leaks into tire slip
      const rCpLocal = M.vec3(w.mountX, w.mountY, (w.zFreeBody + w.u) - w.loadedRadius);
      const rCpWorld = M.quatRotateVec(sim.quat, rCpLocal);
      const cpVelWorld = M.vec3Add(sim.vel, M.vec3Cross(omegaWorld, rCpWorld));

      // Deterministic micro-roughness excitation on dirt/gravel/broken asphalt
      const microBump = ground.roughnessAmp > 0.003
        ? ground.roughnessAmp * Math.sin(hubWorld.x * 5.2 + hubWorld.y * 4.7)
        : 0;
      const hPerp = (hubWorld.z - (ground.z + microBump)) * ground.nz;
      const tireDefl = Math.max(0, wheelSpec.radiusM - hPerp);
      w.tireDefl = tireDefl;
      w.loadedRadius = wheelSpec.radiusM - 0.34 * Math.min(tireDefl, 0.085);

      let fz = 0;
      if (tireDefl > 0) {
        const vIntoGround = -M.vec3Dot(hubVelWorld, nG);
        fz = Math.max(0, wheelSpec.verticalStiffnessNPerM * tireDefl + wheelSpec.verticalDamping * vIntoGround);
      }
      w.worldContactPos.x = hubWorld.x; w.worldContactPos.y = hubWorld.y; w.worldContactPos.z = ground.z;

      const cosD = Math.cos(w.steerAngle);
      const sinD = Math.sin(w.steerAngle);
      const wheelHeadingWorld = M.quatRotateVec(sim.quat, M.vec3(cosD, sinD, 0));
      const fwdProj = M.vec3Sub(wheelHeadingWorld, M.vec3Scale(nG, M.vec3Dot(wheelHeadingWorld, nG)));
      const fwdG = M.vec3Normalize(fwdProj);
      const leftG = M.vec3Cross(nG, fwdG);

      _wheelFwds[i].x = fwdG.x; _wheelFwds[i].y = fwdG.y; _wheelFwds[i].z = fwdG.z;
      _wheelLefts[i].x = leftG.x; _wheelLefts[i].y = leftG.y; _wheelLefts[i].z = leftG.z;
      _wheelVx[i] = M.vec3Dot(cpVelWorld, fwdG);
      _wheelVy[i] = M.vec3Dot(cpVelWorld, leftG);

      const cosG = Math.cos(camberBody);
      const sinG = Math.sin(camberBody);
      const spindleBody = M.vec3(-sinD * cosG, cosD * cosG, -sinG);
      const spindleWorld = M.quatRotateVec(sim.quat, spindleBody);
      const sinRoadCamber = M.clamp(M.vec3Dot(spindleWorld, nG), -0.65, 0.65);
      w.camberRoadRad = -Math.asin(sinRoadCamber);

      const boardBoost = (sim.tractionBoards && sim.tractionBoards.active && (effSurface === "mud" || effSurface === "dirt" || effSurface === "gravel" || effSurface === "grass")) ? 0.42 : 0;
      ApexSim.Tire.stepTire(w.tire, {
        dt,
        fz,
        vx: _wheelVx[i],
        vy: _wheelVy[i],
        omega: w.omega,
        loadedRadius: w.loadedRadius,
        camberRoadRad: w.camberRoadRad,
        side: w.side,
        surfaceMu: effMu,
        surfaceType: effSurface,
        compound,
        wheelSpec,
        casterTrailM: w.isFront ? s.steering.casterTrailM : 0,
        coldPsi: w.coldPsi,
        gripMult: sim.setup.tireGripMult || 1.0,
        tractionBoardBoost: boardBoost,
      });

      const prevUDot = w.uDot;
      let fSpring = w.wheelRate * Math.max(0, w.u);
      let fDamp = computeDamperForce(axle, w.uDot);
      if (w.u > w.uBumpStop) {
        const db = w.u - w.uBumpStop;
        fSpring += axle.bumpStopNPerM * db + axle.bumpStopNPerM * 8 * db * db;
        if (w.uDot > 0) fDamp += 3600 * w.uDot;
      } else if (w.u < 0) {
        const dd = -w.u;
        fSpring -= 140000 * dd;
        fDamp -= 2600 * w.uDot;
      }
      w.suspForceN = fSpring + fDamp + _arbForces[i];
      w.impactPulse = Math.max(w.impactPulse * Math.exp(-8 * dt), Math.max(0, prevUDot - 0.35));

      _wheelContacts[i].surfaceType = effSurface;
      _wheelContacts[i].rollingMult = effRollMult;
      _wheelContacts[i].fz = fz;
    }

    // Driver Aids modulated by 4XPLOR Terrain Mode
    const tMode = drv.terrainMode;
    const rawBrakeIn = M.clamp(ctrl.brake, 0, 1);
    const brakeInput = rawBrakeIn > 0.005 ? Math.min(1.25, Math.pow(rawBrakeIn, 1.22) * (sim.setup.brakeResponseMult || 1.0)) : 0;
    const handbrakeInput = M.clamp(ctrl.handbrake, 0, 1);

    let absTargetKappa = s.electronics.absMode === "track" ? -0.115 : -0.095;
    if (tMode === "mud") absTargetKappa = -0.22;
    else if (tMode === "sand") absTargetKappa = -0.24;
    else if (tMode === "snow") absTargetKappa = -0.075;

    const absEnabled = s.electronics.absMode !== "off" && brakeInput > 0.04 && airSpeed > 2.0;
    sim.absActive = false;
    for (let i = 0; i < 4; i++) {
      _absScale[i] = 1;
      sim.absWheelActive[i] = false;
      if (absEnabled && sim.wheels[i].tire.fz > 50 && sim.wheels[i].tire.kappa < absTargetKappa) {
        const err = (-sim.wheels[i].tire.kappa) - (-absTargetKappa);
        _absScale[i] = M.clamp(1 - err * 22, 0.0, 1);
        sim.absWheelActive[i] = true;
        sim.absActive = true;
      }
    }

    // Smooth Proportional Traction Control + Asymmetric Brake-LSD (zero RPM hunting / zero launch bog)
    let targetTcsCut = 0;
    sim.tcsWheelBrake[0] = 0; sim.tcsWheelBrake[1] = 0; sim.tcsWheelBrake[2] = 0; sim.tcsWheelBrake[3] = 0;
    sim.tcsActive = false;
    const caps = getElectronicsCapabilities(sim);
    const effectiveTcs = caps.tcsEnabled
      ? (tMode === "snow" ? Math.max(s.electronics.tcsLevel, 3) : s.electronics.tcsLevel)
      : 0;
    if (effectiveTcs > 0 && ctrl.throttle > 0.08 && drv.gear > 0) {
      let slipThresh = effectiveTcs === 1 ? 0.22 : effectiveTcs === 2 ? 0.14 : 0.09;
      if (tMode === "mud") slipThresh = 0.28;
      const slipSpeedAllow = effectiveTcs === 1 ? 2.4 : effectiveTcs === 2 ? 1.5 : 0.9;
      const effDrive = ApexSim.Drivetrain.getEffectiveDriveType(s, drv);
      const checkCount = effDrive === "AWD" ? 4 : 2;
      const startIdx = effDrive === "RWD" ? 2 : 0;

      let minDrivenOmega = Infinity;
      let maxExcessSlip = 0;
      for (let ci = startIdx; ci < startIdx + checkCount; ci++) {
        if (sim.wheels[ci].tire.fz > 50) {
          minDrivenOmega = Math.min(minDrivenOmega, Math.max(0, sim.wheels[ci].omega));
        }
      }
      const refRoadV = Math.max(2.2, velBody.x);
      for (let ci = startIdx; ci < startIdx + checkCount; ci++) {
        const wCheck = sim.wheels[ci];
        if (wCheck.tire.fz <= 50) continue;
        const wheelSurfaceV = wCheck.omega * wCheck.loadedRadius;
        const excessV = Math.max(0, wheelSurfaceV - refRoadV - slipSpeedAllow);
        const rawSlip = velBody.x > 2.0 ? wCheck.tire.kappa : 0;
        const effSlip = Math.max(rawSlip, excessV / Math.max(6.0, refRoadV));
        if (effSlip > slipThresh && excessV > 0.1) {
          maxExcessSlip = Math.max(maxExcessSlip, effSlip - slipThresh);
          // Differential brake-LSD: trim ONLY if this wheel spins noticeably faster than slowest driven wheel
          const axleDiffV = Math.max(0, (wCheck.omega - minDrivenOmega) * wCheck.loadedRadius);
          if (axleDiffV > 0.9) {
            sim.tcsWheelBrake[ci] = M.clamp((axleDiffV - 0.9) * 165, 0, 420);
          }
        }
      }
      if (maxExcessSlip > 0) {
        targetTcsCut = M.clamp(maxExcessSlip * (1.6 + effectiveTcs * 0.55), 0, 0.56);
        sim.tcsActive = true;
      }
    }
    const prevTcsCut = sim.tcsThrottleCut || 0;
    const tcsRate = targetTcsCut > prevTcsCut ? 11.0 : 4.0;
    const smoothedTcsCut = prevTcsCut + (targetTcsCut - prevTcsCut) * Math.min(1, tcsRate * dt);
    const finalTcsCut = smoothedTcsCut < 0.005 ? 0 : smoothedTcsCut;
    ctrl.tcsThrottleCut = finalTcsCut;
    sim.tcsThrottleCut = finalTcsCut;

    sim.escWheelBrake[0] = 0; sim.escWheelBrake[1] = 0; sim.escWheelBrake[2] = 0; sim.escWheelBrake[3] = 0;
    sim.escActive = false;
    const escActiveMode = (drv.transferMode === "4L" || tMode === "sand" || tMode === "mud") ? "off" : s.electronics.escMode;
    if (escActiveMode !== "off" && velBody.x > 1.8) {
      const isSport = escActiveMode === "sport";
      const avgSteer = (steerAngles[0] + steerAngles[1]) * 0.5;
      const kUndersteer = 0.0022;
      const rGeom = (velBody.x * Math.tan(avgSteer)) / (s.chassis.wheelbase * (1 + kUndersteer * velBody.x * velBody.x));
      const rPhysMax = (0.95 * M.GRAVITY) / Math.max(4.5, velBody.x);
      const rTarget = M.clamp(rGeom, -rPhysMax, rPhysMax);
      const yawErr = sim.omegaBody.z - rTarget;
      const sideSlip = Math.atan2(velBody.y, Math.max(2, Math.abs(velBody.x)));
      const yawThresh = tMode === "snow" ? 0.08 : isSport ? 0.28 : 0.14;
      const slipThresh = tMode === "snow" ? 0.07 : isSport ? 0.22 : 0.12;

      if (Math.abs(yawErr) > yawThresh || Math.abs(sideSlip) > slipThresh) {
        const gain = isSport ? 1500 : 2500;
        const excessYaw = Math.max(0, Math.abs(yawErr) - yawThresh);
        const excessSlip = Math.max(0, Math.abs(sideSlip) - slipThresh);
        const cmd = M.clamp((excessYaw + excessSlip * 0.8) * gain, 0, 2200);
        if (cmd > 40) {
          sim.escActive = true;
          if (yawErr > 0) {
            if (rTarget >= -0.05) sim.escWheelBrake[1] = cmd;
            else sim.escWheelBrake[3] = cmd;
          } else {
            if (rTarget <= 0.05) sim.escWheelBrake[0] = cmd;
            else sim.escWheelBrake[2] = cmd;
          }
          if (!isSport) {
            ctrl.tcsThrottleCut = Math.max(ctrl.tcsThrottleCut, M.clamp(excessYaw * 1.6, 0, 0.72));
          }
        }
      }
    }

    // Brakes + Rotors + Rolling Resistance
    const biasF = s.brakes.defaultBiasFront;
    const biasR = 1 - biasF;

    // Scale reflected axle inertia cleanly when tires carry ground load so rigid clutch solves reflect vehicle mass
    const groundedWeight = _wheelContacts[0].fz + _wheelContacts[1].fz + _wheelContacts[2].fz + _wheelContacts[3].fz;
    const roadGripCoupling = M.clamp(groundedWeight / Math.max(1000, totalMass * M.GRAVITY * 0.4), 0, 1);
    const reflectedMassInertia = 0.25 * roadGripCoupling * totalMass * (s.tires.rear.radiusM * s.tires.rear.radiusM);

    for (let i = 0; i < 4; i++) {
      const w = sim.wheels[i];
      const wheelSpec = w.isFront ? s.tires.front : s.tires.rear;
      const baseMax = w.isFront ? s.brakes.maxTorqueFrontNm : s.brakes.maxTorqueRearNm;
      const biasNorm = w.isFront ? biasF / 0.64 : biasR / 0.36;

      let fadeMult = 1.0;
      if (w.rotorTempC > s.brakes.fadeStartC) {
        const f = M.clamp((w.rotorTempC - s.brakes.fadeStartC) / (s.brakes.fadeFullC - s.brakes.fadeStartC), 0, 1);
        fadeMult = 1.0 - 0.58 * f;
      }
      w.brakeFadeMult = fadeMult;

      let brakeCap = brakeInput * baseMax * biasNorm * _absScale[i] * fadeMult;
      if (!w.isFront && handbrakeInput > 0.01) {
        brakeCap = Math.max(brakeCap, handbrakeInput * s.brakes.handbrakeTorqueNm);
      }
      // Hero Splendor burnout: simultaneous throttle + brake locks front wheel and frees rear wheel to spin
      const isSplendorBurnout = s.id === "hero_splendor" && ctrl.throttle > 0.25 && rawBrakeIn > 0.25 && velBody.x < 3.5 && drv.gear > 0;
      if (isSplendorBurnout) {
        brakeCap = w.isFront ? Math.max(brakeCap, baseMax * 1.8) : 0;
      }
      brakeCap += sim.escWheelBrake[i] + sim.tcsWheelBrake[i];
      w.brakeTorqueN = brakeCap;
      _wheelBrakeCaps[i] = brakeCap;

      const cRoll = compound.rollingCoeff * _wheelContacts[i].rollingMult * (w.tire.rollingPsiMult || 1.0);
      const rollNm = cRoll * w.tire.fz * w.loadedRadius;
      _wheelRollTorques[i] = rollNm;

      const signW = Math.abs(w.omega) > 0.05 ? Math.sign(w.omega) : 0;
      const burnoutTireScale = (isSplendorBurnout && !w.isFront) ? 0.15 : 1.0;
      const tireTorque = -w.tire.fx * w.loadedRadius * burnoutTireScale;
      const approxBrakeTorque = -signW * Math.min(brakeCap, Math.abs(w.omega) * wheelSpec.inertiaKgM2 / dt * 0.5);

      _wheelOmegas[i] = w.omega;
      _wheelInertias[i] = wheelSpec.inertiaKgM2;
      _wheelExtTorques[i] = tireTorque - signW * rollNm + approxBrakeTorque;
    }

    // Hero Splendor burnout: simultaneous throttle + brake stays in 1st forward gear without triggering reverse
    const isSplendorBurnoutGlobal = s.id === "hero_splendor" && ctrl.throttle > 0.25 && rawBrakeIn > 0.25 && velBody.x < 3.5;
    let stepCtrl = ctrl;
    if (isSplendorBurnoutGlobal) {
      if (drv.gear <= 0 || drv.isShifting) { drv.gear = 1; drv.targetGear = 1; drv.isShifting = false; }
      stepCtrl = { ...ctrl, brake: 0 };
    }

    ApexSim.Drivetrain.stepDrivetrain(dt, s, drv, stepCtrl, _wheelOmegas, _wheelInertias, _wheelExtTorques, velBody.x, reflectedMassInertia * 4);

    for (let i = 0; i < 4; i++) {
      const w = sim.wheels[i];
      const wheelSpec = w.isFront ? s.tires.front : s.tires.rear;
      const Iw = wheelSpec.inertiaKgM2;
      const driveT = drv.wheelDriveTorques[i];
      const isSpBurn = s.id === "hero_splendor" && ctrl.throttle > 0.25 && rawBrakeIn > 0.25 && velBody.x < 3.5 && drv.gear > 0 && !w.isFront;
      const tireT = -w.tire.fx * w.loadedRadius * (isSpBurn ? 0.15 : 1.0);
      const rollSign = Math.abs(w.omega) > 0.03 ? Math.sign(w.omega) : 0;
      const rollT = -rollSign * _wheelRollTorques[i];

      const wFree = w.omega + ((driveT + tireT + rollT) / Iw) * dt;
      const stopTorque = (Math.abs(wFree) * Iw) / dt;
      const appliedBrake = Math.min(_wheelBrakeCaps[i], stopTorque);
      const nextOmega = wFree - Math.sign(wFree) * (appliedBrake / Iw) * dt;

      const brakePowerW = appliedBrake * Math.abs(w.omega);
      const rotorCap = s.brakes.rotorMassKg * 460;
      const rotorCool = (s.brakes.coolingCoeff + 1.45 * Math.pow(airSpeed, 0.85)) * (w.rotorTempC - 24);
      w.rotorTempC = M.clamp(w.rotorTempC + ((brakePowerW * 0.88 - rotorCool) / rotorCap) * dt, 20, 1150);

      w.omega = Math.abs(nextOmega) < 1e-4 && _wheelBrakeCaps[i] > 10 ? 0 : nextOmega;
      if (isSpBurn) w.omega = M.clamp(w.omega, 0, 22);
      w.spinAngle += w.omega * dt;
    }

    // 8. Accumulate Forces & Torques on 6-DOF Sprung Body
    let bodyForceB = M.vec3(0, 0, 0);
    let bodyTorqueB = M.vec3(0, 0, 0);
    let totalSatNm = 0;

    bodyForceB.x += totalMass * gBody.x;
    bodyForceB.y += totalMass * gBody.y;
    bodyForceB.z += sprungMass * gBody.z;

    bodyForceB = M.vec3Add(bodyForceB, aeroDragBody);
    bodyForceB.z -= (dfFront + dfRear);
    bodyTorqueB.y += aeroDragBody.x * 0.08 + dfFront * a - dfRear * b;

    // Winch Cable Tensile Force (real recovery pull physics!)
    if (sim.winch && sim.winch.active && sim.winch.anchorWorld) {
      if (sim.winch.reeling > 0) {
        sim.winch.cableLengthM = Math.max(2.2, sim.winch.cableLengthM - 2.6 * dt);
      } else if (sim.winch.reeling < 0) {
        sim.winch.cableLengthM = Math.min(35.0, sim.winch.cableLengthM + 2.6 * dt);
      }
      const bumperLocal = M.vec3(s.style.length * 0.48, 0, -0.2);
      const bumperWorld = M.vec3Add(sim.pos, M.quatRotateVec(sim.quat, bumperLocal));
      const toAnchorW = M.vec3Sub(sim.winch.anchorWorld, bumperWorld);
      const dist = M.vec3Len(toAnchorW);
      if (dist > sim.winch.cableLengthM) {
        const dirW = M.vec3Scale(toAnchorW, 1 / Math.max(0.05, dist));
        const dirB = M.quatUnrotateVec(sim.quat, dirW);
        const relRate = M.vec3Dot(velBody, dirB);
        const stretch = dist - sim.winch.cableLengthM;
        const pullMag = M.clamp(stretch * 14000 - relRate * 2400 + (sim.winch.reeling > 0 ? 9500 : 0), 0, sim.winch.maxForceN);
        sim.winch.tensionN = pullMag;
        const pullForceB = M.vec3Scale(dirB, pullMag);
        bodyForceB = M.vec3Add(bodyForceB, pullForceB);
        bodyTorqueB = M.vec3Add(bodyTorqueB, M.vec3Cross(bumperLocal, pullForceB));
      } else {
        sim.winch.tensionN = 0;
      }
    } else if (sim.winch) {
      sim.winch.tensionN = 0;
    }

    // Traction Boards decay timer
    if (sim.tractionBoards && sim.tractionBoards.active) {
      sim.tractionBoards.timerSec = Math.max(0, sim.tractionBoards.timerSec - dt);
      if (sim.tractionBoards.timerSec <= 0 || sim.speedKmh > 28) {
        sim.tractionBoards.active = false;
      }
    }

    for (let i = 0; i < 4; i++) {
      const w = sim.wheels[i];
      const axle = w.isFront ? s.suspension.front : s.suspension.rear;
      const trackHalf = (w.isFront ? s.chassis.trackFront : s.chassis.trackRear) * 0.5;
      const nG = _wheelGroundNormals[i];

      if (w.isFront) totalSatNm += w.tire.mz;

      const fWorld = M.vec3Add(
        M.vec3Scale(nG, w.tire.fz),
        M.vec3Add(M.vec3Scale(_wheelFwds[i], w.tire.fx), M.vec3Scale(_wheelLefts[i], w.tire.fy))
      );
      w.worldForce.x = fWorld.x; w.worldForce.y = fWorld.y; w.worldForce.z = fWorld.z;
      const fBody = M.quatUnrotateVec(sim.quat, fWorld);
      _cornerTireBody[i].x = fBody.x; _cornerTireBody[i].y = fBody.y; _cornerTireBody[i].z = fBody.z;

      const jackLat = -w.side * fBody.y * (axle.rollCenterHeightM / trackHalf);
      let antiPitch = 0;
      if (w.isFront) antiPitch = -axle.antiDive * Math.min(0, fBody.x) * (cgH / a);
      else antiPitch = axle.antiSquat * Math.max(0, fBody.x) * (cgH / b);

      const fGeom = M.clamp(jackLat + antiPitch, -6500, 6500);
      w.geomForceN = fGeom;
      _cornerGeomForces[i] = fGeom;
      _cornerSuspForces[i] = w.suspForceN;

      const rCp = M.vec3(w.mountX, w.mountY, (w.zFreeBody + w.u) - w.loadedRadius);
      const fHorizB = M.vec3(fBody.x, fBody.y, 0);
      bodyForceB = M.vec3Add(bodyForceB, fHorizB);
      bodyTorqueB = M.vec3Add(bodyTorqueB, M.vec3Cross(rCp, fHorizB));

      const fVertB = M.vec3(0, 0, w.suspForceN + fGeom);
      const rMount = M.vec3(w.mountX, w.mountY, 0);
      bodyForceB = M.vec3Add(bodyForceB, fVertB);
      bodyTorqueB = M.vec3Add(bodyTorqueB, M.vec3Cross(rMount, fVertB));
    }

    sim.satTorqueNm = totalSatNm;
    sim.ffbNorm = M.clamp(totalSatNm / 95, -1, 1);

    const invMassXY = 1 / totalMass;
    const invMassZ = 1 / sprungMass;
    const accelBody = M.vec3(bodyForceB.x * invMassXY, bodyForceB.y * invMassXY, bodyForceB.z * invMassZ);
    const coriolis = M.vec3Cross(sim.omegaBody, velBody);
    const nextVelBody = M.vec3Add(velBody, M.vec3Scale(M.vec3Sub(accelBody, coriolis), dt));

    const nonGravX = accelBody.x - gBody.x;
    const nonGravY = accelBody.y - gBody.y;
    const nonGravZ = accelBody.z - gBody.z;
    sim.accelBody.x = nonGravX; sim.accelBody.y = nonGravY; sim.accelBody.z = nonGravZ;
    sim.gForceLong = nonGravX / M.GRAVITY;
    sim.gForceLat = nonGravY / M.GRAVITY;
    sim.gForceVert = nonGravZ / M.GRAVITY;

    const I = sim.derived.inertia || s.chassis.inertia;
    const Iomega = M.vec3(I.x * sim.omegaBody.x, I.y * sim.omegaBody.y, I.z * sim.omegaBody.z);
    const gyro = M.vec3Cross(sim.omegaBody, Iomega);
    const alphaBody = M.vec3(
      (bodyTorqueB.x - gyro.x) / I.x,
      (bodyTorqueB.y - gyro.y) / I.y,
      (bodyTorqueB.z - gyro.z) / I.z
    );
    sim.omegaBody = M.vec3Add(sim.omegaBody, M.vec3Scale(alphaBody, dt));

    for (let i = 0; i < 4; i++) {
      const w = sim.wheels[i];
      const fBody = _cornerTireBody[i];
      const cornerBodyAccelZ = accelBody.z + (alphaBody.x * w.mountY - alphaBody.y * w.mountX);
      const fNetWheelZ = fBody.z - _cornerSuspForces[i] - _cornerGeomForces[i];
      const aWheelZ = fNetWheelZ / w.unsprungMass + gBody.z - cornerBodyAccelZ;
      w.uDot += aWheelZ * dt;
      w.u += w.uDot * dt;
      if (w.u > w.uMax) {
        w.u = w.uMax;
        if (w.uDot > 0) w.uDot *= -0.15;
      } else if (w.u < w.uMin) {
        w.u = w.uMin;
        if (w.uDot < 0) w.uDot *= -0.15;
      }
    }

    sim.quat = M.quatIntegrateBodyOmega(sim.quat, sim.omegaBody, dt);
    sim.vel = M.quatRotateVec(sim.quat, nextVelBody);
    sim.pos = M.vec3Add(sim.pos, M.vec3Scale(sim.vel, dt));

    // Rollover / Roof-contact floor & side-scrape response
    const centerGround = ApexSim.Track.getGroundSample(sim.pos.x, sim.pos.y, sim.pos.z);
    sim.currentZoneName = centerGround.zoneName;
    const euler = M.quatToEulerISO(sim.quat);
    sim.rollDeg = euler.roll * M.RAD2DEG;
    sim.pitchDeg = euler.pitch * M.RAD2DEG;

    const minChassisZ = centerGround.z + (bodyUpW.z < 0.35 ? 0.85 : 0.22);
    if (sim.pos.z < minChassisZ) {
      sim.pos.z = minChassisZ;
      if (sim.vel.z < 0) sim.vel.z = -sim.vel.z * 0.15;
      if (bodyUpW.z < 0.35) {
        // Roof/side scraping resistance on rollover
        sim.vel.x *= Math.exp(-3.5 * dt);
        sim.vel.y *= Math.exp(-3.5 * dt);
        sim.omegaBody.x *= Math.exp(-4.0 * dt);
        sim.omegaBody.y *= Math.exp(-4.0 * dt);
        sim.rollover = true;
      }
    } else if (s.isMotorcycle) {
      // Active upright balance, pitch damping, and roll damping so the motorcycle never bounces, wheelies, or tips over
      sim.rollover = false;
      sim.omegaBody.x *= Math.exp(-16 * dt);
      sim.omegaBody.y *= Math.exp(-8.0 * dt);
      if (Math.abs(euler.roll) > 0.005 || Math.abs(euler.pitch) > 0.06) {
        const uprightQ = M.quatFromEulerZYX(euler.yaw, M.clamp(euler.pitch, -0.06, 0.06), 0);
        sim.quat = M.quatSlerp(sim.quat, uprightQ, Math.min(1, dt * 16));
      }
    } else if (Math.abs(sim.rollDeg) > 68) {
      sim.rollover = true;
    }

    // Building, toll booths, barriers, rest area & world perimeter collisions
    resolveBuildingCollisions(sim);
    if (ApexSim.Track.resolveHighwayFacilityCollisions) {
      ApexSim.Track.resolveHighwayFacilityCollisions(sim);
    }

    // World perimeter barriers
    const B = ApexSim.Track.WORLD_BOUNDS;
    const wallPad = 2.6;
    if (sim.pos.x < B.minX + wallPad) {
      sim.pos.x = B.minX + wallPad;
      if (sim.vel.x < 0) sim.vel.x *= -0.35;
    } else if (sim.pos.x > B.maxX - wallPad) {
      sim.pos.x = B.maxX - wallPad;
      if (sim.vel.x > 0) sim.vel.x *= -0.35;
    }
    if (sim.pos.y < B.minY + wallPad) {
      sim.pos.y = B.minY + wallPad;
      if (sim.vel.y < 0) sim.vel.y *= -0.35;
    } else if (sim.pos.y > B.maxY - wallPad) {
      sim.pos.y = B.maxY - wallPad;
      if (sim.vel.y > 0) sim.vel.y *= -0.35;
    }

    sim.timeSec += dt;
    sim.speedMps = M.vec3Len(sim.vel);
    sim.speedKmh = sim.speedMps * 3.6;
    sim.speedMph = sim.speedMps * 2.236936;
  }

  function updateTimingAndMetrics(sim, dt) {
    const t = sim.timing;
    t.peakLatG = Math.max(t.peakLatG, Math.abs(sim.gForceLat));
    t.peakSpeedKmh = Math.max(t.peakSpeedKmh, sim.speedKmh);
    if (sim.gForceLong < 0) t.peakDecelG = Math.max(t.peakDecelG, -sim.gForceLong);

    // Drag Strip / General Acceleration Timing (0-60 km/h, 0-100 km/h, 100m, 200m, 400m, trap speed)
    if (sim.speedKmh < 0.8 && sim.controls.brake > 0.15) {
      t.accelState = "idle";
    } else if (t.accelState === "idle" && sim.speedKmh >= 0.6 && sim.speedKmh < 6.0 && sim.controls.throttle > 0.25 && sim.controls.brake < 0.1) {
      t.accelState = "running";
      t.accelStartSec = sim.timeSec;
      t.accelStartPos = { x: sim.pos.x, y: sim.pos.y };
      t.time0to60Kmh = null;
      t.time0to100Kmh = null;
      t.time100m = null;
      t.time200m = null;
      t.time400m = null;
      t.trapSpeedKmh = null;
    } else if (t.accelState === "running") {
      const elapsed = sim.timeSec - t.accelStartSec;
      if (t.time0to60Kmh === null && sim.speedKmh >= 60) t.time0to60Kmh = elapsed;
      if (t.time0to100Kmh === null && sim.speedKmh >= 100) t.time0to100Kmh = elapsed;

      const distM = Math.hypot(sim.pos.x - t.accelStartPos.x, sim.pos.y - t.accelStartPos.y);
      if (t.time100m === null && distM >= 100) t.time100m = elapsed;
      if (t.time200m === null && distM >= 200) t.time200m = elapsed;
      if (t.time400m === null && distM >= 400) {
        t.time400m = elapsed;
        t.trapSpeedKmh = sim.speedKmh;
      }
      if (sim.controls.brake > 0.35 && elapsed > 1.0) {
        t.accelState = "done";
      }
    } else if (sim.speedKmh < 0.8 && sim.controls.throttle < 0.05) {
      t.accelState = "idle";
    }

    // 100 -> 0 Braking distance
    if (!t.brakeTestActive && sim.speedKmh >= 98 && sim.speedKmh <= 108 && sim.controls.brake > 0.5) {
      t.brakeTestActive = true;
      t.brakeStartPos = { x: sim.pos.x, y: sim.pos.y };
    } else if (t.brakeTestActive) {
      if (sim.controls.brake < 0.25 && sim.speedKmh > 5) {
        t.brakeTestActive = false;
      } else if (sim.speedKmh < 1.0) {
        t.brakeDist100to0M = Math.hypot(sim.pos.x - t.brakeStartPos.x, sim.pos.y - t.brakeStartPos.y);
        t.brakeTestActive = false;
      }
    }

    // Indicator & Hazard blink timer
    if (sim.lighting.leftIndicator || sim.lighting.rightIndicator || sim.lighting.hazards) {
      sim.lighting.indicatorPhase = (sim.lighting.indicatorPhase + dt * 2.2) % 1.0;
    } else {
      sim.lighting.indicatorPhase = 0;
    }

    // Telemetry oscilloscope ring buffer (~30 Hz)
    sim.traceSampleAccum += dt;
    if (sim.traceSampleAccum >= 1 / 30) {
      sim.traceSampleAccum = 0;
      sim.traceBuffer.push({
        t: sim.timeSec,
        speedKmh: sim.speedKmh,
        rpmNorm: sim.drivetrain.rpm / sim.spec.engine.redlineRpm,
        throttle: sim.controls.throttle,
        brake: sim.controls.brake,
        latG: sim.gForceLat,
        longG: sim.gForceLong,
        suspFL: (sim.wheels[0].u - sim.wheels[0].staticSpringDefl) * 1000,
        suspFR: (sim.wheels[1].u - sim.wheels[1].staticSpringDefl) * 1000,
        suspRL: (sim.wheels[2].u - sim.wheels[2].staticSpringDefl) * 1000,
        suspRR: (sim.wheels[3].u - sim.wheels[3].staticSpringDefl) * 1000,
      });
      if (sim.traceBuffer.length > 180) sim.traceBuffer.shift();
    }
  }

  function conditionInputs(sim, dt) {
    const raw = sim.rawControls;
    const flt = sim.inputFilter;
    if (!raw || !raw.active) return;

    // Preserve external programmatic overrides (e.g. automated tests writing sim.controls directly)
    if (
      Math.abs(sim.controls.throttle - (flt.prevOutThrottle || 0)) > 1e-6 ||
      Math.abs(sim.controls.brake - (flt.prevOutBrake || 0)) > 1e-6 ||
      Math.abs(sim.controls.steer - (flt.prevOutSteer || 0)) > 1e-6
    ) {
      raw.active = false;
      return;
    }

    const thrSlew = 5.2 * (sim.spec.engine.throttleResponse || 1.0);
    if (raw.usingGamepad) {
      flt.steer = raw.steer;
      flt.throttle = raw.throttle;
      flt.brake = raw.brake;
    } else {
      flt.throttle = M.moveTowards(flt.throttle, raw.throttle, thrSlew * dt);
      flt.brake = M.moveTowards(flt.brake, raw.brake, 6.2 * dt);

      let targetSteer = raw.steer;
      const speedKmh = sim.speedKmh;
      if (sim.controls.steerAssist && raw.kbFilterEnabled) {
        if (raw.steer !== 0) {
          const velB = M.quatUnrotateVec(sim.quat, sim.vel);
          const slipRad = Math.atan2(velB.y, Math.max(4, Math.abs(velB.x)));
          const countersteering = raw.steer * slipRad > 0.04;
          if (!countersteering) {
            const tSpd = Math.pow(M.smoothstep(16, 165, speedKmh), 0.72);
            const speedLimit = M.lerp(1.0, 0.13, tSpd);
            targetSteer = raw.steer * speedLimit;
          }
        } else if (sim.speedMps > 6) {
          const velB = M.quatUnrotateVec(sim.quat, sim.vel);
          const slipRad = Math.atan2(velB.y, Math.max(4, Math.abs(velB.x)));
          targetSteer = M.clamp(slipRad * 0.14, -0.14, 0.14);
        }
      } else if (raw.steer !== 0) {
        targetSteer = raw.steer * M.lerp(1.0, 0.28, M.smoothstep(45, 185, speedKmh));
      }

      const returnRate = 4.6 + Math.min(3.4, sim.speedMps * 0.12) + Math.abs(sim.ffbNorm || 0) * 1.6;
      const turnRate = sim.controls.steerAssist
        ? M.lerp(3.8, 1.85, M.smoothstep(25, 140, speedKmh))
        : M.lerp(5.2, 2.4, M.smoothstep(35, 150, speedKmh));
      const steerRate = raw.steer === 0 ? returnRate : turnRate;
      flt.steer = M.moveTowards(flt.steer, targetSteer, steerRate * dt);
    }

    if (sim.controls.gearboxMode === "auto" && sim.drivetrain.gear !== 0) {
      const velB = M.quatUnrotateVec(sim.quat, sim.vel);
      if (sim.drivetrain.gear !== -1) {
        if (flt.brake > 0.45 && velB.x < 0.8 && sim.speedMps < 1.2) {
          flt.autoReverseHoldTimer += dt;
          if (flt.autoReverseHoldTimer > 0.35) {
            sim.drivetrain.gear = -1;
            sim.drivetrain.targetGear = -1;
            flt.autoReverseHoldTimer = 0;
          }
        } else {
          flt.autoReverseHoldTimer = 0;
        }
        sim.controls.throttle = flt.throttle;
        sim.controls.brake = flt.brake;
      } else {
        if (flt.throttle > 0.25 && velB.x > -1.0) {
          sim.drivetrain.gear = 1;
          sim.drivetrain.targetGear = 1;
          sim.controls.throttle = flt.throttle;
          sim.controls.brake = 0;
        } else {
          sim.controls.throttle = flt.brake;
          sim.controls.brake = flt.throttle;
        }
      }
    } else {
      sim.controls.throttle = flt.throttle;
      sim.controls.brake = flt.brake;
    }

    sim.controls.steer = flt.steer;
    sim.controls.handbrake = raw.handbrake;
    sim.controls.horn = raw.horn;
    flt.prevOutThrottle = sim.controls.throttle;
    flt.prevOutBrake = sim.controls.brake;
    flt.prevOutSteer = sim.controls.steer;
  }

  function stepFixed(sim, fixedDt = FIXED_DT) {
    conditionInputs(sim, fixedDt);
    sim.prevPos.x = sim.pos.x; sim.prevPos.y = sim.pos.y; sim.prevPos.z = sim.pos.z;
    sim.prevQuat.x = sim.quat.x; sim.prevQuat.y = sim.quat.y; sim.prevQuat.z = sim.quat.z; sim.prevQuat.w = sim.quat.w;
    for (let i = 0; i < 4; i++) {
      const w = sim.wheels[i];
      if (Math.abs(w.spinAngle) > 628.3185307179586) {
        w.spinAngle -= Math.trunc(w.spinAngle / (Math.PI * 2)) * (Math.PI * 2);
      }
      w.prevU = w.u;
      w.prevSpinAngle = w.spinAngle;
      w.prevSteerAngle = w.steerAngle;
    }

    const subDt = fixedDt / INTERNAL_SUBSTEPS;
    for (let s = 0; s < INTERNAL_SUBSTEPS; s++) {
      stepSubstep(sim, subDt);
    }
    updateTimingAndMetrics(sim, fixedDt);
    if (ApexSim.Toll) {
      ApexSim.Toll.updateTollAndFacilities(sim, fixedDt);
    }
  }

  function stepFrame(sim, frameDtSec) {
    if (sim.paused) return;
    const dtClamped = M.clamp(frameDtSec, 0, 0.05);
    sim.accumulator += dtClamped;
    while (sim.accumulator >= FIXED_DT) {
      stepFixed(sim, FIXED_DT);
      sim.accumulator -= FIXED_DT;
    }
    if (sim.spec && sim.spec.isMotorcycle) {
      const spdFactor = M.smoothstep(1.5, 8.5, Math.abs(sim.speedMps || 0));
      const tgtLean = M.clamp(-(sim.gForceLat || 0) * 0.24 * spdFactor, -0.24, 0.24);
      sim.motoLeanRad = M.lerp(sim.motoLeanRad || 0, tgtLean, Math.min(1, frameDtSec * 5.0));
    } else {
      sim.motoLeanRad = 0;
    }
    const alpha = sim.accumulator / FIXED_DT;
    const rp = sim.renderPos || (sim.renderPos = { x: 0, y: 0, z: 0 });
    rp.x = sim.prevPos.x + (sim.pos.x - sim.prevPos.x) * alpha;
    rp.y = sim.prevPos.y + (sim.pos.y - sim.prevPos.y) * alpha;
    rp.z = sim.prevPos.z + (sim.pos.z - sim.prevPos.z) * alpha;
    sim.renderQuat = M.quatSlerp(sim.prevQuat, sim.quat, alpha);
    for (let i = 0; i < 4; i++) {
      const w = sim.wheels[i];
      w.renderU = M.lerp(w.prevU, w.u, alpha);
      w.renderSpinAngle = M.lerp(w.prevSpinAngle, w.spinAngle, alpha);
      w.renderSteerAngle = M.lerp(w.prevSteerAngle, w.steerAngle, alpha);
    }
  }

  ApexSim.Physics = {
    FIXED_DT,
    PHYSICS_HZ: 120,
    WHEEL_NAMES,
    createSimState,
    extractSetupFromSpec,
    applySetupToSpec,
    getElectronicsCapabilities,
    setAbsEnabled,
    setTcsEnabled,
    setEscEnabled,
    setSteerAssist,
    setDiffLock,
    setCornerPsi,
    setGearboxMode,
    resetToZone,
    setTransferMode,
    setTerrainMode,
    setDriveMode,
    cycleDriveMode,
    toggleEngine,
    shiftUp,
    shiftDown,
    shiftNeutral,
    selectGear,
    toggleWinch,
    setWinchReel,
    recoverVehicle,
    deployTractionBoards,
    toggleCruiseControl,
    adjustCruiseSpeed,
    stepSubstep,
    stepFixed,
    stepFrame,
  };
})(window);
