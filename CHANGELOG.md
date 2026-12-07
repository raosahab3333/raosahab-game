# CHANGELOG.md

## v165 — Performance & Smoothness Optimisation
- Added `disposeCarNode()` in `src/renderer.js` `rebuildCar()` to dispose previous vehicle geometries, materials, and non-shared textures on vehicle switches (eliminating VRAM leaks).
- Fixed `applyGraphicsSettings()` preset propagation, disabled `shadowMap.autoUpdate` / `sun.shadow.autoUpdate` when shadows are off, and capped low-preset DPR at `1.15` (`1.35` mobile medium).
- Fixed mobile auto-preset in `src/main.js` (`renderScale: 0.75`, `shadowQuality: "off"`, `drawDistance: 850`, `envDetail: "low"`).
- Shared LOD1 `BoxGeometry` and glass material across traffic prototypes and removed per-vehicle, per-frame vector/quaternion allocations in `src/traffic.js`.
- Skipped `drawTachometer` canvas redraws in `src/ui.js` when Swift's physical 3D cluster hides `.cluster-primary`.

## v158 — Add Maruti Suzuki Swift
- Added `assets/vehicles/maruti_swift.glb.gz` from `C:\Users\vy807\OneDrive\Desktop\all cars\SWIFT\swift2021_hi.glb`.
- Added `VEHICLES.maruti_swift` in `src/vehicles.js` (`1.2L K12N` petrol, 5-Spd AMT `AUTO` default, FWD, `0.352 m` tyres, `2.642 m` wheelbase).
- Added `buildSwiftModel` in `src/vehicle_models.js` with full exterior/interior materials, 4 mounted wheels, steering wheel pivot, live telemetry cluster, working DRL/head/tail/brake/reverse/indicator lights, and `RAO 0001` front/rear plates.
- Registered Swift in `src/ui.js` quick-select pills and Garage catalog.
