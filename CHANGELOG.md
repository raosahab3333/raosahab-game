# CHANGELOG.md

## v285 — Realistic Charcoal Asphalt Texture & Roughness
- `src/world_builder.js` (`makeAsphaltTexture`, `expMat`): Upgraded `darkAsphaltTex` (`512×512` mipmapped `CanvasTexture`, zero extra GPU memory or draw calls) to a natural charcoal-black dry asphalt (`#262a30`) with fine mineral aggregate grain, soft tyre-polish bands, and hairline bitumen cracks, and tuned `expMat` to `roughness: 0.72, metalness: 0.08` for subtle dry-asphalt sun specular highlights without FPS loss.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"285"`.

## v284 — Remove Remaining Greenish Skirt Strip Across Temple Road
- `src/world_builder.js` (`computeSkirtZ`): Clamped `zVal <= -1.60` (absolute world Z, well below the `0.00 m` temple road floor) across `s = 1860..2320` (`lat > prof.leftShoulder + 2.0`) so the expressway ground skirt stays cleanly below the entire winding Milak Madhwa Temple Road.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"284"`.

## v283 — Remove Greenish Skirt Strip on Temple Exit Road
- `src/world_builder.js` (`computeSkirtZ`): Applied the `s = 1955..2045` (`lat > prof.leftRoad`) `-0.85 m` elevation cut to the ground skirt mesh so the green countryside skirt never pokes through the Km 2 Milak Madhwa Temple exit road.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"283"`.

## v282 — Clear Temple & Commercial Exit Roads from Roadside Nature
- `src/roadside_nature.js`: Added `isBlocked(s, side, wx, wy)` exclusion check across grass tufts, wildflowers, stone walls, and trees (excluding Km 2 Milak Madhwa Exit & Temple road `s = 1830..2380`, `isLeftCommercialOpen`, and any non-offroad surface returned by `ApexSim.Track.getSurfaceInfo`).
- Bumped asset versions and `sw.js` `APP_VERSION` to `"282"`.

## v281 — Realistic Slow-Roads Roadside Nature Experiment
- Added isolated, toggleable `src/roadside_nature.js` (`ApexSim.ENABLE_ROADSIDE_NATURE = true`) generating instanced branching mature trees with dense alpha-tested leaf-cluster foliage, dense roadside grass tufts, wildflowers, and mossy dry-stone boundary walls alongside both sides of the expressway without modifying any expressway geometry, asphalt, markings, shoulders, barriers, or toll plazas.
- `src/world_builder.js`: Hooked `RoadsideNature.populateChunk()` and lush meadow green skirt-terrain palette when `ApexSim.ENABLE_ROADSIDE_NATURE` is enabled, with zero shadow passes on vegetation and chunked distance/frustum culling.
- Registered `src/roadside_nature.js` in `index.html` and `sw.js`, and bumped `APP_VERSION` to `"281"`.

## v280 — Maruti Baleno Brake Light Fix
- `src/vehicle_models.js` (`buildBalenoModel`), `src/renderer.js`: Added per-vehicle `parts.custom.brakeOffEmissive = 0` for `maruti_baleno` (and darker unlit `0x5c080c` housing base colour) so rear brake lights (`brakelight_l`, `brakelight_r`, `brakelight_m`) remain OFF (`emissiveIntensity = 0`) when the brake is released and illuminate immediately (`3.8`) when braking, leaving tail/reverse/indicator lights and all other vehicles unchanged.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"280"`.

## v279 — Full Game & Thar 2 Door FPS Optimization
- `src/vehicle_models.js`: Added `mergeMeshesByMaterial()` static batching helper and applied it to `buildThar2DoorModel` (exterior shell, interior `int`/`sil_*` moved to `interiorMeshes` for exterior-view culling, and each of the 4 multi-primitive wheels), collapsing Thar 2 Door draw calls dramatically without altering geometry or materials; removed redundant `cabinFillLight` `PointLight` shader pass in favour of existing `hemiLight` cockpit lift + interior material lift.
- `src/renderer.js`: Disabled `policeStrobe.pointLight.visible` when flashers are off so inactive strobe `PointLight`s do not trigger extra shader lighting passes.
- `src/traffic.js`: Hoisted `M.quatRotateVec(sim.quat, { x: 1, y: 0, z: 0 })` out of the per-vehicle traffic loop to eliminate per-frame GC allocations.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"279"`.

## v278 — Thar 2 Door Thar Roxx Digital Instrument Cluster
- `src/vehicle_models.js` (`buildThar2DoorModel` cluster only): Replaced the old Thar 2 Door `dials` mesh and analog needles with the Thar Roxx digital instrument cluster (`ApexSim.ScorpioDisplays.createClusterDisplay()` + `parts.custom.isScorpioDisplay = true`), fitted cleanly inside the Thar 2 Door cluster recess behind the Thar Roxx steering wheel and wired to live speed, RPM, gear, fuel, coolant temperature, and drive mode telemetry. Steering wheel, cockpit camera, dashboard, and locked exterior remain untouched.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"278"`.

## v277 — Thar 2 Door Original GLB Instrument Cluster Restoration
- `src/vehicle_models.js` (`buildThar2DoorModel` `dials` material only): Removed the `drawOemDial` replacement graphics and restored the genuine original `mxthar21_hi.glb` `vehicle_dash_emissive` dial texture (`img 17`), removing only the static baked-in needle shafts and darkening the neutral light-grey dial background to natural OEM charcoal while preserving all original numerals, ticks, redline, and central MID. Steering wheel, cockpit camera, and exterior remain completely untouched.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"277"`.

## v276 — Thar 2 Door Cockpit with Thar Roxx Steering Wheel
- `src/vehicle_models.js` (`buildThar2DoorModel` interior-only): Replaced the Thar 2 Door steering wheel (`steeringwheel` hidden) with the authentic Thar Roxx steering wheel extracted from `assets/vehicles/thar_roxx_interior.glb`, fitted onto the RHD steering column with proper tilt, Twin Peaks emblem, chrome/satin-black materials, and `steeringDir = 1` rotation.
- `src/vehicles.js`: Tuned `mahindra_thar_2door.cameraConfig.cockpitOffset` to `{ x: -0.52, y: -0.412, z: 1.03 }` so the complete steering wheel, both unobstructed OEM dials through its upper opening, and the road ahead are all clearly visible.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"276"`.

## v275 — Thar 2 Door Raised Cockpit View & Steering Alignment
- `src/vehicles.js`: Raised `mahindra_thar_2door.cameraConfig.cockpitOffset` to `{ x: -0.44, y: -0.412, z: 1.07 }` for clearer forward road/horizon visibility.
- `src/vehicle_models.js` (`buildThar2DoorModel` interior-only): Adjusted `steerPivot.position.y -= 0.045` so the upper steering rim clears the gauges cleanly from the raised driver viewpoint.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"275"`.

## v274 — Thar 2 Door OEM Dark Meter Faces, Cockpit Height & Steering Alignment
- `src/vehicles.js`: Raised `mahindra_thar_2door.cameraConfig.cockpitOffset` to `{ x: -0.44, y: -0.412, z: 1.02 }` (compensating for `v273` `bodyTiltGroup.y = 0.152`) so the road, horizon, dashboard, steering wheel, and gauges are all clearly visible.
- `src/vehicle_models.js` (`buildThar2DoorModel` interior-only):
  - Aligned `steerPivot.position.y += 0.038` so both meters are cleanly visible through the steering wheel arch without obscuring the dials.
  - Replaced the light-grey GTA dial faces on the `dials` canvas texture (`1024x512`) with authentic Mahindra Thar 2-Door OEM dark-charcoal/black dial faces (`0..6 x1000 RPM` with `4.5..6` redline, `0..200 km/h` speedo over the exact `210°` sweep matching `fortunerNeedles`, crisp white numerals/ticks, zero whitish blowout, zero baked-in duplicate needles).
- Bumped asset versions and `sw.js` `APP_VERSION` to `"274"`.

## v273 — Thar 2 Door Updated Stance & Wheel Calibration
- `src/vehicle_models.js` (`buildThar2DoorModel`): Applied Studio calibration `bodyTiltGroup.position.set(0, 0.152, 0.230)`, Front `spinGroup.position.y = 0.096` / `scale = 1.170`, Rear `spinGroup.position.y = 0.102` / `scale = 1.170`.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"273"`.

## v272 — Thar 2 Door Exterior Material Restoration & Lock
- `src/vehicle_models.js` (`buildThar2DoorModel`): Restored exact `v269` exterior material handling (removed `m.clone()` / `vehicle_interior2` / `mirror` overrides on exterior meshes) while preserving all `v271` interior-only lighting, cockpit camera, dial contrast, and single-needle fixes.
- Saved permanent Thar 2 Door exterior protection and token-efficiency rules to persistent memory.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"272"`.

## v271 — Thar 2 Door Interior, Cockpit Camera & Gauge Repair
- `src/vehicles.js`: Repositioned `mahindra_thar_2door.cameraConfig.cockpitOffset` to `{ x: -0.46, y: -0.412, z: 0.90 }` behind the steering wheel (`Z=0.230` body offset accounted for) so windshield, road, full steering wheel, dashboard, and cluster are all clearly visible.
- `src/vehicle_models.js` (`buildThar2DoorModel`):
  - Fixed excessively dark cabin/steering-wheel rendering by lifting crushed charcoal interior textures (`vehicle_interior2`, `vehicle_detail2`, `vehicle_mesh` on `int`/`steeringwheel`/`sil_*`/`mirror`), tuning roughness (`0.46`) and envMapIntensity (`1.25`), and adding a cabin dome fill `PointLight`.
  - Removed white/whitish blowout on `vehicle_dash_emissive` (`emissiveIntensity: 0.28`), painted out the static baked-in needle shafts on the `dials` texture canvas, and centered the single physical RPM (`0.3150, 0.7435, -0.279`) and Speedo (`0.5254, 0.7473, -0.279`) needles on the exact GLB dial hubs.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"271"`.

## v270 — Mahindra Thar 2 Door Wheel & Body Stance Calibration
- `src/vehicle_models.js`: Applied Studio calibration to `buildThar2DoorModel`: `bodyTiltGroup.position.set(0, 0.048, 0.230)` and `corners[0..3].spinGroup.scale.set(1.200, 1.200, 1.200)`.
- `src/vehicles.js`: Set `trackFront: 2.003` and `trackRear: 2.003` for `mahindra_thar_2door`.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"270"`.

## v269 — Mahindra Thar 2 Door Complete Integration
- Added `assets/vehicles/mahindra_thar_2door.glb.gz` (`15,510,739` bytes) compressed from `C:\Users\vy807\OneDrive\Desktop\all cars\thar2door\mxthar21_hi.glb`.
- `src/vehicles.js`: Added `VEHICLES.mahindra_thar_2door` (`THAR 2 DOOR`, 2.2L mHawk `132 PS / 300 Nm`, 6-Spd AT, 4x4 `2H/4H/4L`, `2713 mm` wheelbase, `2003/2012 mm` track, `0.544 m` tyres, Summit White `#f1f5f9` default).
- `src/vehicle_models.js`: Added `buildThar2DoorModel` with original exterior & RHD interior, fixed purple tint on `vehicle_dash_emissive`, tapered 3D RPM & Speedo needles, centered X/Y/Z wheel mounting, working lights/indicators/reverse, OG IND plates, and Scorpio Classic grille flashers (`policeStrobe`).
- `src/ui.js`, `src/audio.js`, `src/main.js`: Added `THAR 2 DOOR` to vehicle pills & showroom catalog, enabled Scorpio Classic siren (`policeSiren`) on `GRID HORN` (`H`), and kept steering-wheel centre horn (`wheelHorn`) independent for normal Thar horn.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"269"`.

## v268 — Maruti Baleno Scorpio Classic Flashers & Siren
- `src/vehicle_models.js`: Added Scorpio Classic (S11) red/blue front grille LED strobe flasher pods (`policeStrobe`) to `buildBalenoModel` at `(±0.20, -0.21, -1.94)`.
- `src/audio.js`, `src/main.js`: Enabled Scorpio Classic's `policeStrobe` (headlight switch) and `policeSiren` (`HORN` / `H`) behavior on `maruti_baleno`.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"268"`.

## v267 — Remove Flyby Camera Angle
- `src/cinematic_camera.js`, `src/renderer.js`: Removed `flyby_camera` from `SHOTS` and restored standard Cinematic Camera angle cycling.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"267"`.

## v266 — Simplified Automatic Left-Carriageway Flyby Camera
- `src/cinematic_camera.js`: Locked Flyby Camera roadside stations strictly to the LEFT 4-lane carriageway (`+leftRoad + latOff`, `laneLat = +8.65`), removed all sliders/delay/manual-mode logic, and enabled instant zero-delay switching in the same update cycle once the vehicle clears `passExitDist`.
- `src/renderer.js`, `src/main.js`, `index.html`, `styles.css`: Removed `#flyby-controls` sliders/buttons and extra UI.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"266"`.

## v265 — Hyundai Creta Emergency Flashers & Independent Siren
- `src/vehicle_models.js`: Added Scorpio Classic (S11) red/blue front grille LED strobe flasher pods (`policeStrobe`) to `buildCretaModel` at `(±0.22, -0.02, -2.32)`.
- `src/audio.js`, `src/ui.js`, `src/main.js`: Separated virtual steering-wheel centre horn (`wheelHorn` → normal Creta horn) from `GRID HORN` / `H` (`horn` → toggles `policeSiren` and `policeStrobe` on/off together without duplicate horn audio).
- Bumped asset versions and `sw.js` `APP_VERSION` to `"265"`.

## v264 — BeamNG-Style Flyby Camera Director
- `src/cinematic_camera.js`: Added `{ id: "flyby_camera", type: "flyby" }` to `SHOTS` with automatic road-relative roadside camera placement (`ApexSim.Track.getPointAtS`, `getExpresswayProfileAtS`, `getGroundSample`), stationary world-space camera & fixed lookAt framing, road-relative pass/exit detection (`along > passExitDist` + `switchDelay`), reversing/stopping hysteresis, and 9:16 portrait / 16:9 landscape FOV adaptation.
- `src/renderer.js`, `src/main.js`, `index.html`, `styles.css`: Exposed Flyby API (`isFlyby`, `getFlybyConfig`, `setFlybyConfig`, `nextFlybyShot`), bypassed `avoidCameraCollisions` and FOV override during Flyby, and added `#flyby-controls` (`ZOOM`, `HEIGHT`, `ANGLE`, `DELAY`, `AUTO/MANUAL`, `NEXT`) plus `✕ EXIT` inside `#cinematic-overlay`.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"264"`.

## v263 — Fortuner Legender Tyre Wobble Fix
- `src/vehicle_models.js`: Centered all four Legender wheel meshes (`wheel_lf_wheel`, `wheel_rf_wheel`, `wheel_lr_wheel`, `wheel_rr_wheel`) along `X`, `Y`, and `Z` inside `spinGroup` (`mountWheel`), removing the `Y=-0.00167, Z=-0.00273` radial off-axis offset that caused rotational tyre wobble.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"263"`.

## v262 — Fortuner Legender Wheel Scale 1.000x
- `src/vehicle_models.js`: Updated `fortuner_legender` wheel scale `wScale` from `1.140` to `1.000` (`Y=0.223, Z=0.120, Track=1.563, Front/Rear Y=0.098, S=1.000`).
- Bumped asset versions and `sw.js` `APP_VERSION` to `"262"`.

## v261 — Fortuner Legender Window Glass Flickering Fix
- `src/vehicle_models.js`: Fixed Legender driver-side and passenger-side window glass Z-fighting/shimmering by disabling `depthWrite` (`depthWrite: false`), switching `glassFrontMat`/`glassExtMat` from `DoubleSide` to `FrontSide` with `polygonOffset` and `renderOrder = 4`, calming `envMapIntensity` (`0.60`/`0.75`), applying `glassFrontMat` uniformly to all `door_*` windows, and hiding the duplicate overlapping `door_pside_f` glass primitive.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"261"`.

## v260 — Fortuner Legender Steering Wheel Original Colour Restoration
- `src/vehicle_models.js`: Applied `buildFortunerModel`'s exact material and `envMap` rules (`fortTrimDarkMat` `0x1e242e` + `0x232934` dark-color lift + `envMapIntensity: 1.0`) to `STEER_HR` in `buildFortunerLegenderModel`, restoring the original Fortuner blue-slate steering wheel colour and finish.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"260"`.

## v259 — Fortuner Legender Full-Size Factory Cluster Replacement
- `src/vehicle_models.js`: Hid Legender's remaining cluster sub-mesh inside `mic_p` (`dials` opening) so zero old Legender dials/rings remain behind the replacement, and scaled `clusterPivot` against `PANEL_CONSOLE_MESH` + `midPlane` (`* 1.12`) to fill the Legender instrument binnacle cleanly as a factory unit.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"259"`.

## v258 — Exact Old Fortuner Instrument Cluster Assembly in Legender
- `src/vehicle_models.js`: Replaced Legender's partial cluster extraction with the exact complete Fortuner 2021 instrument cluster assembly isolated in-place inside `fRotWrap` (silver bezel, both blue dials, all original physical needles `ARROW_RPM`, `ARROW_SPEED`, `ARROW_FUEL`, `Object283`, and `FortunerDisplays` central MID), preserving original pivots, materials, and animations.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"258"`.

## v257 — Fortuner Legender Speedometer Needle Centering Fix
- `src/vehicle_models.js`: Centered `fortunerSpeedPivot` on the right speedometer dial hub (`pCenter.x + 0.244, dialY, needleZ`) in `buildFortunerLegenderModel`, symmetric with the left RPM needle (`pCenter.x - 0.236, dialY, needleZ`).
- Bumped asset versions and `sw.js` `APP_VERSION` to `"257"`.

## v256 — Fortuner Legender Speedometer Needle Hub Update
- `src/vehicle_models.js`: Updated `fortunerSpeedPivot` to `(0.15350, 0.96430, 0.03146)` in `buildFortunerLegenderModel`.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"256"`.

## v255 — Fortuner Legender Tapered Needles & Studio SPD Alignment
- `src/vehicle_models.js`: Upgraded both Legender Fortuner cluster needles to a tapered `ExtrudeGeometry` profile (thick at the hub with counterweight tail, tapering to a fine tip at the outer dial) and applied the exact Studio SPD hub coordinates `(0.17350, 0.96530, 0.03113)` to `fortunerSpeedPivot`.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"255"`.

## v254 — Fortuner Legender Visible 3D Cluster Needles Fix
- `src/vehicle_models.js`: Anchored both replacement 3D needles (`fortunerRpmPivot`, `fortunerSpeedPivot`) directly in front of `PANEL_CONSOLE_MESH`'s measured `Box3` front plane (`panelBox.max.z + 0.0035`) inside `clusterSrcGroup` with unlit bright red-orange `MeshBasicMaterial` (`0xff2b1a`) and dark metallic center caps, calibrated to the left/right dial centers and resting at `0` (`~7:30`).
- Bumped asset versions and `sw.js` `APP_VERSION` to `"254"`.

## v253 — Fortuner Legender Precision 3D Cluster Needles
- `src/vehicle_models.js`: Built precision 3D glowing red-orange Fortuner speedometer and RPM needles with dark metallic center caps positioned at the exact dial centers (`-0.4554` / `-0.2794`, `1.186`, `0.4917` + `0.006` along dial normal) in `buildFortunerLegenderModel`, calibrated to rest at `0` (bottom-left `~7:30`) and sweep clockwise with real-time `sim.drivetrain.rpm` and `sim.speedKmh`.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"253"`.

## v252 — Fortuner Legender Cluster Needles Visibility & Calibration
- `src/vehicle_models.js`: Applied bright red-orange emissive needle material (`fortNeedleMat`) and dark metallic center cap (`fortCapMat`) to `ARROW_RPM`, `ARROW_SPEED`, and `ARROW_FUEL` in `buildFortunerLegenderModel`, and offset the needle pivots slightly forward (`+0.004` along dial normal) to prevent z-fighting with the dial face.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"252"`.

## v251 — Fortuner Legender Cockpit Steering Wheel + Cluster Upgrade
- `src/vehicle_models.js`: Kept the original Legender dashboard, seats, infotainment (`gps`), door panels, and materials intact; hid Legender's `steeringwheel` and replaced it with the complete original `toyota_fortuner_2021` steering wheel (`STEER_HR` hub, chrome Toyota logo, spokes, buttons, leather rim, excluding static `STEERING_COLUMN_MESH`) scaled, centered, tilted, and wired to `parts.steeringWheel` alongside the Fortuner instrument cluster.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"251"`.

## v250 — Fortuner Legender Original Interior + Fortuner Speedometer Only
- `src/vehicle_models.js`: Restored the complete original `fortuner_legender.glb` interior (`mic_p`, `misc_f`, `steeringwheel`, `gps`, `vehicle_interior2`, seats, door panels, console, mirrors), wired Legender's original `steeringwheel` to `parts.steeringWheel`, hid only Legender's static `dials`, and mounted ONLY the working `toyota_fortuner_2021` instrument cluster (`PANEL_CONSOLE_MESH`, `ARROW_RPM`, `ARROW_SPEED`, `ARROW_FUEL`, and `FortunerDisplays` central MID) scaled and aligned into Legender's `dials` housing.
- `src/vehicles.js`: Aligned `fortuner_legender.cameraConfig` (`cockpitOffset` & `steeringWheelPos`) to Legender's original LHD driver seat.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"250"`.

## v249 — Fortuner Legender Complete Old Fortuner Interior Fix
- `src/vehicle_models.js`: Hid Legender's remaining mixed cabin modules (`mic_p` dashboard/console/cluster, `misc_f` seats/floor console) and expanded `toyota_fortuner_2021` interior filter (`plastic_1`, `decal_int`, `acnt_int`, `seatbelt`, `pedals`, `roof`, `knobs`, `mirror`, `fl_door`, `rf_door`, `rl_door`, `rr_door`, `dash`) so the complete original Fortuner interior (door cards, pedals, roof, mirrors, seats, dashboard, steering, gauges, infotainment) renders cleanly with zero Legender mixing.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"249"`.

## v248 — Fortuner Legender Full Old Fortuner RHD Interior Swap
- `src/vehicle_models.js`: Replaced Legender's interior (`dials`, `steeringwheel`, `gps`, `vehicle_interior2`) with the full `toyota_fortuner_2021` RHD interior (`_int` cabin, seats, center console, `STEER_HR` steering wheel, 3D `ARROW_RPM`/`ARROW_SPEED` needles, and `FortunerDisplays` TFT MID + Infotainment), aligned inside Legender's cabin.
- `src/vehicles.js`: Updated `fortuner_legender.cameraConfig` (`cockpitOffset` & `steeringWheelPos`) to match the RHD Fortuner driver seat.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"248"`.

## v247 — Fortuner Legender Studio Body & Wheel Offsets
- `src/vehicle_models.js`: Set `bodyTiltGroup.position.set(0, 0.223, 0.120)`, wheel scale `1.140x`, and `spinGroup.position.y = 0.098`.
- `src/vehicles.js`: Updated `fortuner_legender` `trackRear = 1.563` and `tires.front/rear.radiusM = 0.475`.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"247"`.

## v246 — Toyota Fortuner Legender 4x4 AT Integration
- Added `assets/vehicles/fortuner_legender.glb.gz` (`10,798,267` bytes) compressed from `C:\Users\vy807\OneDrive\Desktop\all cars\fotuner legender\waldp_hi.glb`.
- `src/vehicles.js`: Added `VEHICLES.fortuner_legender` (2.8L 1GD-FTV diesel `204 PS / 500 Nm`, 6-Spd AT, 4WD, `2885 mm` wheelbase, `1563/1579 mm` track, `0.417 m` tyres, Attitude Black `#121419` default).
- `src/vehicle_models.js`: Added `buildFortunerLegenderModel` with centered 4-wheel rotation & front steering, `19.76°` steering column pivot, live dual-dial Legender cluster (RPM, km/h, gear), headlights, brake/tail/reverse/indicator lights, Attitude Black + custom colour support, and OG IND `"RAO 0001"` front & rear number plates.
- `src/ui.js`: Added `LEGENDER` selection pill and catalog card.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"246"`.

## v245 — Shift 2D Steering Wheel Right & Enlarge Slightly
- `styles.css`: Shifted `#mob-steer-wheel-wrap` right (`margin-left: 18px` landscape, `12px` portrait) and enlarged slightly (`182px` default, `158px` mobile landscape, `154px` portrait).
- Bumped asset versions and `sw.js` `APP_VERSION` to `"245"`.

## v244 — Larger 2D Steering Wheel & Compact Horn Hub
- `styles.css`: Enlarged `#mob-steer-wheel-wrap` (`168px` default, `146px` landscape, `142px` portrait) and reduced `#mob-wheel-horn` centre hub (`48px` default, `42px` landscape/portrait) for cleaner spoke visibility.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"244"`.

## v243 — 2D Virtual Steering Wheel (Mobile) & Settings Controls
- `index.html`, `styles.css`, `src/ui.js`, `src/main.js`: Added a lightweight 2D SVG virtual steering wheel (`#mob-steer-wheel-wrap`) with black leather rim, amber stitching, metallic spokes, multi-function spoke accents, and a functional **BHARAT BY VISHAL** centre hub horn button (`#mob-wheel-horn`).
- Implemented multi-touch drag (`touch.identifier` tracking so steering & throttle/brake work simultaneously), analog `touchState.wheelSteer` input, smooth `requestAnimationFrame` spring-back centering, and `BUTTONS` (default) / `STEERING WHEEL` + `Wheel Sensitivity` (`0.5x–2.0x`) Settings controls persisted in `localStorage`.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"243"`.

## v242 — Ford Endeavour Stealth Black Default, Custom Colours, Police Flasher & Siren
- `src/vehicles.js` & `src/vehicle_models.js`: Set Ford Endeavour default body colour to Stealth Black (`#121419`) with `scorpioS11DeepGlossBlack` tuning and wired `parts.custom.stealthMat = bodyPaintMat` so all Custom/Studio colours apply and persist across reloads.
- `src/vehicle_models.js`: Mounted Scorpio Classic's red/blue police grille strobe pods (`policeStrobe`) on Ford Endeavour's front grille (`Y=0.34, Z=-2.32`).
- `src/audio.js` & `src/main.js`: Connected `ford_endeavour` to Scorpio Classic's lights-switch strobe toggle (`KeyL` / `LIGHTS`) and horn-switch police siren toggle (`KeyH` / `HORN` on desktop and mobile).
- Bumped asset versions and `sw.js` `APP_VERSION` to `"242"`.

## v241 — Mobile Settings Seat Height Slider & Endeavour Cluster FPS Optimization
- `index.html` & `src/ui.js`: Added `Driver Seat Height` slider (`#set-seat-height`) inside the Settings modal, synced bidirectionally with `seatState.heightCm` and auto-saved for mobile FPP adjustment.
- `src/vehicle_models.js`: Downscaled Endeavour `clusterCanvas` from `512x512` to `256x256` (4x less GPU upload), cached the static dial face on an offscreen `bgCanvas`, and throttled `clusterTex.needsUpdate` to `>= 45 ms` (~22 Hz) to eliminate FPP frame drops.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"241"`.

## v240 — Ford Endeavour Live Speedometer Needle & Engine State Fix
- `src/vehicle_models.js`: Fixed `engOn` check in `renderEndeavourCluster` from `sim.engineRunning` to `sim.drivetrain.engineRunning` (and always track `Math.abs(sim.speedKmh || 0)`), restoring full `2.2–2.6x` emissive brightness, live speedometer needle sweep, and digital speed/gear/RPM updates in every camera mode.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"240"`.

## v239 — Ford Endeavour High-Emissive Cluster (2.4x)
- `src/vehicle_models.js`: Switched Endeavour `clusterMat` to `MeshStandardMaterial` with `emissive: 0xffffff`, `emissiveMap: clusterTex`, `emissiveIntensity: 2.2–2.6` (`toneMapped: false`) matching Scorpio-N's bright self-lit cluster rendering for clear visibility in daylight and night.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"239"`.

## v238 — Ford Endeavour Cluster Un-occluded & Vertex-Color Cleared
- `src/vehicle_models.js`: Removed `COLOR_0` vertex color attribute from Endeavour `dials` mesh and offset `dials.position.z += 0.005` (`renderOrder = 2`) to eliminate dark occlusion from overlapping cluster housing.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"238"`.

## v237 — Ford Endeavour Razor-Sharp Cluster & Live RPM/Speed/Gear Sync
- `src/vehicle_models.js`: Disabled mipmap darkening (`generateMipmaps = false`, `LinearFilter`) on Endeavour `clusterTex`, increased stroke/font contrast and added white needle core + live `RPM` alongside speed & gear in the center Ford LCD readout.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"237"`.

## v236 — Ford Endeavour High-Visibility Speedometer & OG Number Plates
- `src/vehicle_models.js`: Switched Endeavour speedometer `clusterMat` to self-lit `MeshBasicMaterial` (`toneMapped: false`, `0–200 km/h`, crisp white numerals, bold red needle) for high visibility; hid old `vehicle_licenseplate` meshes and mounted OG IND `"RAO 0001"` front & rear plates (`getIndPlateAssets()`) in their exact bumper/boot recesses.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"236"`.

## v235 — Ford Endeavour Default FPP Seat, Live Speedometer & Steering Column Fix
- `src/vehicles.js` & `src/renderer.js`: Added per-vehicle `defaultSeat` for `ford_endeavour` (`foreAftCm: -18`, `heightCm: -5`, `eyeHeightCm: -0.5`, `tiltDeg: -5.5`, `fovDeg: 66`, `shakePct: 35`, `shakeEnabled: true`).
- `src/vehicle_models.js` & `src/renderer.js`: Replaced the pink `script_rt_dials_cavalcade` cluster texture on `dials` with a `512x512` live Ford Endeavour Titanium speedometer (`0–220 km/h`, ice-blue ring, red needle, digital speed & gear readout) driven by `sim.speedKmh` and `sim.drivetrain.gear`; aligned `steeringwheel` pivot to the real `19.09°` column pitch (`-0.3332 rad`) with `steeringDir = 1`.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"235"`.

## v234 — Ford Endeavour Final Studio Body & Wheel Offsets
- `src/vehicle_models.js`: Set `bodyTiltGroup.position.set(0, -0.096, 0.195)`, front wheel `spinGroup.position.y = -0.012` with `1.030125x` scale (`1.025 * 1.005`), and rear wheel `1.03525x` scale (`1.025 * 1.010`).
- `src/vehicles.js`: Updated `tires.front.radiusM = 0.407` and `tires.rear.radiusM = 0.409` (`Track = 1.570`).
- Bumped asset versions and `sw.js` `APP_VERSION` to `"234"`.

## v233 — Single All-4-Tyres Fore/Aft Slider in Studio
- `index.html` & `src/main.js`: Removed the 4 separate `FL/FR/RL/RR` Fore/Aft Z sliders, leaving `Tyres Fore / Aft (Z)` (`dev-slider-z`) as the single slider to move all 4 tyres backward/forward together while preserving `localStorage` persistence and `Track Width` (`mountY`).
- Bumped asset versions and `sw.js` `APP_VERSION` to `"233"`.

## v232 — Studio Mode Per-Wheel (FL/FR/RL/RR) Z Sliders & Persistence Fix
- `index.html` & `src/main.js`: Replaced shared front/rear Z sliders with 4 independent longitudinal sliders (`FL`, `FR`, `RL`, `RR`), fixed `Track Width` (`mountY` instead of `.y`), added `localStorage` per-vehicle persistence (`bharatdrive_studio_tyres_v1_<id>`) with `Reset` cleanup and non-accumulating `devOrig` baseline.
- `src/physics.js` & `src/renderer.js`: Saved `baseMountX`/`baseMountY` on `sim.wheels` and applied exact longitudinal delta on `Bullet 350` front wheel (`frontWheelAnchor` + `motoFzDelta`) without breaking steering, wheel spin, scale, or suspension.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"232"`.

## v231 — Ford Endeavour Refined Studio Wheel & Body Offsets
- `src/vehicles.js`: Updated `VEHICLES.ford_endeavour` wheelbase (`2.793 m`) and `frontWeightBias` (`0.53312`, placing front axle at `-1.489 m` and rear axle at `+1.304 m`).
- `src/vehicle_models.js`: Updated `bodyTiltGroup.position.y = -0.072` (`Z=0.000`, `Track=1.570`, `S=1.000` on `1.025x` base).
- Bumped asset versions and `sw.js` `APP_VERSION` to `"231"`.

## v230 — Ford Endeavour Studio Wheel Offsets & Right-Side Alloy Fix
- `src/vehicles.js`: Updated `VEHICLES.ford_endeavour` wheelbase (`2.837 m`), `frontWeightBias` (`0.52802`, placing front axle at `-1.498 m` and rear axle at `+1.339 m`), and `tires.front/rear.radiusM` (`0.405 m` for `1.025x` wheel scale).
- `src/vehicle_models.js`: Set `bodyTiltGroup.position.y = -0.110`, preserved right-side wheel negative X scale (`scale.x = -1.025` with centered X offset) so right-side alloys face outward cleanly, and applied `handleMat` (`DoubleSide` + `envMap`) to wheel meshes.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"230"`.

## v229 — Ford Endeavour 3.2L 4x4 AT Integration
- Added `assets/vehicles/ford_endeavour.glb.gz` (`5,891,690` bytes) compressed from `C:\Users\vy807\OneDrive\Desktop\all cars\endeavor\everest_hi.glb`.
- `src/vehicles.js`: Added `VEHICLES.ford_endeavour` (3.2L 5-Cyl TDCi `200 PS / 470 Nm`, 6-Spd AT, 4WD, `2831 mm` wheelbase, `1570 mm` track, `0.395 m` tyres, body-on-frame coil suspension).
- `src/vehicle_models.js`: Added `buildFordEndeavourModel` with centered 4-wheel rotation & front steering, `steeringwheel` pivot, headlights, brake/tail lights, reverse lights, L/R indicators, tinted glass, and lightweight 2-box shadow proxy.
- `src/ui.js`: Added `ENDEAVOUR` selection pill and catalog card.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"229"`.

## v228 — Sheru Bhai 2-Bone Footpeg & Handlebar IK Lock
- `src/vehicle_models.js`: Added exact Bullet 350 black footpeg (`pegLMarker`/`pegRMarker` at `X=±0.220, Y=-0.175, Z=-0.095`) and stationary ground (`groundLMarker`/`groundRMarker`) markers with 2-bone `solveLegIK` so both feet lock squarely onto the footpegs when moving (`>= 2 km/h`) and lower naturally when stopped; enhanced `solveArmIK` with adaptive torso lean so both hands remain firmly attached to their respective handlebar grips across all speeds, steering angles, and rider heights.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"228"`.

## v227 — Exact World-Space Sheru Rider Height Anchor & Reset to 0
- `src/vehicle_models.js`: Added unscaled (`scale=1`) `sheruAnchor` at fixed `RIDER_BASE_Y = -0.450` (`0.000 m` reference) with single-application `setRiderHeightOffset` / `getRiderHeightOffset` (`bharatdrive_bullet_rider_y_v2`) so driving/IK/reloading/vehicle-switching never accumulate or override height.
- `index.html` & `src/main.js`: Added **0** Reset button (`#btn-dev-rider-reset`), bound Studio display directly to actual applied `sheruAnchor` offset, and synced UI on `bharatdrive:rider-ready`.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"227"`.

## v226 — Sheru Bhai Rider Height +0.188 m (-0.450)
- `src/vehicle_models.js`: Increased `sheruBaseY` by `+0.188 m` from `-0.638` to `-0.450`.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"226"`.

## v225 — Sheru Bhai RiderY=-0.638 (+0.012 on -0.65) Verification
- `src/vehicle_models.js`: Set `sheruBaseY = -0.638` (`-0.65 + 0.012`) matching verified RiderY screenshot.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"225"`.

## v224 — Tuned Bullet 350 & Sheru Bhai Fitment + Silent Rider Load
- `src/vehicles.js` & `src/vehicle_models.js`: Applied tuned Studio values (`Front Z=-0.697, Y=0.000, Scale=0.985`, `Rear Z=+0.726, Y=0.000, Scale=0.985`, `sheruBaseY=-0.446` matching `RiderY=+0.204`) and suppressed the `"Parsing Sheru Bhai Rider 3D model..."` loading pill notification.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"224"`.

## v223 — Studio RIDER HEIGHT (Y) Slider for Sheru Bhai
- `index.html`, `src/main.js`, `src/vehicle_models.js`: Added **RIDER HEIGHT (Y)** slider (`-0.250 m` to `+0.250 m`, `0.002 m` step) in Developer Studio for Bullet 350, applying vertical offset instantly to `sheruMount.position.y`, re-solving handlebar arm IK, and persisting across refreshes via `localStorage.bharatdrive_bullet_rider_y`.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"223"`.

## v222 — Sheru Bhai Left/Right Limb Mapping & Saddle Fitment Fix
- `src/vehicle_models.js`: Fixed `+90° Y` axis mapping so Sheru's RIGHT arm (`+Z` bones 2/3) grips `gripRMarker` and LEFT arm (`-Z` bones 4/5) grips `gripLMarker`, inverted hip splay signs (`-hipOut` / `+hipOut`) so legs splay outward instead of crossing inward, lowered `sheruMount.position` to `(0, -0.65, 0.40)` onto the saddle, and fixed 2-bone arm IK pole vector so elbows bend naturally.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"222"`.

## v221 — Sheru Bhai Rider on Royal Enfield Bullet 350
- Added `assets/vehicles/sheru_bhai.glb.gz` (`5,259,794` bytes) compressed from `C:\Users\vy807\Downloads\sheru_bhai.glb`.
- `src/vehicle_models.js` & `src/renderer.js`: Rigged Sheru Bhai in-place with a 10-bone `THREE.SkinnedMesh` skeleton, seated naturally on the Bullet 350 saddle, wired 2-bone analytical arm IK to `handlebars` grip markers so both hands stay attached while steering, and added smooth transitions between stationary feet-down and riding feet-on-footrests poses.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"221"`.

## v220 — Bullet 350 Clean Denoised Audio & No Background Noise
- `assets/audio/bullet_350_idle.wav` & `bullet_350_rev.wav`: Applied 70 Hz–2600 Hz bandpass + downward noise-floor gate to strip background street hiss/wind rumble from the recording.
- `src/audio.js`: Muted `roadRumbleGain`, `tireGain`, `gravelGain`, and `windGain` for `isMotorcycle` (`re_bullet_350`) so only the clean Bullet 350 exhaust thump plays.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"220"`.

## v219 — Bullet 350 Double-Sound Fix
- `src/audio.js`: Muted `v8PulseGain` whenever `useBulletAudio` is active (`isOcta || (isMoto && !useBulletAudio)`) and tightened `bullet_350_idle` -> `bullet_350_rev` equal-power crossfade to `2100–2700 RPM` so only one clean Bullet 350 exhaust voice plays at a time.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"219"`.

## v218 — Dedicated Royal Enfield Bullet 350 Exhaust Audio
- Added seamless 24 kHz mono WAV loops converted & crossfaded from the Bullet 350 OPUS recording: `assets/audio/bullet_350_idle.wav` (`85,004` bytes) and `assets/audio/bullet_350_rev.wav` (`85,004` bytes).
- `src/audio.js`: Integrated dedicated `bulletMasterGain` -> `bulletToneFilter` audio bus for `isMotorcycle` (`re_bullet_350`) with RPM-proportional playback rates (`0.75–1.65x` idle, `0.68–1.62x` rev), idle-to-rev crossfade, throttle load & deceleration filtering, and strict gating on engine OFF, pause, mute, and vehicle switching (zero impact on cars).
- Bumped asset versions and `sw.js` `APP_VERSION` to `"218"`.

## v217 — Bullet 350 Steering Pivot, Authentic Speedo & No Skid/Smoke
- `src/vehicle_models.js` & `src/renderer.js`: Placed `steerHead` at the true `25°` steering stem `(0, 0.548, -0.366)` and added `frontWheelAnchor` so forks, mudguard, caliper, handlebars, headlamp, dials, and front wheel steer together 1:1 while spinning independently.
- `src/vehicle_models.js` & `src/renderer.js`: Replaced the whitish `vehicle_dash_emissive` car gauge texture with a `512x512` 2023+ Royal Enfield Bullet 350 round black analogue dial (`0–160 km/h` white ticks/numbers, lower LCD gear/speed/ODO inset, and live red needle driven 1:1 by `sim.speedKmh`).
- `src/renderer.js`: Disabled tyre skid marks, burnout trails, and tyre smoke in `updateSkidAndSmoke` for `isMotorcycle` (`re_bullet_350`) only.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"217"`.

## v216 — Bullet 350 Smooth Car-Like Handling, Anti-Bounce Suspension & Default AUTO
- `src/vehicles.js` (`VEHICLES.re_bullet_350`):
  - Changed `drivetrain.transmissionType` to `"torque_converter_auto"` with tuned `torqueConverter` (`stallSpeedRpm: 1900`, `stallTorqueRatio: 1.35`, `lockupMinRpm: 1550`, `lockupMinGear: 2`) so Bullet 350 spawns in **AUTOMATIC** by default (manual mode remains toggleable).
  - Eliminated suspension & tyre bouncing (`springRateNPerM`: `12500` front / `13800` rear, `slowBump/Rebound`: `1350/1750` front & `1450/1880` rear, `antiDive/antiSquat: 0.72`, `tires.verticalStiffnessNPerM`: `42000/46000`, `verticalDamping`: `880/950`).
  - Tuned easy, stable, car-like chassis & steering (`massKg: 265`, `inertia: { x: 140, y: 260, z: 320 }`, `maxWheelAngleDeg: 28`, `steeringRatio: 1.35`, `casterTrailM: 0.115`, `brakes: 620/480 Nm`).
- `src/physics.js` (`isMotorcycle`): Added pitch-rate damping (`exp(-8.0 * dt)`) and `±0.06 rad` pitch clamp to prevent wheelies/nose-dives, plus gentler cornering lean (`±0.24 rad`, `5.0/s` smooth lerp).
- Bumped asset versions and `sw.js` `APP_VERSION` to `"216"`.

## v215 — Bullet 350 Complete Front/Rear Hub Restoration & Tuned Fitment
- `src/vehicle_models.js`: Restored the missing center hub, spoke, and brake-rotor triangles (`R <= 0.268`) from `prim 1` alongside `prim 0` (eliminating the broken/hollow front hub center) and applied tuned Studio wheel positions/scales (`Y=0.028, Z=0.124`, `Front=(Z:-0.724, Y:0.024, S:1.035)`, `Rear=(Z:0.699, Y:0.008, S:1.050)`).
- `src/vehicles.js`: Updated `VEHICLES.re_bullet_350` `wheelbase` (`1.423 m`) and `frontWeightBias` (`0.508784`) to match `-0.724` front / `+0.699` rear axles.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"215"`.

## v214 — Instant Service Worker Update Flow
- `sw.js`: Call `self.skipWaiting()` unconditionally in `install`, use non-blocking `Promise.allSettled` precaching with `cache: "no-store"`, and use `cache: "no-store"` for HTML navigation requests so new deployments activate immediately.
- `index.html`: Call `reg.update()` immediately on registration, reduce update-check throttle from `60s` to `10s`, and reduce background update polling from `5m` to `30s`.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"214"`.

## v213 — Draggable Left-Side Developer Studio Panel
- `styles.css` & `src/main.js`: Changed `#dev-studio-panel` to open on the left side (`left: 16px; top: 72px`) instead of center-screen, and made it freely draggable anywhere on screen via its `.dev-studio-head` header bar.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"213"`.

## v212 — Separate Front & Rear Wheel Sliders in Developer Studio
- `index.html` & `src/main.js`: Added independent Front Wheel (`Fore / Aft Z`, `Up / Down Y`, `Scale`) and Rear Wheel (`Fore / Aft Z`, `Up / Down Y`, `Scale`) sliders to the Developer Studio panel, wired to `sim.wheels[0..3].mountX`, `corners[0..3].spinGroup.position.y`, and `corners[0..3].spinGroup.scale`, plus `COPY VALUES` and `RESET` support.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"212"`.

## v211 — Bullet 350 Root-Cause Wheel & Tyre Geometry Repair
- **Root cause fixed**: `wheel_lf_wheel prim 0` and `wheel_lr_wheel prim 0` in `b350ptg_hi.glb` contained a 128-triangle single-sided detached outer ring at `R = 0.290–0.297 m` (`X = +0.0729 / +0.0700`) floating `~4.2 cm` outside the real alloy rim (`R = 0.2484 m` front / `0.2511 m` rear), which also skewed wheel centering by `+6 mm` and caused prior `rRim = 0.292 / 0.295` tyres to leave an open gap around the alloy.
- `src/vehicle_models.js`: Stripped the 128-triangle detached ring (`R > 0.268`) from `wLF`/`wLR` `prim 0` while preserving all 5,777 original alloy spoke/hub/brake triangles, seated `makeMotoTyreGeo` directly onto the true alloy rim outer edges (`rRim = 0.2465 m` front / `0.2495 m` rear with `0.016 m` inner bead lip), and set `bodyTiltGroup.position.z = 0.1245` to align `forks_l` (`z = -0.8210`) and `swingarm` (`z = +0.6610`) axles to `0.0 mm`.
- `src/vehicles.js`: Calibrated `VEHICLES.re_bullet_350` `wheelbase` (`1.482 m`) and tyre outer radii/widths (`0.343 m` / `0.124 m` front, `0.347 m` / `0.136 m` rear) to match the GLB geometry and real `100/90-19` + `120/80-18` proportions.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"211"`.

## v210 — Bullet 350 Alloy-to-Tyre Bead Fitment & Rear Mudguard Clearance
- `src/vehicle_models.js`: Centered Bullet 350 front/rear original alloys on `X = 0` inside `mountMotoWheel`, seated `makeMotoTyreGeo` inner bead tightly onto the alloy rim barrel (`rRim = 0.284 m` front / `0.287 m` rear with `0.024 m` inward bead lip), and lowered `bodyshell` / `bodyshellg` rear mudguard (`-0.048 m` Y, `-0.025 m` Z) for factory Bullet 350 clearance with full suspension travel.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"210"`.

## v209 — Bullet 350 Meaty 100/90-19 & 120/80-18 Tyres + Active Upright Balance
- `src/vehicle_models.js`: Replaced `treadTex` sidewall artifacts with dedicated `makeMotoTyreTexture()` matte charcoal-black rubber (`roughness: 0.88`, subtle directional chevron tread) and meaty rounded `100/90-19` front (`365 mm` / `110 mm`) & `120/80-18` rear (`372 mm` / `136 mm`) tyre geometry tucked seamlessly onto the original alloy rims (`rRim = 0.278 m`).
- `src/physics.js`: Added active upright-balance roll stabilization and roll-rate damping for `isMotorcycle` inside `stepFixed` so the bike never tips or falls while stationary, turning, reversing, or colliding, while preserving smooth cornering lean (`motoLeanRad`).
- Bumped asset versions and `sw.js` `APP_VERSION` to `"209"`.

## v208 — Royal Enfield Bullet 350 Tuned Fitment
- Applied tuned Studio fitment values for Royal Enfield Bullet 350 (`Y = 0.030`, `Z = 0.090`, `Track = 0.560`).
- Bumped asset versions and `sw.js` `APP_VERSION` to `"208"`.

## v207 — Royal Enfield Bullet 350 (First Motorcycle)
- Added `assets/vehicles/bullet_350.glb.gz` (`7,666,012` bytes) compressed from `C:\Users\vy807\Downloads\b350ptg_hi.glb`.
- Added `VEHICLES.re_bullet_350` in `src/vehicles.js` (349cc Single-Cyl, 5-Spd Manual, RWD, `195 kg`, `1390 mm` wheelbase, `isMotorcycle: true`).
- Added `buildBullet350Model` in `src/vehicle_models.js`: preserved original alloy wheels, replaced distorted GLB tyres with calibrated symmetrical motorcycle tyres (`106 mm` front / `126 mm` rear), aligned centerline wheels to front/rear axles, and linked forks + handlebars + headlamp + front indicators to steer 1:1 with the front wheel.
- Added motorcycle cornering lean (`motoLeanRad`) in `src/physics.js` & `src/renderer.js`, 349cc single-cylinder thump synthesis in `src/audio.js`, and **Royal Enfield Bullet 350** (`BULLET 350`) selection UI in `src/ui.js`.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"207"`.

## v206 — Static Matrix Freeze, Traffic LOD & Shadow Cadence Optimization
- `src/world_builder.js`: Froze `matrixAutoUpdate = false` on all static hub `distanceZones` meshes/instanced meshes after world construction to eliminate redundant per-frame matrix recalculations.
- `src/traffic.js`: Tuned LOD2 distance (`260m` enter / `285m` exit) and throttled far LOD1 slope-pitch quaternion updates to every 4th frame.
- `src/renderer.js`: Reduced moving shadow-map refresh cadence to every 10th frame (`_shadowSkip % 10 === 0`).
- Bumped asset versions and `sw.js` `APP_VERSION` to `"206"`.

## v205 — Innova Default AUTO Gearbox & Expressway Triangle/Shadow Optimization
- `src/vehicles.js`: Changed `VEHICLES.toyota_innova.drivetrain.transmissionType` to `"torque_converter_auto"` so Toyota Innova starts in `AUTO` gearbox mode by default.
- `src/world_builder.js`: Added distance culling (`baseDist: 320`m) on hub `residence_palm.glb` instanced meshes (`80,960` triangles) so they cull cleanly when driving down the expressway.
- `src/renderer.js`: Reduced moving shadow-map refresh cadence from every 6th frame to every 8th frame (`_shadowSkip % 8 === 0`).
- Bumped asset versions and `sw.js` `APP_VERSION` to `"205"`.

## v204 — Toyota Innova Roof Carrier Removal, Scorpio-N Rear Plate & S11 Grille Flasher
- `src/vehicle_models.js`: Hid Innova roof carrier, rails, mounts, and luggage (`extra_2`, `extra_3`) to restore a clean roof.
- `src/vehicle_models.js`: Replaced Innova's yellow rear plate (`extra_1`) with Scorpio-N's `getIndPlateAssets()` (`IND RAO 0001`) aligned to the boot plate recess.
- `src/vehicle_models.js` & `src/main.js`: Reused Scorpio Classic's (`mahindra_scorpio_s11`) alternating red/blue grille flasher (`parts.custom.policeStrobe`) adapted to Innova's front grille (`z = -2.605`), toggled via the headlight switch (`onCycleLights` / `KeyL`).
- Bumped asset versions and `sw.js` `APP_VERSION` to `"204"`.

## v203 — Toyota Innova Crysta Interior, Chrome Logo & Optitron Cluster
- `src/vehicle_models.js`: Replaced the placeholder GTA `dials` mesh (`script_rt_dials_gen_taxi.jpg` with baked static needles) with a 2016–2020 Toyota Innova Crysta Optitron instrument cluster: glowing blue-ring 0–6k tachometer (left), 0–200 km/h speedometer (right), calibrated 3D needles, and a live 4.2" central TFT MID (`updateInnovaMid`).
- `src/vehicle_models.js`: Restored polished chrome (`metalness: 0.96, roughness: 0.08`) on the 3D Toyota steering-wheel emblem (`steeringwheel -> vehicle_mesh`) and upgraded interior woodgrain, satin silver (`graze`/`sliver4`), charcoal trim, and backlit `INNOVA_STICKER`/`INNOVA_DECALS` materials.
- `src/renderer.js`: Synchronized `parts.custom.innovaCluster` directly every frame to `sim.drivetrain.rpm`, `sim.drivetrain.engineRunning`, and `sim.speedKmh` with frame-rate-independent damping.

## v202 — Toyota Innova Tuned Wheel & Clearance Fitment
- Applied tuned Studio fitment values for Toyota Innova (`Y = 0.457`, `Z = 0.394`, `Track = 1.600`).
- Bumped asset versions and `sw.js` `APP_VERSION` to `"202"`.

## v201 — Toyota Innova Machined Alloy Wheels & Original Animated Dials
- Fixed Innova wheel primitive materials so tyres stay dark rubber (`0x1e2228`) while inner barrels (`0x4b5563`) and outer machined alloy spokes (`0xe2e8f0`) render with metallic reflections.
- Removed white emissive washout on Innova's `dials` mesh (`0x282d36` base), removed extra 3D needles, and animated the original dial needles live via `CanvasTexture` (`updateInnovaDials`).
- Bumped asset versions and `sw.js` `APP_VERSION` to `"201"`.

## v200 — Toyota Innova, Studio Sliders & FPS Optimizations
- Added **Toyota Innova** (`assets/vehicles/toyota_innova.glb.gz`, `VEHICLES.toyota_innova`, `buildInnovaModel`, Baleno-style 3D cluster needles, and `INNOVA` menu pill / Garage card).
- Generalized Developer Studio tyre (`Y`, `Z`, `Track Width`) & needle (`RPM`, `Speedo`) sliders across all vehicles.
- FPS & memory optimizations: instanced smoke pool, `MeshStandardMaterial` for instanced palms, zero-alloc skid/smoke & `Track.getPointAtS` reuse.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"200"`.

## v199 — Remove All Ads (Clean Baseline Before Minimal Ad Setup)
- Removed Monetag Multitag (`322087`), Onclick (`12449061`), and service-worker push/tag snippet (`12448968`) from `index.html` and `sw.js`.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"199"`.

## v198 — Monetag Onclick Tag (Zone 12449061)
- Added Monetag Onclick `<script>(function(s){s.dataset.zone='12449061',s.src='https://al5sm.com/tag.min.js'})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')))</script>` in `index.html` after `<head>`.
- Bumped asset versions and `sw.js` `APP_VERSION` to `"198"`.

## v197 — Monetag Multitag Ad Integration (Zones 322087 & 12448968)
- Added Monetag Multitag `<script src="https://quge5.com/88/tag.min.js" data-zone="322087" async data-cfasync="false"></script>` immediately after `<head>` in `index.html`.
- Updated `sw.js` with Monetag Multitag service worker config (`domain: "5gvci.com"`, `zoneId: 12448968`, guarded `importScripts`) and bumped `APP_VERSION` to `"197"`.

## v196 — Monetag Service Worker Verification (Zone 12448926)
- Added Monetag verification (`domain: "3nbf4.com"`, `zoneId: 12448926`, guarded `importScripts`) at the top of `sw.js` while preserving the atomic PWA precache service worker.

## v195 — Fixed IP Player Identity & Server-Authoritative Car Unlocks (No On-Screen Login/ID)
- Removed Google Sign-In and Guest login UI from `index.html` and `styles.css` (zero ID or login UI shown in-game), and removed `auth-config.js`.
- Updated `functions/api/analytics/session/start.js` & `functions/_lib/analytics.js` to assign a fixed deterministic `player_key` per client IP (`CF-Connecting-IP` hashed with `ANALYTICS_SALT`).
- Added `player_unlocks` table in D1 (`analytics/schema.sql`) and `GET /api/player/unlocks` (`functions/api/player/unlocks.js`) to store and serve car unlocks per fixed IP for future paid vehicles.

## v194 — Opening Screen Guest / Google Sign-In & Player ID Pill
- Added `#lux-auth-bar` on the opening screen (`#lux-main-menu`) displaying the player's persistent device ID (`ID: BH-XXXXXX · Saved`), `GUEST` option, and `GOOGLE SIGN IN` option.
- Added `GET /api/analytics/auth-config` (`functions/api/analytics/auth-config.js`) and wired `src/player_profile.js` + `src/analytics_client.js` for Google Identity Services login when `GOOGLE_CLIENT_ID` is configured.

## v193 — Private Owner Analytics Dashboard & Per-Player Device Saves
- Created Cloudflare D1 database `bharatdrive-analytics` (`1061bd39-db40-47ce-bd0b-403b425cc48b`), applied `analytics/schema.sql`, and bound `DB`, `ANALYTICS_SALT`, and `ANALYTICS_ADMIN_SECRET` on `raosahab-game`.
- Added separate private owner-only dashboard `admin.html` (`/admin.html`, gated by `ANALYTICS_ADMIN_SECRET`, zero links from game UI) displaying live online players (90s window), today's metrics, and 30-day history.
- Added `src/player_profile.js` to assign each player a unique persistent Player ID (`BH-XXXXXX`) and save progress (`odometerKm`, `topSpeedKmh`, `walletInr`, `selectedVehicle`, `totalPlaytimeSec`) locally on their device, wired with `src/analytics_client.js`.

## v192 — Routine HUD & Light Uniform Optimisation
- Cached `transferMode` button-group DOM updates in `src/ui.js` `updateHUD()` so 4WD mode buttons are only updated when `transferMode` changes.
- Guarded `sun.position` (`> 0.25 m` movement threshold) and `headSpot` light uniform writes (`color`/`intensity`/`distance`) in `src/renderer.js` `update()` to avoid redundant per-frame light dirtying.

## v191 — Scorpio S11 Tyre Lateral De-Tilt (Eliminate Baked-In Toe Wobble)
- Diagnosed a `1.4°` (`~1 cm` peak-to-peak) baked-in Y-axis toe tilt in `phys_wheel_lf_9` inside `scorpio_s11.glb`, which caused all four tyres to wobble side-to-side around the concentric 5-spoke alloys during rotation.
- Added least-squares axle de-tilting (`deTiltQ`) on `phys_wheel_lf_9` in `buildScorpioS11Model()` so both tyre and alloy spin perfectly true around the X axle with zero lateral or radial wobble.

## v190 — Scorpio S11 Smooth Concentric Wheel Rotation (Fix 2π Interpolation Jitter)
- Fixed `w.spinAngle` `% (Math.PI * 2)` wrap-around inside `stepSubstep()` in `src/physics.js`, which previously caused `M.lerp(w.prevSpinAngle, w.spinAngle, alpha)` to snap ~180° backwards every revolution and made the 5-spoke alloys wobble/bubble.
- Bounded `w.spinAngle` cleanly only before `w.prevSpinAngle` is captured in `stepFixed()`, keeping `renderSpinAngle` continuous and jitter-free across all speeds, braking, reverse, and steering.

## v189 — Frame Pacing & Shadow-Pass Smoothness Optimisation
- Fixed `sun.shadow.autoUpdate` mismatch (`false` to match `renderer.shadowMap.autoUpdate = false`) and throttled driving shadow-map refreshes to every 6 frames (`10 Hz`) to eliminate 3-frame GPU sawtooth micro-stutters.
- Hoisted `setEmissive` out of the 60 Hz `update()` loop and added dirty-checking to avoid redundant per-frame closure allocations and property writes.

## v188 — Scorpio S11 Chrome Steering Emblem, Scorpio-N Infotainment & Gloss Black Paint
- Restored Scorpio S11 steering-wheel emblem (`steerSet` + `vehicle_mesh`) with polished silver-chrome PBR material (`0xe6ecf4`, `metalness: 0.94`, `roughness: 0.14`, `envMapIntensity: 1.85`) visible under cockpit lighting.
- Installed Scorpio-N's working central radio/infotainment touchscreen (`ApexSim.ScorpioDisplays`, `parts.infoPlane`) fitted inside the S11 center dashboard bezel (`(-0.02588, 0.34123, -0.5536)`, `0.236 x 0.125 m`, `-0.0420 rad`) while preserving S11's original instrument cluster.
- Tuned Scorpio S11 black exterior paint (`scorpioS11DeepGlossBlack`: `0x101218`, `metalness: 0.62`, `roughness: 0.16`, `clearcoat: 1.0`, `clearcoatRoughness: 0.045`, `envMapIntensity: 1.65`) for deep glossy reflections on rear and side panels.

## v187 — Thar ROXX Pure Stealth Black & Crisp 4x4 Chrome Badge
- Removed `richBlackBoost` override (`0x222732`) on `buildTharRoxxModel` `stealthMat` so black paint (`#121419`) matches Scorpio-N's true Stealth Black (`metalness: 0.62`, `roughness: 0.18`, `clearcoat: 0.92`, `envMapIntensity: 1.25`).
- Enhanced `Text.002` (`4x4` / `THAR ROXX`) badge material (`0xf1f5f9` + subtle `0x28303d` emissive lift) so it remains clearly visible against pure black paint.

## v186 — Routine Per-Frame FPS & CPU Optimisation
- Fixed per-frame `camera.near` ping-pong (`0.07/0.15` vs `0.12/0.38`) in `src/renderer.js` that was triggering two redundant `camera.updateProjectionMatrix()` calls every frame.
- Added fast-path skip in `updateSkidAndSmoke()` when stationary (`speedMps < 0.25`) and tracked `smokePool.activeCount` to avoid idle particle loops and vector allocations.
- Replaced per-frame `document.body.classList` lookups in `src/ui.js` `updateHUD()` with direct `camMode.id` / `sim.spec.id` checks, and throttled `farGround`/`horizonRidge` position writes in `src/world_builder.js`.

## v185 — Lock Exact Baleno Needle Hub Positions
- Locked `balenoRpmPivot` `(0.23950, 0.05150, -0.59735)` and `balenoSpeedPivot` `(0.41450, 0.05200, -0.59752)` from Developer Studio tuning.

## v184 — Developer Studio Baleno Needle Sliders (X/Y per Needle)
- Added `RPM Left/Right (X)`, `RPM Up/Down (Y)`, `Speedo Left/Right (X)`, and `Speedo Up/Down (Y)` sliders inside Developer Studio (`#dev-studio-panel`) with live dial-plane Z tracking, `COPY VALUES`, and `RESET`.
- Allowed `#dev-studio-panel` to open in cockpit/FPP view (`left: 16px`) so both needles can be tuned directly while viewing the cluster.

## v183 — Baleno Exact Hub Center Alignment (Measured from Cockpit View)
- Aligned `balenoRpmPivot` `(0.23817, 0.05471, -0.59999)` and `balenoSpeedPivot` `(0.41463, 0.05414, -0.59980)` directly to the visual dial hub centers in cockpit view.

## v182 — Baleno Per-Gauge Zero & Sweep Calibration
- Calibrated exact zero angles and angular sweeps independently from `baleno_decals.jpg` + `Node 2 (speedometer)` 3D tick geometry:
  - **RPM (`0..8`)**: `rpmStartAng = 120°`, `rpmSweepRad = 233°` (`120°` at `0 RPM` → `-113°` at `8000 RPM`).
  - **Speedometer (`0..220 km/h`)**: `spdStartAng = 110.5°`, `spdSweepRad = 219°` (`110.5°` at `0 km/h` → `-108.5°` at `220 km/h`).
- Updated `src/renderer.js` to drive `rpmPivot` and `speedPivot` with their respective zero angles and sweeps.

## v181 — Baleno Exact Gauge Needle Alignment & Cluster Glass Depth
- Projected exact circular dial hub centers from `baleno_decals.jpg` onto `Node 2: speedometer` via barycentric UV→3D interpolation (`RPM`: `(0.24795, 0.05036, -0.59855)`, `Speedo`: `(0.41083, 0.04979, -0.59836)`), correcting the earlier `~2 cm` horizontal / `~1 cm` vertical offset.
- Seated both needles `+0.0015 m` along the dial normal (`renderOrder = 1`) directly on the gauge face and underneath the `vehicle_vehglass` cluster cover (`z ≈ -0.575`, `renderOrder = 3`), and sized needle length (`0.0435 m`) to match the `0.044–0.045 m` outer tick rings.

## v180 — Baleno Working 3D Gauge Needles & Chrome Steering Logo
- Added lightweight 3D factory-style RPM (`0..8`) and Speedometer (`0..220 km/h`) needles (`balenoNeedles`) positioned at exact `speedometer` dial centers (`0.22617` and `0.42771`, `-0.320 rad` tilt, `240°` clockwise sweep from `150°`), returning to `0` when engine is OFF.
- Restored polished silver-chrome Suzuki steering emblem (`steerSet` chrome material lift) so it gleams clearly in cockpit lighting.

## v175 — Baleno Precision Wheel Fitment & Wide Low-Profile Alloys
- Measured exact factory wheel-arch centers in `balenoda_hi.glb` (`front -1.1532 m`, `rear +1.3132 m`) and aligned `VEHICLES.maruti_baleno` (`wheelbase: 2.4664`, `frontWeightBias: 0.4676`, `trackFront: 1.445`, `trackRear: 1.455`, `radiusM: 0.313`, `widthM: 0.260`) with zero body/fender changes.
- Widened Baleno tyres (`1.10x` lateral, `0.95x` radial), remapped inner bead (`0.270..0.3295`) for low-profile sidewall, and scaled `s11_alloy_5spoke.glb` to `0.526 m` diameter × `0.220 m` width with mirror-chrome finish.

## v171 — Add Complete Maruti Suzuki Baleno
- Compressed `balenoda_hi.glb` (`29,196,284` bytes) to `assets/vehicles/maruti_baleno.glb.gz` (`13,847,287` bytes).
- Added `VEHICLES.maruti_baleno` in `src/vehicles.js` (`1.2L K12N` petrol, 5-Spd AMT `AUTO` default, FWD, `0.327 m` tyres, `2.515 m` wheelbase, RHD cockpit).
- Added `buildBalenoModel` in `src/vehicle_models.js` with 4 mounted wheels, steering wheel pivot, headlight/DRL/tail/brake/reverse/indicator lights, `blank_normal` purple-tint fix, solid ruby-red tail lens, illuminated original cluster, and `RAO 0001` front/rear plates.
- Registered Baleno in `src/ui.js` quick-select pills (`BALENO`) and Garage catalog.

## v168 — Automatic Reel Director (9:16 Portrait)
- Added `src/reel_director.js` (`ApexSim.ReelDirector`): lightweight automatic automotive cinematographer with 8 stationary shots (`Static Entrance`, `Front Hero`, `Grille Reveal`, `Interior Reveal`, `Wheel Close-Up`, `Side Profile`, `360° Orbit`, `Rear Reveal`) and 7 driving shots (`Side Tracking`, `Front Low-Angle`, `Rear Chase`, `Moving Wheel`, `Elevated Drone`, `Wide Establishing`, `Follow-Away`).
- Added automatic stationary/driving detection with speed hysteresis (`6.5 km/h` enter / `2.0 km/h` exit, `0.75 s` dwell), vehicle size scaling, interior visibility toggling, and collision avoidance.
- Added `#btn-reel` (desktop), `#mob-reel` (mobile), `#reel-overlay`, and `body.reel-active` 9:16 portrait canvas framing in `index.html`, `styles.css`, `src/renderer.js`, and `src/main.js`, restoring original camera/viewport on exit.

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
