(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const M = ApexSim.Math;

  function createTireState(compoundSpec, wheelSpec) {
    const ambientC = 24;
    return {
      dx: 0,
      dy: 0,
      kappa: 0,
      alpha: 0,
      fx: 0,
      fy: 0,
      fz: 0,
      mz: 0,
      muEffective: compoundSpec.muYPeak,
      slipPowerW: 0,
      tempI: ambientC + 6,
      tempM: ambientC + 6,
      tempO: ambientC + 6,
      tempCore: ambientC + 5,
      hotPsi: wheelSpec.coldPsi,
      wear: 0, // 0..1 (1 = completely worn)
      flatSpot: 0,
      tempGripMult: 1,
      pressGripMult: 1,
      rollingPsiMult: 1,
    };
  }

  /**
   * Step a single tire's contact patch, Pacejka combined-slip forces,
   * self-aligning torque, thermal state, pressure, and wear.
   */
  function stepTire(tire, params) {
    const {
      dt,
      fz,
      vx,
      vy,
      omega,
      loadedRadius,
      camberRoadRad, // + = wheel top leans LEFT relative to road normal
      side,          // +1 = Left wheel, -1 = Right wheel
      surfaceMu,
      surfaceType = "asphalt",
      compound,
      wheelSpec,
      casterTrailM,
      coldPsi: coldPsiOverride,
      gripMult = 1.0,
      tractionBoardBoost = 0,
      ambientC = 24,
    } = params;
    const coldPsi = coldPsiOverride !== undefined ? coldPsiOverride : wheelSpec.coldPsi;

    tire.fz = Math.max(0, fz);

    const airSpeed = Math.abs(vx);
    const coolRateSurf = (0.022 + 0.0018 * Math.pow(airSpeed, 0.85));
    const coolRateCore = (0.006 + 0.0009 * Math.pow(airSpeed, 0.8));

    // Airborne wheel: decay contact patch deflection and cool tires
    if (tire.fz < 5) {
      const decay = Math.exp(-18 * dt);
      tire.dx *= decay;
      tire.dy *= decay;
      tire.kappa *= decay;
      tire.alpha *= decay;
      tire.fx = 0;
      tire.fy = 0;
      tire.mz = 0;
      tire.slipPowerW = 0;
      tire.tempI += (ambientC - tire.tempI) * coolRateSurf * dt;
      tire.tempM += (ambientC - tire.tempM) * coolRateSurf * dt;
      tire.tempO += (ambientC - tire.tempO) * coolRateSurf * dt;
      tire.tempCore += (tire.tempM - tire.tempCore) * 0.04 * dt + (ambientC - tire.tempCore) * coolRateCore * dt;
      tire.hotPsi = coldPsi * ((tire.tempCore + 273.15) / (ambientC + 273.15));
      tire.rollingPsiMult = M.clamp(1 + 0.34 * ((33 - tire.hotPsi) / 16), 0.90, 1.55);
      return tire;
    }

    const wheelLinearSpeed = omega * loadedRadius;
    const vsx = vx - wheelLinearSpeed; // >0 if road moves forward faster than wheel (braking slip)
    const vsy = vy;                    // >0 if hub moves LEFT relative to wheel heading

    const relX = compound.relaxLengthX;
    const relY = compound.relaxLengthY;
    const groundSpeedTotal = Math.hypot(vx, vy);
    const maxContactSpeed = Math.max(groundSpeedTotal, Math.abs(wheelLinearSpeed));

    // Smooth stick-slip relaxation bleed near zero speed (avoids abrupt 0.18 m/s launch discontinuity)
    const staticHoldBlend = 1 - M.smoothstep(0.06, 0.85, maxContactSpeed);
    const vEff = Math.max(maxContactSpeed, 0.55);
    const relaxBleed = 1 - 0.90 * staticHoldBlend;

    const lamX = (vEff / relX) * relaxBleed;
    const lamY = (vEff / relY) * relaxBleed;
    const exX = Math.exp(-lamX * dt);
    const exY = Math.exp(-lamY * dt);
    tire.dx = tire.dx * exX + (-vsx / lamX) * (1 - exX);
    tire.dy = tire.dy * exY + (-vsy / lamY) * (1 - exY);

    // Clamp contact patch deflection to physical slip bounds
    tire.dx = M.clamp(tire.dx, -relX * 1.35, relX * 1.35);
    tire.dy = M.clamp(tire.dy, -relY * 1.35, relY * 1.35);

    const kappa = M.clamp(tire.dx / relX, -1.35, 1.35);
    const tanAlpha = M.clamp(tire.dy / relY, -2.5, 2.5);
    const alpha = Math.atan(tanAlpha);
    tire.kappa = kappa;
    tire.alpha = alpha;

    // Temperature, pressure, and wear multipliers
    const avgSurfTemp = (tire.tempI + tire.tempM + tire.tempO) / 3;
    const tDiff = avgSurfTemp - compound.optTempC;
    let tempGripMult = 1.0;
    if (tDiff < 0) {
      const coldFrac = M.clamp(-tDiff / (compound.tempWidthC * 1.6), 0, 1);
      tempGripMult = M.lerp(1.0, compound.coldGripMult, coldFrac * coldFrac);
    } else {
      const hotFrac = M.clamp(tDiff / (compound.tempWidthC * 1.25), 0, 1);
      tempGripMult = 1.0 - compound.overheatDrop * hotFrac * hotFrac;
    }
    tire.tempGripMult = tempGripMult;

    // Ideal gas hot tire pressure vs surface-adaptive optimal PSI
    tire.hotPsi = coldPsi * ((tire.tempCore + 273.15) / (ambientC + 273.15));
    const isSoftOffroad = surfaceType === "mud" || surfaceType === "dirt" || surfaceType === "gravel" || surfaceType === "grass";
    const targetPsi = isSoftOffroad ? Math.min(compound.optPsi, 23) : compound.optPsi;
    const psiErr = (tire.hotPsi - targetPsi) / 10;
    let pressGripMult = 1.0 - 0.075 * M.clamp(psiErr * psiErr, 0, 1.8);
    if (coldPsi < 14) pressGripMult *= 0.84; // extreme bead unseating penalty
    tire.pressGripMult = pressGripMult;
    tire.rollingPsiMult = M.clamp(1 + 0.34 * ((33 - tire.hotPsi) / 16), 0.90, 1.55);

    // Wear curve: slight peak until 15% scrub-in, then gradual drop off
    const wearMult = tire.wear < 0.75
      ? 1.0 - 0.08 * tire.wear
      : 0.94 - 0.35 * ((tire.wear - 0.75) / 0.25);

    // Load sensitivity (normalized around heavy SUV corner load Fz0 = 4200 N)
    const fz0 = 4200;
    const dfz = M.clamp((tire.fz - fz0) / fz0, -0.75, 1.85);
    const surfCompoundMult = (compound.offroadGrip && compound.offroadGrip[surfaceType]) || 1.0;

    // Speed-dependent tire grip variation: gentle carcass speed roll-off + progressive wet-film aquaplaning
    const drySpeedDrop = 0.04 * M.smoothstep(28, 65, groundSpeedTotal);
    const wetHydroDrop = surfaceType === "wet_asphalt" ? 0.22 * M.smoothstep(19, 44, groundSpeedTotal) : 0;
    const speedGripMult = Math.max(0.55, 1.0 - drySpeedDrop - wetHydroDrop);

    const commonMult = (surfaceMu + tractionBoardBoost) * surfCompoundMult * tempGripMult * pressGripMult * wearMult * gripMult * speedGripMult;

    const muX = Math.max(0.15, compound.muXPeak * (1 - compound.loadSensX * dfz) * commonMult);
    const muY = Math.max(0.15, compound.muYPeak * (1 - compound.loadSensY * dfz) * commonMult);
    tire.muEffective = muY;

    // Pure longitudinal Pacejka MF
    const Dx = muX * tire.fz;
    const phix = compound.Bx * kappa;
    const Fx0 = Dx * Math.sin(compound.Cx * Math.atan(phix - compound.Ex * (phix - Math.atan(phix))));

    // Pure lateral Pacejka MF + camber thrust
    // Note: camberRoadRad > 0 means wheel top leans LEFT -> pushes LEFT (+Fy)
    const Dy = muY * tire.fz;
    const phiy = compound.By * tanAlpha;
    const camberSin = Math.sin(M.clamp(camberRoadRad, -0.35, 0.35));
    const Fcamber = compound.camberThrust * Dy * camberSin;
    const Fy0 = Dy * Math.sin(compound.Cy * Math.atan(phiy - compound.Ey * (phiy - Math.atan(phiy)))) + Fcamber;

    // Combined-slip friction ellipse coupling: preserves lateral directional stability under modest launch spin
    const Gxa = Math.max(0.28, Math.cos(0.88 * Math.atan(6.5 * Math.abs(alpha))));
    const Gyk = Math.max(0.32, Math.cos(0.88 * Math.atan(5.2 * Math.abs(kappa))));
    const combinedSlipMag = Math.hypot(kappa / 0.16, alpha / 0.14);
    const slideLossMult = combinedSlipMag > 1.35
      ? 1.0 - 0.10 * M.smoothstep(1.35, 3.5, combinedSlipMag)
      : 1.0;

    let Fx = Fx0 * Gxa * slideLossMult;
    let Fy = Fy0 * Gyk * slideLossMult;

    // Smooth low-speed viscous contact-patch damping (ramps out cleanly instead of snapping off at 1.2 m/s)
    if (maxContactSpeed < 1.5) {
      const blend = 1 - M.smoothstep(0.05, 1.5, maxContactSpeed);
      const staticDamp = 900 * blend * M.clamp(tire.fz / 3200, 0.2, 1.5);
      Fx -= staticDamp * vsx;
      Fy -= staticDamp * vsy;
    }

    // Strict friction-ellipse ceiling so combined force never exceeds physical peak
    const maxEllipse = Math.hypot(Fx / (muX * tire.fz + 1e-6), Fy / (muY * tire.fz + 1e-6));
    if (maxEllipse > 1.00) {
      const scale = 1.00 / maxEllipse;
      Fx *= scale;
      Fy *= scale;
    }

    tire.fx = Fx;
    tire.fy = Fy;

    // Self-Aligning Torque (SAT): pneumatic trail collapses past peak slip angle
    const alphaPeak = 0.16; // ~9 deg
    const trailScale = Math.max(-0.22, 1 - Math.abs(alpha) / (alphaPeak * 1.45));
    const pneumaticTrail = compound.pneumaticTrailM * trailScale;
    tire.mz = -(pneumaticTrail + casterTrailM) * Fy;

    // Thermodynamics: frictional heating + carcass hysteresis
    const slipPowerW = Math.abs(Fx * vsx) + Math.abs(Fy * vsy);
    tire.slipPowerW = slipPowerW;

    // Distribute surface friction power across Inner / Middle / Outer tread zones
    // side = +1 (Left): negative camberRoadRad => top leans RIGHT (inner) -> loads Inner zone
    // side = -1 (Right): positive camberRoadRad => top leans LEFT (inner) -> loads Inner zone
    const inwardTilt = -side * camberRoadRad; // >0 means negative camber (top leaned toward centerline)
    const camberWeight = M.clamp(inwardTilt * 2.8, -0.32, 0.32);
    // Lateral cornering force shifts contact patch load toward outer/inner shoulder
    const latLoadShift = M.clamp((-side * Fy) / (tire.fz + 400) * 0.25, -0.25, 0.25);
    const shoulderBias = M.clamp(camberWeight - latLoadShift, -0.40, 0.40);

    const wM = 0.36;
    const wI = 0.32 + shoulderBias * 0.5;
    const wO = 0.32 - shoulderBias * 0.5;

    // Heat capacity of tread rubber skin per zone (~620 J/K) & carcass core (~5500 J/K)
    const surfHeatScale = 1 / 620;
    const hystPowerW = 0.016 * tire.fz * Math.abs(wheelLinearSpeed);
    const heatIn = slipPowerW * 0.65;

    const kCoreCond = 0.095;
    tire.tempI += (heatIn * wI * surfHeatScale - coolRateSurf * (tire.tempI - ambientC) - kCoreCond * (tire.tempI - tire.tempCore)) * dt;
    tire.tempM += (heatIn * wM * surfHeatScale - coolRateSurf * (tire.tempM - ambientC) - kCoreCond * (tire.tempM - tire.tempCore)) * dt;
    tire.tempO += (heatIn * wO * surfHeatScale - coolRateSurf * (tire.tempO - ambientC) - kCoreCond * (tire.tempO - tire.tempCore)) * dt;

    const avgSurfNew = (tire.tempI + tire.tempM + tire.tempO) / 3;
    tire.tempCore += (
      hystPowerW / 5500 +
      0.075 * (avgSurfNew - tire.tempCore) -
      coolRateCore * (tire.tempCore - ambientC)
    ) * dt;

    tire.tempI = M.clamp(tire.tempI, -10, 210);
    tire.tempM = M.clamp(tire.tempM, -10, 210);
    tire.tempO = M.clamp(tire.tempO, -10, 210);
    tire.tempCore = M.clamp(tire.tempCore, -10, 180);

    // Wear accumulation (accelerated when overheating or sliding heavily)
    const overheatWear = avgSurfTemp > compound.optTempC + compound.tempWidthC ? 2.4 : 1.0;
    tire.wear = M.clamp(tire.wear + (slipPowerW * 1.4e-9 * compound.wearRate * overheatWear) * dt, 0, 1);

    return tire;
  }

  ApexSim.Tire = {
    createTireState,
    stepTire,
  };
})(window);
