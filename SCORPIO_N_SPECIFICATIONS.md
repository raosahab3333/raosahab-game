# Mahindra Scorpio-N Z8L ADAS Diesel 4WD Automatic — Specifications & Calibrated Parameters

This document distinguishes between **published real-world reference specifications** and **approximate engineering estimates** used in `src/vehicles.js` (`scorpio_n_z8l_4wd`).

---

## Published Reference Figures vs. Simulated Values

| Parameter | Real-World Reference | Simulated Value (`src/vehicles.js`) | Status |
| --- | --- | --- | --- |
| Variant & Paint | Scorpio-N Z8L Diesel 4WD AT (Stealth Black) | Stealth Black (`#121419`) + clearcoat | Exact target |
| Engine | 2.2L mHawk CRDi Turbo Diesel (`2,184 cc`, 4-cyl) | `torqueCurve` + boost calibrated for `2184 cc` diesel | Calibrated |
| Peak Power | ~175 PS (~128.6 kW) @ 3,500 rpm | `~175 PS` (`~127.6–129 kW`) @ ~3,500–3,700 rpm | Calibrated |
| Peak Torque | ~400 Nm @ 1,750–2,750 rpm | `~400 Nm` (`222.5 Nm base × 1.7975 turbo mult @ 1.45 bar`) | Calibrated |
| Transmission | 6-Speed Torque Converter Automatic (`6AT`) | 6-speed TC auto with `1.82:1` stall + lockup (`gears 3–6`) | Approximate ratios |
| 4WD System | 4XPLOR Shift-on-Fly (`2H / 4H / 4L`) + Terrain Modes | `2H` (RWD + MLD), `4H` (42/58 AWD + BLD), `4L` (`2.48:1`) | Approximate |
| Length × Width × Height | `4,662 × 1,917 × 1,857 mm` | `4.662 × 1.917 × 1.857 m` | Exact geometry |
| Wheelbase | `2,750 mm` | `2.750 m` | Exact geometry |
| Ground Clearance | `187 mm` | `0.187 m` (`rideHeightRefM`) | Exact geometry |
| Tires & Wheels | `255/60 R18` All-Terrain (`18"` diamond-cut alloy) | `radius = 0.3816 m`, `width = 0.255 m`, `all_terrain` compound | Exact outer size |
| Fuel Tank | `57 L` | `57 L` | Exact capacity |

---

## Explicitly Approximate / Estimated Simulation Parameters

Because detailed proprietary OEM subsystem maps are not publicly published, the following parameters in `src/vehicles.js` are realistic SUV engineering estimates:

- **Curb + Driver Mass & Inertia**: `massKg = 2050 kg` (within published ~1,825–2,070 kg spectrum across variants + driver), `inertia = { x: 820, y: 3750, z: 3920 } kg·m²`, static `53% / 47%` front/rear distribution, `cgHeight = 0.74 m`.
- **Track Width**: `1.610 m` front/rear (estimated from `1,917 mm` overall body width).
- **Aerodynamics**: `Cd = 0.41`, `frontalArea = 2.88 m²` (typical upright ladder-frame SUV values).
- **6AT Gear Ratios & Transfer Ratios**: `[-3.38, 4.17, 2.34, 1.52, 1.14, 0.87, 0.69]`, final drive `3.73:1`, `lowRangeRatio = 2.48:1`, `efficiency = 0.88`.
- **Double Wishbone Front / Penta-Link Coil Rear Suspension**:
  - Front: `54,000 N/m`, motion ratio `0.92`, `215 mm` travel, `3,800 / 1,950 N·s/m` slow/fast bump, `5,600 / 2,800 N·s/m` slow/fast rebound, `13,000 N/m` ARB.
  - Rear: `62,000 N/m`, motion ratio `0.90`, `235 mm` travel, `4,100 / 2,150 N·s/m` bump, `5,900 / 2,950 N·s/m` rebound, `9,500 N/m` ARB.
- **Brakes**: Ventilated discs front (`3,800 Nm` max torque) and rear (`2,650 Nm` max torque), `62%` front bias.
- **Pacejka Tire Coefficients**: `muXPeak = 1.02`, `muYPeak = 0.96` on dry asphalt for `all_terrain`, plus surface retention multipliers (`dirt: 1.08`, `gravel: 1.05`, `mud: 1.15`).
