# ASSET_CATALOG.md — Maruti Suzuki Swift Addition

- `assets/vehicles/maruti_swift.glb.gz` (`14,019,137` bytes compressed from `swift2021_hi.glb`, `29,272,028` bytes): Complete exterior, RHD/LHD cabin, dashboard, steering wheel, seats, glass, lights, diamond-cut alloys & tyres.
- `src/vehicles.js`: `VEHICLES.maruti_swift` (1.2L K12N DualJet Petrol, 90 PS / 113 Nm, 5-Spd AMT `AUTO` default, FWD, 920 kg).
- `src/vehicle_models.js`: `buildSwiftModel` (mounted wheels, steering pivot, live telemetry cluster canvas, DRL/head/tail/brake/reverse/indicator lights, IND `RAO 0001` plates).
- `src/ui.js`: Quick-select pill (`SWIFT`) and Garage catalog card.

## Maruti Suzuki Baleno Addition
- `assets/vehicles/maruti_baleno.glb.gz` (`13,847,287` bytes compressed from `C:\Users\vy807\OneDrive\Desktop\all cars\baleno\balenoda_hi.glb`, `29,196,284` bytes): Complete exterior, RHD cabin, dashboard, steering wheel, seats, glass, headlights/DRLs/taillights/brake/reverse/indicators, alloys & tyres. No audio files supplied (uses existing procedural 4-cyl petrol synth).
- `src/vehicles.js`: `VEHICLES.maruti_baleno` (1.2L K12N DualJet Petrol, 90 PS / 113 Nm, 5-Spd AMT `AUTO` default, FWD, 955 kg, 2515 mm wheelbase, 327 mm tyre radius).
- `src/vehicle_models.js`: `buildBalenoModel` (4 mounted wheels, steering pivot, `blank_normal` purple-tint fix on lights, glossy ruby-red tail lens, `speedometer` cluster illumination, IND `RAO 0001` front/rear plates).
- `src/ui.js`: Quick-select pill (`BALENO`) and Garage catalog card.

## Toyota Innova Addition
- `assets/vehicles/toyota_innova.glb.gz` (`12,585,654` bytes compressed from `C:\Users\vy807\OneDrive\Desktop\all cars\innova\innova22da_hi.glb`, `25,280,568` bytes): Complete exterior (roof carrier, mirrors, doors, license plate), RHD cabin, tan/black interior, woodgrain dash, infotainment, illuminated dials, steering wheel, glass, headlights/taillights/brake/reverse/indicators, and original alloy wheels & tyres.
- `src/vehicles.js`: `VEHICLES.toyota_innova` (2.4L 2GD-FTV Turbo Diesel, 150 PS / 360 Nm, 6-Spd AT, RWD, 1845 kg, 2850 mm wheelbase, 352 mm tyre radius, RHD `cockpitOffset`).
- `src/vehicle_models.js`: `buildInnovaModel` (clean roof with carrier `extra_2`/`extra_3` removed, Scorpio-N rear `IND RAO 0001` plate replacing `extra_1`, Scorpio Classic alternating red/blue grille police flasher `policeStrobe`, 4 mounted original wheels with machined silver alloy spokes, `steerPivot` with polished chrome Toyota emblem, Optitron blue-ring 0–6k tachometer & 0–200 km/h speedometer with calibrated 3D needles, live 4.2" TFT MID, head/tail/brake/reverse/indicator light mats, and 1-draw-call shadow proxy).
- `src/ui.js`: Quick-select pill (`INNOVA`) and Garage catalog card.

## Royal Enfield Bullet 350 Addition (First Motorcycle)
- `assets/vehicles/bullet_350.glb.gz` (`7,666,012` bytes compressed from `C:\Users\vy807\Downloads\b350ptg_hi.glb`, `22,892,540` bytes): Original alloy wheels preserved (`phys_wheel_*` child alloy meshes kept visible), distorted/untextured GLB tyres replaced with symmetrical lathed motorcycle tyres (`106 mm` front / `126 mm` rear, `treadTex`), centerline axles aligned to front forks & rear swingarm, forks + handlebars grouped for 1:1 steering.
- `src/vehicles.js`: `VEHICLES.re_bullet_350` (`isMotorcycle: true`, 349cc Single-Cyl Petrol, `20.2 PS / 27 Nm`, 5-speed manual, RWD, `195 kg`, `1390 mm` wheelbase, `343 mm` / `346 mm` tyre radii, motorcycle follow & rider POV cameras).
- `src/physics.js` & `src/renderer.js`: Added speed-dependent motorcycle cornering lean (`motoLeanRad`), centerline wheel placement, ground-clamped hub height, and 1:1 fork/handlebar steering.
- `src/audio.js`: Added 349cc single-cylinder thump synthesis for `isMotorcycle`.
- `src/ui.js`: Quick-select pill (`BULLET 350`) and Garage catalog card.
