# Development Roadmap (`BharatDrive 3D`)

## Completed Baseline (Milestone 1)

- Connected `~1.74 km × 1.32 km` Indian Open-World map (`Indian Village`, `Countryside`, `Expressway`, `Drag Strip`, `Suspension & Off-Road Facility`).
- Custom `120 Hz / 240 Hz` 6-DOF vehicle physics, Pacejka combined-slip tires with per-surface multipliers, 6AT torque converter, `2H / 4H / 4L`, and 4XPLOR terrain modes.
- Detailed `Mahindra Scorpio-N Z8L ADAS Diesel 4WD AT (Stealth Black)` exterior + 7-seat RHD cockpit.
- Full Main Menu, Map `[M]`, Scalable Graphics Presets (`Low/Medium/High/Ultra`), Telemetry, Setup Drawer, Procedural Audio, and 20-case Playwright test suite (`verify_sim.py`).

---

## Near-Term Next Vehicles (Using Existing `VEHICLES` & `VehicleModels.REGISTRY`)

1. **Mahindra Thar Roxx / 3-Door 4x4** — shorter wheelbase, live solid axles, higher articulation index for moguls and hill climbs.
2. **Maruti Suzuki Swift / Baleno** — compact FWD manual hatchback (`gearboxMode: "sequential"` + existing manual friction-clutch path in `src/drivetrain.js`) for narrow village lanes.
3. **Tata Harrier / Safari or Performance Sedan** — additional FWD/RWD/AWD comparison benchmarks on Expressway & Drag Strip.

---

## Future Simulation & Environment Enhancements

- **Interactive Traffic & Rural Life**: Waypoint-following autos, motorcycles, tractors, and highway traffic with horn response (`[H]`).
- **Dynamic Weather & Time of Day**: Dusk/night driving mode utilizing the existing `SpotLight` headlight beams, monsoon wet-asphalt friction reduction, and puddle splash particles.
- **ADAS Simulation Features**: Optional Forward Collision Warning / AEB toggle leveraging `Track.COLLIDERS` raycasts for the Z8L ADAS badge.
- **Replay & Ghost Telemetry**: Record `sim.traceBuffer` runs on the Drag Strip and replay ghost runs cleanly.
- **Dedicated Sound Samples & Asset Pipeline**: Optional hybrid procedural + Web Audio impulse responses for richer cabin resonance and exterior exhaust notes.
