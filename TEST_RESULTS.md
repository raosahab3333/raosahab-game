# Automated Browser Verification & Performance Results

All automated checks were executed directly in headless Chromium (Playwright) against the live simulation modules (`tests/verify_sim.py` and an interactive UI check against `http://127.0.0.1:8088/`).

**Latest Suite Result (`tests/verify_sim.py`)**: **`ALL_26_TESTS_PASSED`** (`exit code 0`, `0` console/page errors).

---

## 20-Case Physics, Map & Recovery Matrix (`verify_sim.py`)

| Test ID | Scenario | Measured Output | Status |
| --- | --- | --- | --- |
| `t01_startup` | Ignition off → cranking → running | `0 RPM` → `717.98 RPM` (`engineRunning = true`) | PASS |
| `t02_idle` | 5 s stationary idle in gear (`D1`) | `701.97 RPM`, creep speed `1.83e-6 m/s` | PASS |
| `t03_05_accel` | Drag Strip full-throttle launch (`4H`) | `0–60: 4.86 s`, `0–100: 11.05 s`, `100m: 7.59 s`, `200m: 11.47 s`, `400m: 17.70 s @ 127.60 km/h`, `boost: 1.45 bar` | PASS |
| `t06_vmax` | Smooth lane merge into Expressway (`2H`) | `maxSpeed: 158.81 km/h`, `gear: 5`, `3,705 RPM`, reached `x = 855.20 m` cleanly | PASS |
| `t07_braking` | Emergency braking `103.05 → 0.76 km/h` | Stopping distance `45.29 m`, peak `1.00 G`, `ABS = true`, rotor `88.9 °C` | PASS |
| `t08_cornering` | Steady circle steer `0.34` on Drag Strip | `75.35 km/h`, `0.72 G` (`peak 0.73 G`), `3.55°` roll, load transfer `FL 1,717 N / FR 8,780 N` | PASS |
| `t09_lane_change` | Rapid avoidance swerve (~58 km/h) | `ΔY = +5.25 m`, `rollover = false` | PASS |
| `t10_breakers` | Drive across Suspension Speed Breakers | `maxBump = +62.93 mm`, `minDroop = -43.48 mm` (`valid: true`) | PASS |
| `t11_potholes` | Drive across Pothole Road (`broken_asphalt`) | `sawBroken = true`, `maxTravelDelta = 14.99 mm` | PASS |
| `t12_dirt` | Corrugated dirt → gravel → rutted mud lane | `sawDirt = true`, `sawMud = true`, `85.34 km/h` entry | PASS |
| `t13_articulation` | Alternating moguls & wheel-drop track | Max L/R wheel travel delta `215.60 mm`, pitch/roll response | PASS |
| `t14_15_hill_2H_4H_4L` | Steep ~35% gravel hill climb comparison | `2H: x = 340.4 m (gear 2)`, `4H: x = 359.6 m (gear 3)`, `4L: x = 364.2 m (gear 6)` (`maxZ: 14.79 m`) | PASS |
| `t16_gravel_vs_asphalt` | Equal-throttle acceleration comparison (4 s) | Asphalt: `40.32 km/h (mu 1.02)` vs Gravel: `29.44 km/h (mu 0.65)` | PASS |
| `t17_sideslope` | Traverse Suspension Facility ~20° side-slope | Peak body roll `34.16°` at `x = 328.55 m` | PASS |
| `t18_rollover` | High-speed fishhook on side-slope berm (ESC OFF) | Entry `79.47 km/h`, `maxRollDeg = 22.76°`, `rolloverDetected = false` | PASS |
| `t19_reset` | Reset `[R]` in Indian Village | Restored `x = -225.0 m`, `0 m/s`, `damage = 0%`, `rollover = false` | PASS |
| `t_collision` | Direct drive toward Kirana Shop front wall | Blocked at `y = 7.93 m` (`< 10.5 m` wall face), `damage = 4.46%` | PASS |
| `t20_reload` | `localStorage` persistence across browser reload | Restored zone `expressway` automatically | PASS |
| `t21_exp_10x` | Old vs. new Expressway arc length check | `680.7 m → 6,882.2 m` (`10.11×`) | PASS |
| `t22_exp_full_drive` | Continuous end-to-end Expressway drive | Completed all `32` waypoints (`offExpCount = 0`, `maxX = 3,414 m`, `maxZ = 8.22 m` over flyover) | PASS |
| `t23_flyover_underpass` | Drive Northbound beneath Km 2 Flyover | Crossed `y = -75 → +139.6 m` (`maxZ = 0.75 m` under `7.4 m` deck) | PASS |
| `t24_abs_on_off` | Hard braking with ABS ON vs. ABS OFF | `ABS ON`: modulated (`minWhl 30.84 km/h`, `minKappa -0.13`); `ABS OFF`: full lockup (`minWhl 0.0 km/h`, `minKappa -1.00`) | PASS |
| `t25_tcs_surfaces` | TCS ON vs. OFF on asphalt/gravel/mud/sand + `4L` | Peak wheel overspeed OFF vs. ON — Asphalt `26.4 vs 19.4 km/h`, Gravel `39.0 vs 22.8 km/h`, Mud `70.8 vs 8.1 km/h`; Sand & `4L` cleanly report `tcsSupported = false` | PASS |
| `t26_dash_controls` | Dashboard UI `[U]` + `[J]/[K]` + `4L` lockouts | Instantaneous state, telltale & HUD updates; `4L` disables TCS buttons (`tcs_4l_disabled = true`) | PASS |

---

## Interactive UI & Graphics Preset Verification (`http://127.0.0.1:8088/`)

Verified via Playwright against the running server (`task-393`):
- Main Menu (`#main-menu`) opens at launch with all 4 tabs (`Drive`, `Vehicle`, `Settings`, `Controls`) accessible (`errs: []`).
- Switched all 4 Graphics Quality Presets (`ultra`, `low`, `medium`, `high`) cleanly with `0` console/page errors.
- Opened Full Navigation Map (`KeyM`), clicked fast-travel zone button (`dragstrip`), verified zone transition (`zone_after = 'dragstrip'`), and switched via `#zone-select` back to `expressway`.
- Visual inspection of screenshots (`shot_village.png`, `shot_cockpit.png`, `shot_expressway.png`, `shot_suspension.png`) confirmed distinct buildings/shops, RHD steering wheel + visible `D1` cluster, smooth divided Expressway curves with crisp dashed lane markings, and physical obstacles.

---

## Actual Observed Browser Performance

- **Headless Chromium (software WebGL / SwiftShader)**: **~20.7 – 27.4 FPS** at `1280×720` (`High` preset, 2048 px shadow map, render scale `1.0`). Real hardware-accelerated GPU desktop browsers render significantly faster; `Low` (`0.75x`, shadows off) and `Medium` (`0.9x`, `1024 px` shadows) presets are provided for integrated/low-power GPUs.
