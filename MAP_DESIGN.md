# Map Design (`src/track.js` & `src/world_builder.js`)

## Coordinate System & World Scale

- **Physics Coordinates (`Iso`)**: `+X` East, `+Y` North, `+Z` Up (meters).
- **World Bounds (`WORLD_BOUNDS`)**:
  - `X`: `-850 m` to `+3,560 m` (`4,410 m` East–West)
  - `Y`: `-780 m` to `+1,050 m` (`1,830 m` North–South)
  - Distant 360° horizon ridge centered around the corridor (`radX = 2,850 m`, `radZ = 1,650 m`).

---

## Five Connected Regions

All five regions are physically joined via `ROAD_SEGMENTS` and `sampleExpressway` so the player can drive between every location without loading screens, plus fast-travel via `SPAWN_ZONES` or clicking anywhere on the Full Map `[M]`.

| Region | Spawn Coordinate `(x, y)` | Surface Types | Purpose |
| --- | --- | --- | --- |
| 1. **Indian Village (Kisanpur)** | `(-225, 0)` | Asphalt, Concrete, Broken Asphalt, Dirt | Urban/rural western UP village driving |
| 2. **Countryside Crossroads** | `(-20, 0)` | Asphalt, Concrete Bridge, Dirt | Road hub + irrigation canal (`x = -140`) |
| 3. **Modern Indian Expressway** | `(205, -6)` | Divided Asphalt, Concrete Median, Gravel Shoulder | High-speed stability, curves, Vmax (~682 m span `x=195..875`) |
| 4. **Drag Strip** | `(205, 414)` | Smooth High-Grip Asphalt | 620 m acceleration/braking test strip (`x=190..810`) |
| 5. **Suspension & Off-Road Facility** | `(205, -320)` | Asphalt, Broken Asphalt, Dirt, Gravel, Mud, Grass | Speed breakers, potholes, moguls, surface lane, 12–35% hills, 20° side slope |

---

## 1. Indian Village (Kisanpur) Details

- **Road Network**: Main East–West village spine (`village_main_1`, `village_main_2`), North–South chowk intersection (`(-360, 0)` concrete plaza), North/South concrete residential lanes (`y = ±100`), cross streets (`x = -280, -460`), and perimeter dirt agricultural paths (`ag_dirt_*`).
- **23 Distinct 3D Buildings with AABB `COLLIDERS` (`VILLAGE_BUILDINGS`)**:
  - **5 Detailed Shops**: *Shree Ram Kirana Store*, *Bhole Chai Tapri*, *Kisan General Store*, *Raju Bike & Tyre Repair*, and *Khad-Beej Bhandar* — featuring fascia signage (`makeSignTexture`), counters, awnings, roll-up shutters, benches/containers, and rooftop tanks.
  - **18 Houses (`h01`–`h18`)**: Varied 1- and 2-story structures in realistic Indian rural palettes (terracotta red brick `#a84a38`/`#9c4434`, faded cream `#ece6d8`, off-white, pale yellow, grey concrete, faded blue, faded green), flat RCC roof parapets, rooftop water tanks, balconies, window grills, outdoor staircases, courtyard boundary walls, and occasional solar panels.
- **Village Hazards & Flora**:
  - 3 physical sinusoidal speed breakers at `x = -270, -405, -530` (`h = 0.11 m`).
  - 3 physical potholes (`VILLAGE_POTHOLES`, depths `0.055 – 0.065 m`).
  - Utility poles with catenary overhead wires, village hand pumps, sugarcane/wheat field plots, and varied instanced Neem & Peepal trees.

---

## 2. Countryside & Irrigation Canal

- North–South **irrigation canal** at `x = -140` (`y ∈ [-300, 300]`) with muddy channel bank (`depth = -0.85 m`), water plane, concrete arched main bridge (`z = +0.65 m` at `y = 0`), and concrete dirt-road culverts at `y = ±165`.
- Two-way asphalt connector arteries (`conn_ne_1/2`, `conn_se_1/2`, `conn_exp_drag`) tie Countryside directly to the Drag Strip, Expressway, and Suspension Facility.

---

## 3. Modern Indian Expressway (~6.88 km / 10.1× Expansion)

- Extended seamlessly from the original `680.7 m` opening corridor (`x = 195 → 875`) to **`6,882.2 m`** (`10.11×` original length) via `EXPRESSWAY_PTS`.
- **Layout & Features**:
  - **Eastbound High-Speed Straight + Km 2 Flyover Overpass**: `~1.6 km` straight rising cleanly to a `+7.4 m` elevated concrete flyover deck at `x = 1,750` supported by bridge piers and parapets over the `exp_underpass` rural cross-road (`z = 0`), with diamond entry/exit interchange ramps (`exp_ramp_*`) and flanking service roads (`service_south`, `service_north`).
  - **Grand East Sweep & Westbound Express Corridor**: `R ~ 440 m` wide east curve around `x = 3,415` leading into a undulating `~2.7 km` westbound highway parallel to the northern horizon (`y ≈ 860–910 m`, `450+ m` north of the Drag Strip) and reconnecting seamlessly to the Countryside hub via `conn_exp_west_1/2`.
  - **Road Furniture**: Instanced white dashed lane markings, directional lane arrows, reflective yellow road studs, continuous W-beam metallic crash barriers (pitched along flyover grades), central median shrubs, `KM 0`–`KM 6` markers, highway light poles, and 4 overhead gantry signboards.

---

## 4. Drag Strip

- Flat `620 m × 32 m` (`x ∈ [190, 810]`, `y ∈ [398, 430]`) twin-lane asphalt runway with staging apron, start gantry, `100 m` / `200 m` / `400 m` distance signs, run-off braking zone, and AABB collider timing tower (`(255..270, 432..444)`).

---

## 5. Suspension & Off-Road Testing Facility (`x ∈ [175, 660], y ∈ [-700, -295]`)

1. **Speed Breakers Lane (`y = -320`)**: Four physical profiles at `x = 245, 295, 350, 405` (`85 mm` small, `130 mm` medium, `185 mm` tall, `120 mm` sharp rubber rumble).
2. **Pothole Lane (`y = -370`)**: `broken_asphalt` with 7 staggered sunken cavities (`SUSP_POTHOLES`, radii `0.85–1.10 m`, depths `75–105 mm`).
3. **Articulation Track (`y = -425`)**: Alternating left/right sinusoidal moguls and deep wheel-drop troughs (`+230 mm` crest to `-170 mm` trough, `9.2 m` wavelength).
4. **Surface Comparison Lane (`y = -485`)**: Corrugated washboard dirt (`x < 310`), loose gravel (`310..430`), and deeply rutted mud (`x ≥ 430`, `-90 mm` longitudinal ruts).
5. **Hill-Climbing Lanes (`y = -556..-534` & `y = -604..-580`)**:
   - North lane: ~13% gravel approach to `10.5 m` plateau + ~21–25% dirt climb to `22.0 m` peak.
   - South lane: ~35% peak-grade gravel climb (`+14 m` rise over `55 m` S-curve) designed for `2H` vs `4H` vs `4L` traction comparison.
6. **Side-Slope Tilt Pad (`y = -664..-636`, `x = 250..500`)**: Smoothly ramped ~20° (`0.36` tan slope) cross-slope dirt bank for body-roll and lateral stability/rollover tests.

---

## Surface Physics Table (`SURFACES` in `src/track.js`)

| Surface | Peak Friction Scale (`mu`) | Rolling Resistance Mult | Roughness Amp (m) |
| --- | --- | --- | --- |
| `asphalt` | `1.02` | `1.00` | `0.001` |
| `concrete` | `0.96` | `1.05` | `0.002` |
| `broken_asphalt` | `0.86` | `1.45` | `0.008` |
| `dirt` | `0.72` | `2.35` | `0.012` |
| `gravel` | `0.65` | `2.75` | `0.016` |
| `grass` | `0.60` | `3.10` | `0.014` |
| `mud` | `0.44` | `4.40` | `0.020` |

Note: Visual grass terrain mesh is intentionally recessed by `-0.25 m` under road ribbons in `src/world_builder.js` so coarse terrain triangles never Z-fight or clip through road surfaces.
