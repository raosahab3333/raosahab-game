# 🏎️ RaoSahab Game — BharatDrive 3D

**Play now:** [https://raosahab3333.github.io/raosahab-game/](https://raosahab3333.github.io/raosahab-game/)

A browser-based 3D open-world Indian driving and vehicle-physics simulator built with **Three.js r147**, featuring custom 120 Hz / 240 Hz fixed-timestep 6-DOF vehicle physics, Pacejka combined-slip tire dynamics, procedural Web Audio engine sounds, and Indian radio streaming.

**No download, no install, no login required.** Works on desktop and mobile browsers.

---

## 🎮 Features

- **5 Connected Indian Proving Ground Zones** (~1.74 km × 1.32 km world)
  - Indian Village (Kisanpur) — rural lanes, chowk, canal bridge, speed breakers
  - Countryside Road Network — paved, broken-asphalt, concrete, and dirt connectors
  - Modern Indian Expressway — 682 m dual-carriageway with toll plazas and FASTag
  - Drag Strip — 620 m timed acceleration track with live performance timing
  - Off-Road Testing Facility — moguls, hill climbs, mud, gravel, side-slope pad

- **Vehicles**
  - Mahindra Scorpio-N Z8L ADAS Diesel 4WD (2.2L mHawk, 175 PS, 400 Nm)
  - Land Rover Defender 110 (twin-turbo V8 OCTA + I6 Diesel variants)

- **Detailed Vehicle Systems**
  - 6-speed torque-converter automatic + sequential manual
  - 2H / 4H / 4L transfer case with terrain modes
  - ABS, TCS, ESC electronic stability aids
  - Full differential lock controls (front, center, rear)
  - Detailed cockpit with live instrument cluster and infotainment
  - Vehicle Workshop with 60+ tuning parameters
  - Indian Radio with real streaming stations

## 🕹️ Controls

| Key | Action |
| --- | --- |
| `W` / `↑` | Throttle |
| `S` / `↓` | Brake |
| `A` / `D` or `←` / `→` | Steer |
| `Space` | Handbrake |
| `C` | Cycle Camera (Chase, Close, Bonnet, Cockpit, Orbit) |
| `Z` / `X` | Shift Up / Down |
| `1` / `2` / `3` | Transfer Case (2H / 4H / 4L) |
| `T` | Vehicle Workshop |
| `M` | Full Navigation Map |
| `I` | Engine Start / Stop |
| `L` | Headlights |
| `H` | Horn |
| `P` | Pause |
| `R` | Reset Vehicle |
| `Esc` | Main Menu & Settings |
| `Tab` | Telemetry Panel |

Xbox / standard HTML5 Gamepad also supported.

## 🏗️ Local Development

```bash
python serve.py
```

Opens `http://127.0.0.1:8088/` in your default browser. No build step required.

## 📐 Architecture

Pure static HTML/JS/CSS with Three.js r147. No build system, no bundler, no Node.js dependency.

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — Module layout, execution loop, rendering
- [`MAP_DESIGN.md`](./MAP_DESIGN.md) — World coordinate system and regions
- [`PHYSICS_DESIGN.md`](./PHYSICS_DESIGN.md) — 120 Hz / 240 Hz solver, Pacejka tires, drivetrain
- [`VEHICLE_SYSTEM.md`](./VEHICLE_SYSTEM.md) — Vehicle definition and extension guide
- [`SCORPIO_N_SPECIFICATIONS.md`](./SCORPIO_N_SPECIFICATIONS.md) — Scorpio-N Z8L parameters

## 📄 License

All rights reserved.
