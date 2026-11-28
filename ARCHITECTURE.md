# System Architecture (`BharatDrive 3D`)

## Overview

BharatDrive 3D uses a zero-bundler browser architecture (`index.html` with classic `<script defer>` modules under the `window.ApexSim` namespace) served via Python (`serve.py`) and rendered in WebGL with vendored Three.js (`vendor/three.min.js`, r147).

```text
index.html
 ├── vendor/three.min.js      # Three.js r147 UMD build
 ├── styles.css                 # HUD, cluster, telemetry, modal menus & map UI
 ├── src/math.js                # Vec3, Quat, Slerp/Lerp, Curve sampling, Euler
 ├── src/vehicles.js            # TIRE_COMPOUNDS + VEHICLES registry + cloneVehicleSpec
 ├── src/track.js               # WORLD_BOUNDS, SURFACES, height/surface sampler, colliders
 ├── src/tire.js                # Relaxation-length Pacejka combined-slip + thermal/wear tire model
 ├── src/drivetrain.js          # Diesel/petrol curves, starter cranking, TC lockup, 2H/4H/4L, diffs
 ├── src/physics.js             # 120 Hz (240 Hz substep) 6-DOF vehicle dynamics, AABB collisions, timing
 ├── src/audio.js               # Procedural Web Audio synthesizer (engine, turbo, gravel/road, impacts, horn)
 ├── src/world_builder.js       # 3D world terrain, village houses/shops, roads, expressway, test pads
 ├── src/vehicle_models.js      # Modular 3D chassis/cabin/wheel builder registry (`scorpio_n`, etc.)
 ├── src/renderer.js            # Three.js WebGLRenderer, presets, cameras, lighting, live canvas textures
 ├── src/ui.js                  # HUD, G-G circle, travel plot, mini-map, full map [M], menus, setup drawer
 └── src/main.js                # Fixed-timestep RAF loop, input/gamepad smoothing, localStorage persistence
```

---

## Core Runtime Flow

1. **Initialization (`src/main.js` — `startApp`)**
   - Creates `Renderer` (`ApexSim.Renderer.createRenderer`), `AudioEngine` (`ApexSim.Audio.createAudioEngine`), and `sim` (`ApexSim.Physics.createSimState("scorpio_n_z8l_4wd", zoneId)`).
   - Restores the last active zone from `localStorage` (`bharatdrive_zone`, validated against `ApexSim.Track.SPAWN_ZONES`).
   - Instantiates the HUD/menu controller (`ApexSim.UI.createUI`).

2. **Fixed-Timestep Simulation & Visual Interpolation**
   - `requestAnimationFrame` accumulates real frame delta (clamped against tab-switch spikes).
   - Each simulation step in `ApexSim.Physics.stepFrame` advances by `FIXED_DT = 1 / 120` s, executing `INTERNAL_SUBSTEPS = 2` (`240 Hz` solver rate) in `stepSubstep`.
   - `prevPos` / `prevQuat` / per-wheel `prevU` are interpolated toward `pos` / `quat` / `u` via `vec3Lerp` and `quatSlerp` into `renderPos`, `renderQuat`, and `renderU` so visual motion remains jitter-free regardless of monitor refresh rate.

3. **Modular Separation**
   - **Physics (`src/physics.js`, `src/tire.js`, `src/drivetrain.js`)** has zero DOM or Three.js dependencies and can run deterministically inside headless Playwright evaluations.
   - **World Data vs. World Geometry**: `src/track.js` defines authoritative mathematical terrain elevation, surface types (`mu`, `rollingMult`, `roughnessAmp`), roads, speed breakers, potholes, and building AABB colliders (`COLLIDERS`), while `src/world_builder.js` builds matching Three.js geometry directly from `ApexSim.Track` definitions.
   - **Vehicle Spec vs. 3D Model**: `src/vehicles.js` stores physical parameters (`VehicleDefinition`) and `modelId`, while `src/vehicle_models.js` resolves `VehicleModels.REGISTRY[spec.modelId]`.

---

## Graphics Scalability (`src/renderer.js`)

`GRAPHICS_PRESETS` exposes four selectable quality tiers persisted in Settings:

| Preset | Pixel Ratio Scale | Shadows | Shadow Map | Draw Distance | Env Reflection | Fog Density |
| --- | --- | --- | --- | --- | --- | --- |
| `low` | `0.75` | Off | `512` | `550 m` | Off | `0.0014` |
| `medium` | `0.90` | On | `1024` | `850 m` | On | `0.00095` |
| `high` (default) | `1.00` | On | `2048` | `1200 m` | On | `0.00068` |
| `ultra` | `1.25` | On | `2048` | `1600 m` | On | `0.00052` |

Additional manual sliders allow overriding Render Scale (`0.50x – 1.25x`) and Draw Distance (`450 – 1600 m`) live at runtime.
