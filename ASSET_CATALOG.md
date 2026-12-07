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
