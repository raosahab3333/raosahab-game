# Physics & Vehicle Dynamics Design

## Solver & Integration (`src/physics.js`)

- **Fixed Timestep**: `FIXED_DT = 1 / 120` s (`120 Hz`), executing `INTERNAL_SUBSTEPS = 2` per step (`240 Hz` tire, suspension, and drivetrain integration).
- **Rigid-Body State**: 3D position (`pos`), 3D linear velocity (`vel`), orientation quaternion (`quat`), body-frame angular velocity (`omegaBody`), plus interpolated `renderPos` / `renderQuat` / wheel displacement `renderU`.
- **Per-Wheel Contact & Suspension**:
  - Spring-damper strut force per corner using motion ratio, static ride height, bilinear bump/rebound knee velocity dampers (`computeDamperForce`), progressive bump stops, anti-roll bars (`arbStiffnessNPerM`), anti-dive/anti-squat geometry, and finite-difference terrain surface normal (`getGroundSample`).
  - Surface micro-roughness harmonic excitation scaled by `roughnessAmp` when wheels roll.
- **Collisions & Rollover Handling**:
  - Multi-point horizontal OBB-vs-AABB resolution (`resolveBuildingCollisions`) against `Track.COLLIDERS` with velocity restitution, wall-scrape friction, and structural `damagePct` accumulation on impacts above impulse `2.5`.
  - Inverted/rolled body floor clamp (`bodyUpW.z < 0.35` or `|rollDeg| > 68°`) sets `sim.rollover = true` and applies roof/side sliding friction.

---

## Tire Model (`src/tire.js`)

Each corner runs an independent transient contact-patch and Pacejka Magic Formula solver (`stepTire`):

- **Transient Relaxation Length**: Longitudinal (`relaxLengthX`) and lateral (`relaxLengthY`) carcass deflection states (`dx`, `dy`) eliminate zero-speed numerical singularities.
- **Combined-Slip Pacejka Forces**: Evaluates longitudinal force (`Fx`), lateral force (`Fy`), and self-aligning torque (`Mz`, including pneumatic trail + camber thrust).
- **Real Surface Coupling**: Effective friction multiplies road `surfaceMu` by load sensitivity, thermal grip multiplier, pressure grip multiplier, wear drop, and compound `offroadGrip[surfaceType]` retention factors (e.g. `all_terrain` preserves higher traction on `dirt`/`gravel`/`mud` compared to `highway_touring`).
- **Thermal, Pressure & Wear State**: Computes 3-zone tread temperatures (Inner/Middle/Outer), carcass core temperature, ideal-gas hot pressure (`hotPsi`), and cumulative wear.

---

## Powertrain, 6AT & 4WD System (`src/drivetrain.js`)

- **Engine Startup & Idle**:
  - Ignition button `[I]` toggles `engineRunning`. Electric starter motor applies `+36 Nm` cranking torque until `omegaE` reaches `0.72 × idleRad`, while closed throttle applies idle-air-control (`iacThrottle`) stabilization around `~720–750 RPM`.
  - When shut off, internal friction spins down to `0 RPM`.
- **Diesel Turbocharger & Torque Calibration**:
  - `torqueCurve` gives atmospheric baseline torque modulated by transient boost pressure (`boostBar`, `-0.35` vacuum to `+1.45 bar` max) and `turboMult = 1 + max(0, boostBar) * torqueGainPerBar`.
  - Engine drag/overrun friction increases cleanly on throttle lift.
- **6-Speed Torque Converter Automatic (`torque_converter_auto`)**:
  - Unlocked fluid coupling provides `1.82:1` stall torque multiplication at launch (`stallSpeedRpm = 2150`), overrun engine braking when turbine overspeeds pump, and reduced brake-creep drag at rest.
  - Above lockup speed in gears `>= 3` (`lockupMinRpm = 1350`, `sr > 0.62`), mechanical lockup eliminates fluid slip losses for crisp highway cruising and top-speed acceleration.
- **Transfer Case (`2H` / `4H` / `4L`) & Differentials**:
  - `2H`: Pure RWD (`0%` front, `100%` rear via mechanical clutch LSD / MLD).
  - `4H`: All-wheel drive (`42%` front / `58%` rear torque split with center viscous coupling + rear MLD + front Brake-Locking Diff assist).
  - `4L`: Low-range 4WD (`2.48:1` transfer reduction, `50/50` locked center bias) for steep loose climbs.
- **4XPLOR Terrain Modes**:
  - `normal`, `snow` (softened throttle exponent `1.45`, earlier upshifts), `mud` (higher hold RPM / aggressive downshifts), `sand` (snappy `0.85` throttle response, highest shift thresholds).

---

## Driver Aids & Timing (`src/physics.js`)

- **ABS**, **TCS**, and **ESC** (selectable via Setup Drawer `[T]` — `escMode: "on" / "sport" / "off"`, `tcsLevel`, `absEnabled`): modulates per-wheel braking (`escWheelBrake`) and throttle cut (`tcsThrottleCut`).
- **Real Simulation Timing (`updateTimingAndMetrics`)**: Measures actual roll-out triggers from vehicle velocity and Euclidean distance (`0–60 km/h`, `0–100 km/h`, `100 m`, `200 m`, `400 m`, `400 m` trap speed, and `100–0 km/h` braking distance). No timing values are pre-computed or faked.
