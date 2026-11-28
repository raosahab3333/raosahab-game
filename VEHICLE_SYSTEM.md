# Expandable Multi-Vehicle Architecture

BharatDrive 3D ships initially with **one active playable vehicle** (the Mahindra Scorpio-N Z8L 4WD Automatic), while separating vehicle data, tire compounds, physics initialization, and 3D mesh builders so future cars, hatchbacks, sedans, pickup trucks, and 4x4s can be registered without modifying core solver or UI loops.

---

## 1. Vehicle Registry (`src/vehicles.js`)

All vehicles live in `ApexSim.VEHICLES`, keyed by string ID, and are cloned cleanly via `ApexSim.cloneVehicleSpec(vehicleId)`.

Each `VehicleDefinition` contains:

- **Metadata**: `id`, `modelId`, `name`, `shortName`, `subtitle`, `color`, `paintName`, `category`
- **Exterior Dimensions (`style`, `dimensions`)**: `length`, `width`, `height`, `hoodHeight`, `cabinHeight`, `bodyType` (`"suv"`, etc.)
- **Chassis (`chassis`)**: `massKg`, unsprung front/rear masses, rotational `inertia { x, y, z }`, `wheelbase`, `trackFront`, `trackRear`, `frontWeightBias`, `cgHeight`
- **Aerodynamics (`aero`)**: `cd`, `frontalArea`, front/rear downforce coefficients, pitch sensitivity
- **Engine (`engine`)**: `fuelType`, `idleRpm`, `redlineRpm`, `limiterRpm`, `inertiaKgM2`, `torqueCurve`, friction terms, `turbo` parameters, `fuelTankLiters`, `bsfcGPerKwh`
- **Drivetrain (`drivetrain`)**: `driveType` (`"4WD_SELECTABLE"`, `"RWD"`, `"FWD"`, `"AWD"`), `transmissionType` (`"torque_converter_auto"` or manual/DCT clutch path already present in `src/drivetrain.js`), `gearRatios`, `finalDrive`, `lowRangeRatio`, `torqueConverter`, `rearDiff`, `frontDiff`, `centerDiff`
- **Suspension, Steering, Brakes, Wheels & Cameras**: Per-axle spring rates, damper curves, anti-roll bars, `cockpitOffset` (supports RHD or LHD automatically), brake rotor torque & bias, and tire compound ID referencing `ApexSim.TIRE_COMPOUNDS`.

---

## 2. 3D Vehicle Model Registry (`src/vehicle_models.js`)

`ApexSim.VehicleModels.REGISTRY` decouples mesh construction from `src/renderer.js`:

- `src/renderer.js` invokes `ApexSim.VehicleModels.buildVehicleModel(spec)` and receives a unified contract:
  - `rootGroup`: body mesh container transformed by `sim.renderPos` and `sim.renderQuat`
  - `bodyGroup`: X-Ray fade target (`transparent` / `opacity` adjustment)
  - `steeringWheelMesh`: animated continuously by `sim.rackAngleRad`
  - `shifterPivot`: animated by active transmission gear
  - `speedoCanvas` / `speedoCtx` / `speedoTex`: live instrument cluster display
  - `infoCanvas` / `infoCtx` / `infoTex`: live infotainment map display
  - `headlightMeshes` / `tailMeshes` / `indLeftMesh` / `indRightMesh`
  - `wheelNodes[]`: `[FL, FR, RL, RR]` spindle/wheel/caliper/rotor transforms

---

## 3. Adding a New Vehicle in Future Updates

1. Add a compound entry (if needed) to `TIRE_COMPOUNDS` in `src/vehicles.js`.
2. Add a new `VehicleDefinition` entry to `VEHICLES` in `src/vehicles.js` with its `modelId`.
3. Register a matching builder function under `ApexSim.VehicleModels.REGISTRY[modelId]` in `src/vehicle_models.js` returning the standard node contract.
4. Expose selection in the Main Menu `Vehicle` tab (`src/ui.js`) without changing `physics.js`, `tire.js`, or `drivetrain.js`.
