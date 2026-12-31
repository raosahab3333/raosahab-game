(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const M = ApexSim.Math;

  // Surface friction & rolling drag database (affects actual Pacejka tire physics!)
  const SURFACES = {
    asphalt: { mu: 1.00, rollingMult: 1.0, roughnessAmp: 0.001 },
    wet_asphalt: { mu: 0.72, rollingMult: 1.25, roughnessAmp: 0.0012 },
    concrete: { mu: 0.96, rollingMult: 1.05, roughnessAmp: 0.0015 },
    broken_asphalt: { mu: 0.86, rollingMult: 1.45, roughnessAmp: 0.008 },
    dirt: { mu: 0.72, rollingMult: 2.35, roughnessAmp: 0.012 },
    gravel: { mu: 0.65, rollingMult: 2.75, roughnessAmp: 0.016 },
    grass: { mu: 0.60, rollingMult: 3.10, roughnessAmp: 0.014 },
    mud: { mu: 0.44, rollingMult: 4.40, roughnessAmp: 0.020 },
  };

  function segProj(x, y, ax, ay, bx, by) {
    const abx = bx - ax;
    const aby = by - ay;
    const len2 = abx * abx + aby * aby || 1e-9;
    const t = M.clamp(((x - ax) * abx + (y - ay) * aby) / len2, 0, 1);
    const px = ax + abx * t;
    const py = ay + aby * t;
    const dx = x - px;
    const dy = y - py;
    const len = Math.sqrt(len2);
    const nx = -aby / len;
    const ny = abx / len;
    return {
      dist: Math.hypot(dx, dy),
      signedLat: dx * nx + dy * ny,
      t,
      px,
      py,
    };
  }

  // ==================== GENUINELY DRIVABLE ~55.04 KM 8-LANE DIVIDED EXPRESSWAY ====================
  // Starting House (-68, 0) -> Private Access Road -> Km 0 Entrance (0, 0)
  // Milestones along arc distance s (metres):
  //   Km 0.0  (0 m)     : Expressway Entrance connected directly from Home Driveway
  //   Km 5-8  (5k-8k m) : Fenced agricultural fields & countryside corridor
  //   Km 10   (10000 m) : Large green destination signboard gantry
  //   Km 12   (12000 m) : Emergency stopping bay + SOS pillar
  //   Km 18   (18000 m) : Toll Plaza 1 (12 toll lanes across both 4-lane carriageways)
  //   Km 25   (25000 m) : Impressive Grade-Separated Flyover Overpass (+8.2m) & Cross-Road Underpass
  //   Km 30   (30000 m) : Highway Oasis Rest Area, Parking, Food Plaza, Toilets & Fuel Station
  //   Km 38   (38000 m) : Toll Plaza 2 (Distinct modern cable-arch design, 12 toll lanes)
  //   Km 45   (45000 m) : Long open high-speed cruising straight (Km 43-49)
  //   Km 50   (50000 m) : Highway exit interchange & service road loop
  //   Km 55   (55040 m) : Expressway endpoint & safe turnaround U-turn loop

  const TARGET_EXP_KM = 55.04;
  const STEP_M = 40;
  const NUM_STEPS = Math.round((TARGET_EXP_KM * 1000) / STEP_M); // 1376 steps -> 55,040 m

  function computeCurvatureAtS(s) {
    // Keep house entrance, landmarks, toll plazas, flyover, rest area, Km 45 high-speed straight & turnaround level/straight
    if (s < 1600) return 0;
    if (s > 9400 && s < 10600) return 0;   // Km 10 destination corridor
    if (s > 11600 && s < 12400) return 0;  // Km 12 emergency bay
    if (s > 17400 && s < 18600) return 0;  // Km 18 Toll Plaza 1
    if (s > 24200 && s < 25800) return 0;  // Km 25 Flyover
    if (s > 29400 && s < 30600) return 0;  // Km 30 Rest Area
    if (s > 37400 && s < 38600) return 0;  // Km 38 Toll Plaza 2
    if (s > 42800 && s < 49200) return 0;  // Km 45 high-speed cruising corridor
    if (s > 49200 && s < 50600) return 0;  // Km 50 Exit
    if (s > 53800) return 0;               // Km 55 Approach & Turnaround

    // Gentle high-speed expressway curves (R >= 2,200 m -> ~0.07g lateral at 150 km/h)
    let k = 0;
    if (s >= 1800 && s < 4600) k = 0.00020 * Math.sin(((s - 1800) / 2800) * Math.PI);
    else if (s >= 6000 && s < 9000) k = -0.00022 * Math.sin(((s - 6000) / 3000) * Math.PI);
    else if (s >= 13000 && s < 16800) k = 0.00018 * Math.sin(((s - 13000) / 3800) * Math.PI);
    else if (s >= 19800 && s < 23600) k = -0.00020 * Math.sin(((s - 19800) / 3800) * Math.PI);
    else if (s >= 26400 && s < 28800) k = 0.00022 * Math.sin(((s - 26400) / 2400) * Math.PI);
    else if (s >= 32000 && s < 36400) k = -0.00018 * Math.sin(((s - 32000) / 4400) * Math.PI);
    else if (s >= 39400 && s < 42400) k = 0.00016 * Math.sin(((s - 39400) / 3000) * Math.PI);
    else if (s >= 51000 && s < 53400) k = -0.00012 * Math.sin(((s - 51000) / 2400) * Math.PI);
    return k;
  }

  function computeElevationAtS(s) {
    if (s < 400) return 0; // Perfectly level house -> Km 0 entrance transition
    if (s >= 17400 && s <= 18600) return 0; // Level Toll Plaza 1
    if (s >= 24720 && s <= 25280) {
      // Km 25 Flyover Overpass (+8.2m deck clearance over cross-highway)
      if (s < 24940) return 8.2 * M.smoothstep(24720, 24940, s);
      if (s <= 25060) return 8.2;
      return 8.2 * (1 - M.smoothstep(25060, 25280, s));
    }
    if (s >= 29450 && s <= 30550) return 0; // Level Rest Area
    if (s >= 37400 && s <= 38600) return 0; // Level Toll Plaza 2
    if (s >= 54600) return 0;               // Level Km 55 Turnaround

    // Gentle rolling highway terrain that flattens smoothly at every landmark & Km 45 straight
    const flatFade = Math.min(
      1,
      s < 900 ? M.smoothstep(400, 900, s) : 1,
      Math.abs(s - 18000) < 950 ? M.smoothstep(550, 950, Math.abs(s - 18000)) : 1,
      Math.abs(s - 25000) < 680 ? M.smoothstep(280, 680, Math.abs(s - 25000)) : 1,
      Math.abs(s - 30000) < 950 ? M.smoothstep(550, 950, Math.abs(s - 30000)) : 1,
      Math.abs(s - 38000) < 950 ? M.smoothstep(550, 950, Math.abs(s - 38000)) : 1,
      (s > 43200 && s < 48800) ? 0.25 : 1,
      s > 54000 ? 1 - M.smoothstep(54000, 54600, s) : 1
    );
    return flatFade * (2.4 * Math.sin(s * 0.00068) + 1.0 * Math.sin(s * 0.0017));
  }

  const EXPRESSWAY_PTS = [];
  let curX = 0;
  let curY = 0;
  let curYaw = 0;

  EXPRESSWAY_PTS.push({ x: curX, y: curY, z: 0, yaw: 0, s: 0 });
  for (let i = 1; i <= NUM_STEPS; i++) {
    const sMid = (i - 0.5) * STEP_M;
    const sEnd = i * STEP_M;
    curYaw += computeCurvatureAtS(sMid) * STEP_M;
    const zNext = computeElevationAtS(sEnd);
    const zPrev = EXPRESSWAY_PTS[i - 1].z;
    const dz = zNext - zPrev;
    const horizStep = Math.sqrt(Math.max(1, STEP_M * STEP_M - dz * dz));
    curX += Math.cos(curYaw) * horizStep;
    curY += Math.sin(curYaw) * horizStep;
    EXPRESSWAY_PTS.push({ x: curX, y: curY, z: zNext, yaw: curYaw, s: sEnd });
  }

  const EXPRESSWAY_SEGS = [];
  let _expTotalLen = 0;
  for (let i = 0; i < EXPRESSWAY_PTS.length - 1; i++) {
    const a = EXPRESSWAY_PTS[i];
    const b = EXPRESSWAY_PTS[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;
    const segLen = Math.hypot(dx, dy, dz);
    const horizLen = Math.hypot(dx, dy) || 1;
    const nx = -dy / horizLen;
    const ny = dx / horizLen;
    EXPRESSWAY_SEGS.push({
      idx: i,
      a,
      b,
      nx,
      ny,
      yaw: Math.atan2(dy, dx),
      sStart: _expTotalLen,
      sEnd: _expTotalLen + segLen,
      minX: Math.min(a.x, b.x) - 115,
      maxX: Math.max(a.x, b.x) + 115,
      minY: Math.min(a.y, b.y) - 115,
      maxY: Math.max(a.y, b.y) + 115,
    });
    _expTotalLen += segLen;
  }
  const EXPRESSWAY_LENGTH_M = _expTotalLen; // 55,040 m (55.04 km)

  function getPointAtS(targetS, out) {
    const sClamped = M.clamp(targetS, 0, EXPRESSWAY_LENGTH_M);
    const i = M.clamp(Math.floor(sClamped / STEP_M), 0, EXPRESSWAY_SEGS.length - 1);
    const seg = EXPRESSWAY_SEGS[i];
    const f = M.clamp((sClamped - seg.sStart) / Math.max(1e-6, seg.sEnd - seg.sStart), 0, 1);
    const res = out || {};
    res.x = M.lerp(seg.a.x, seg.b.x, f);
    res.y = M.lerp(seg.a.y, seg.b.y, f);
    res.z = M.lerp(seg.a.z, seg.b.z, f);
    res.nx = seg.nx;
    res.ny = seg.ny;
    res.tx = seg.ny;
    res.ty = -seg.nx;
    res.yaw = seg.yaw;
    res.s = sClamped;
    return res;
  }

  // O(1) Spatial Hash Grid for fast 55 km road lookup
  const EXP_CELL = 250;
  const EXP_GRID = new Map();
  function expCellKey(cx, cy) {
    return (cx + 4096) * 8192 + (cy + 4096);
  }
  for (let i = 0; i < EXPRESSWAY_SEGS.length; i++) {
    const seg = EXPRESSWAY_SEGS[i];
    const cx0 = Math.floor(seg.minX / EXP_CELL);
    const cx1 = Math.floor(seg.maxX / EXP_CELL);
    const cy0 = Math.floor(seg.minY / EXP_CELL);
    const cy1 = Math.floor(seg.maxY / EXP_CELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cy = cy0; cy <= cy1; cy++) {
        const key = expCellKey(cx, cy);
        let arr = EXP_GRID.get(key);
        if (!arr) {
          arr = [];
          EXP_GRID.set(key, arr);
        }
        arr.push(i);
      }
    }
  }

  // Expressway Dynamic Carriageway & Shoulder Half-Widths along s
  // Each carriageway is 4 x 3.45m lanes = 13.8m width starting outside 1.75m median -> road edge +/-15.55m, shoulder +/-19.05m
  function getExpresswayProfileAtS(s) {
    let leftRoad = 15.55;
    let rightRoad = 15.55;
    let leftShoulder = 19.05;
    let rightShoulder = 19.05;
    let extraTag = null;

    // Km 12 Emergency Stopping Bay
    const d12 = Math.abs(s - 12000);
    if (d12 < 95) {
      const f = 1 - M.smoothstep(55, 95, d12);
      leftRoad += 4.8 * f;
      rightRoad += 4.8 * f;
      leftShoulder += 5.5 * f;
      rightShoulder += 5.5 * f;
      extraTag = "emergency_bay";
    }

    // Km 2 Milak Madhwa Village Exit deceleration taper (Left side)
    if (s >= 1940 && s <= 2035) {
      const f = s < 1995 ? M.smoothstep(1940, 1995, s) : (1 - M.smoothstep(2005, 2035, s));
      leftRoad += 4.2 * f;
      leftShoulder += 4.5 * f;
      if (!extraTag) extraTag = "madhwa_exit";
    }

    // Km 18 Toll Plaza 1 & Km 38 Toll Plaza 2 (clean flare to 34.75m for 6 lanes each side)
    const d18 = Math.abs(s - 18000);
    const d38 = Math.abs(s - 38000);
    const dPlaza = Math.min(d18, d38);
    if (dPlaza < 155) {
      const f = 1 - M.smoothstep(48, 155, dPlaza);
      leftRoad += 19.2 * f;
      rightRoad += 19.2 * f;
      leftShoulder += 21.0 * f;
      rightShoulder += 21.0 * f;
      extraTag = d18 < d38 ? "toll_1" : "toll_2";
    }

    // Km 30 Rest Area & Functional Fuel Station
    const d30 = Math.abs(s - 30000);
    if (d30 < 210) {
      const f = 1 - M.smoothstep(95, 210, d30);
      rightRoad += 46.0 * f;
      rightShoulder += 49.0 * f;
      leftRoad += 26.0 * f;
      leftShoulder += 29.0 * f;
      extraTag = "rest_area";
    }

    // Km 55 Turnaround End Plaza
    if (s > EXPRESSWAY_LENGTH_M - 160) {
      const f = M.smoothstep(EXPRESSWAY_LENGTH_M - 160, EXPRESSWAY_LENGTH_M - 30, s);
      leftRoad += 14.0 * f;
      rightRoad += 14.0 * f;
      leftShoulder += 16.0 * f;
      rightShoulder += 16.0 * f;
      extraTag = "turnaround";
    }

    return { leftRoad, rightRoad, leftShoulder, rightShoulder, extraTag };
  }

  // Median divider openings (House entrance merge at Km 0, Km 2 Milak Madhwa Exit, Km 30 U-turns, Km 55 Turnaround mouth)
  function isMedianOpenAtS(s) {
    return (
      s < 32 ||
      Math.abs(s - 2000) < 18 ||
      Math.abs(s - 29830) < 16 ||
      Math.abs(s - 30170) < 16 ||
      s > EXPRESSWAY_LENGTH_M - 34
    );
  }

  // Left-side commercial developments (strictly on driver's LEFT: +sp.nx, +sp.ny)
  const LEFT_COMMERCIAL_PLOTS = [
    // Km 0.7 - Km 1.5 Entry Stretch
    { s: 720, id: "chaayos", latOff: 15 },
    { s: 860, id: "haldiram", latOff: 16 },
    { s: 1380, id: "amul", latOff: 15 },
    { s: 1520, id: "indianoil", latOff: 17 },
    // ~3 km Cluster
    { s: 2940, id: "mcdonalds", latOff: 16 },
    { s: 3060, id: "indianoil", latOff: 17 },
    { s: 3180, id: "dhaba", latOff: 16 },
    { s: 3290, id: "jio", latOff: 15 },
    { s: 3420, id: "apollo", latOff: 15 },
    // ~4.5 km Indian Hub
    { s: 4450, id: "bikanervala", latOff: 16 },
    { s: 4590, id: "mahindra", latOff: 17 },
    { s: 4730, id: "dmart", latOff: 17 },
    // ~6 km Cluster
    { s: 5890, id: "bpcl", latOff: 17 },
    { s: 6020, id: "kfc", latOff: 16 },
    { s: 6150, id: "dominos", latOff: 15 },
    { s: 6275, id: "tyre", latOff: 16 },
    // ~7-9 km Stretch
    { s: 7100, id: "haldiram", latOff: 16 },
    { s: 7240, id: "tatamotors", latOff: 17 },
    { s: 7930, id: "burgerking", latOff: 16 },
    { s: 8060, id: "subway", latOff: 15 },
    { s: 8190, id: "jiobp", latOff: 17 },
    { s: 8320, id: "reliancesmart", latOff: 17 },
    // Km 10 - Km 17 Stretch
    { s: 9400, id: "chaayos", latOff: 15 },
    { s: 9540, id: "dhaba", latOff: 16 },
    { s: 10450, id: "dhaba", latOff: 16 },
    { s: 11400, id: "amul", latOff: 15 },
    { s: 11540, id: "bikanervala", latOff: 16 },
    { s: 13200, id: "hpcl", latOff: 17 },
    { s: 13340, id: "motel", latOff: 17 },
    { s: 14600, id: "dmart", latOff: 17 },
    { s: 14740, id: "apollo", latOff: 15 },
    { s: 15800, id: "cng", latOff: 16 },
    { s: 16400, id: "agri", latOff: 18 },
    { s: 17200, id: "haldiram", latOff: 16 },
    // Km 19 - Km 24 Stretch
    { s: 19200, id: "mahindra", latOff: 17 },
    { s: 19350, id: "chaayos", latOff: 15 },
    { s: 20400, id: "mcdonalds", latOff: 16 },
    { s: 20530, id: "reliance", latOff: 17 },
    { s: 21500, id: "bikanervala", latOff: 16 },
    { s: 22600, id: "truckrest", latOff: 19 },
    { s: 23700, id: "amul", latOff: 15 },
    // Km 26 - Km 37 Stretch
    { s: 26850, id: "kfc", latOff: 16 },
    { s: 26980, id: "indianoil", latOff: 17 },
    { s: 27110, id: "dominos", latOff: 15 },
    { s: 28400, id: "tatamotors", latOff: 17 },
    { s: 28540, id: "haldiram", latOff: 16 },
    { s: 30100, id: "dmart", latOff: 17 },
    { s: 30240, id: "apollo", latOff: 15 },
    { s: 32400, id: "dhaba", latOff: 16 },
    { s: 32540, id: "chaayos", latOff: 15 },
    { s: 34800, id: "bpcl", latOff: 17 },
    { s: 34940, id: "burgerking", latOff: 16 },
    { s: 36300, id: "bikanervala", latOff: 16 },
    // Km 39 - Km 49 Stretch
    { s: 39400, id: "mahindra", latOff: 17 },
    { s: 40600, id: "jiobp", latOff: 17 },
    { s: 40740, id: "motel", latOff: 17 },
    { s: 41900, id: "haldiram", latOff: 16 },
    { s: 43200, id: "agri", latOff: 18 },
    { s: 44500, id: "tatamotors", latOff: 17 },
    { s: 45800, id: "hpcl", latOff: 17 },
    { s: 45930, id: "subway", latOff: 15 },
    { s: 46060, id: "tyre", latOff: 16 },
    { s: 47500, id: "dmart", latOff: 17 },
    { s: 47640, id: "amul", latOff: 15 },
    // Km 51 - Km 54 Stretch
    { s: 51100, id: "bikanervala", latOff: 16 },
    { s: 52100, id: "truckrest", latOff: 19 },
    { s: 52260, id: "indianoil", latOff: 17 },
    { s: 53400, id: "haldiram", latOff: 16 },
    { s: 53540, id: "apollo", latOff: 15 },
  ];

  function isLeftCommercialOpen(s, pad = 32) {
    for (let i = 0; i < LEFT_COMMERCIAL_PLOTS.length; i++) {
      if (Math.abs(s - LEFT_COMMERCIAL_PLOTS[i].s) <= pad) return true;
    }
    return false;
  }

  // Outer shoulder guardrail openings (House driveway junction, Km 2 Milak Madhwa Left Exit, Left Commercial Forecourts, Km 25 Flyover ramps, Km 50 Exit/Entry ramps)
  function isExpresswayRailOpen(s, sideSign) {
    if (s < 28) return true; // Connects house driveway apron cleanly into Km 0
    if (sideSign > 0 && isLeftCommercialOpen(s, 32)) return true; // Open entry/exit to left-side shops & fuel stations
    if (sideSign > 0 && s >= 1975 && s <= 2030) return true; // Km 2 Milak Madhwa Left Exit
    if (sideSign > 0 && s >= 3904 && s <= 3960) return true; // Km 4 Bharat Farmhouse Welcome Gate
    if (sideSign < 0 && ((s >= 24690 && s <= 24770) || (s >= 25230 && s <= 25310))) return true; // Km 25 Flyover ramps
    if (sideSign < 0 && ((s >= 49810 && s <= 49870) || (s >= 50130 && s <= 50190))) return true; // Km 50 Exit/Entry ramps
    return false;
  }

  // ==================== TWO DISTINCT TOLL PLAZAS (KM 18 & KM 38) ====================
  function buildTollLaneSpecs() {
    const lanes = [];
    const pitch = 5.4;
    const startOffset = 4.7;
    for (const dir of ["east", "west"]) {
      const sign = dir === "east" ? -1 : 1;
      for (let i = 0; i < 6; i++) {
        lanes.push({
          laneIdx: lanes.length,
          dir,
          sign,
          localIdx: i,
          latCenter: sign * (startOffset + i * pitch),
          halfWidth: 2.1,
          kind: i < 4 ? "fastag" : "manual",
          label: i < 4 ? `FASTag ${i + 1}` : `CASH ${i - 3}`,
        });
      }
    }
    const islands = [];
    for (const sign of [-1, 1]) {
      for (let k = 0; k <= 6; k++) {
        islands.push({
          latCenter: sign * (2.0 + k * pitch),
          halfLat: 0.58,
          halfS: 6.0,
        });
      }
    }
    return { lanes, islands };
  }
  const SHARED_TOLL_GEOM = buildTollLaneSpecs();

  const TOLL_PLAZAS = [
    (() => {
      const s = 18000;
      const pt = getPointAtS(s);
      return {
        id: "plaza_1",
        name: "Km 18 Toll Plaza (Ganga Gate)",
        shortName: "Toll Plaza 1",
        sCenter: s,
        kmLabel: "18.0 km",
        style: "nhai_cantilever",
        pt,
        lanes: SHARED_TOLL_GEOM.lanes,
        islands: SHARED_TOLL_GEOM.islands,
      };
    })(),
    (() => {
      const s = 38000;
      const pt = getPointAtS(s);
      return {
        id: "plaza_2",
        name: "Km 38 Toll Plaza (Yamuna Arch)",
        shortName: "Toll Plaza 2",
        sCenter: s,
        kmLabel: "38.0 km",
        style: "modern_cable_arch",
        pt,
        lanes: SHARED_TOLL_GEOM.lanes,
        islands: SHARED_TOLL_GEOM.islands,
      };
    })(),
  ];

  // ==================== HOUSE COMPOUND + REST AREA + FLYOVER + TURNAROUND ====================
  const HOUSE_COMPOUND = {
    centerX: -68,
    centerY: 0,
    yardBounds: { minX: -96, maxX: -32, minY: -15.5, maxY: 10 },
    houseBox: { cx: -86, cy: 15.5, w: 18, d: 22, h: 8.6 },
    wallBounds: { minX: -102, maxX: -32, minY: -24, maxY: 28 },
    gateX: -32,
    gateHalfWidth: 5.5, // Wide 11m open automatic-style gate straight onto private access road
  };

  const pt25 = getPointAtS(25000);
  const pt30 = getPointAtS(30000);
  const pt50 = getPointAtS(50000);
  const pt55 = getPointAtS(EXPRESSWAY_LENGTH_M);

  const REST_AREA = {
    id: "km30_oasis",
    name: "Highway Oasis & Fuel Plaza (Km 30)",
    sCenter: 30000,
    pt: pt30,
    fuelZones: [
      { id: "fuel_main", latMin: -54, latMax: -34, sMin: 29940, sMax: 30025 },
      { id: "fuel_west", latMin: 24, latMax: 42, sMin: 29960, sMax: 30040 },
    ],
    structures: [
      { id: "pump_island_1", sMin: 29968, sMax: 29972, latMin: -46, latMax: -41, maxZ: 5 },
      { id: "pump_island_2", sMin: 29992, sMax: 29996, latMin: -46, latMax: -41, maxZ: 5 },
      { id: "dhaba_building", sMin: 30032, sMax: 30068, latMin: -58, latMax: -44, maxZ: 6 },
      { id: "toilet_block", sMin: 29925, sMax: 29948, latMin: -58, latMax: -47, maxZ: 4.5 },
      { id: "fuel_west_island", sMin: 29996, sMax: 30004, latMin: 34, latMax: 39, maxZ: 5 },
    ],
  };

  const TURNAROUND = {
    sCenter: EXPRESSWAY_LENGTH_M,
    cx: pt55.x + pt55.tx * 22,
    cy: pt55.y + pt55.ty * 22,
    z: pt55.z,
    radius: 44,
    islandRadius: 9,
  };

  // ==================== MADHWA MAFI VILLAGE EXPANSION (KM 2 EXIT + 2 KM OFF-ROAD + VILLAGE) ====================
  const MADHWA_DATA = (() => {
    const pt2k = getPointAtS(2000);
    const pts = [];
    const segs = [];
    const STEP = 10;
    const TOTAL_D = 520; // Minimal 500m Milak Madhwa pakka road
    let cx = pt2k.x + pt2k.nx * 14.5;
    let cy = pt2k.y + pt2k.ny * 14.5;
    let cyaw = pt2k.yaw;
    pts.push({ x: cx, y: cy, z: pt2k.z, yaw: cyaw, d: 0 });

    const steps = Math.round(TOTAL_D / STEP);
    for (let i = 1; i <= steps; i++) {
      const dMid = (i - 0.5) * STEP;
      const dEnd = i * STEP;
      let curv = 0;
      if (dMid < 85) curv = 0.0268 * Math.sin((dMid / 85) * Math.PI);
      cyaw += curv * STEP;
      cx += Math.cos(cyaw) * STEP;
      cy += Math.sin(cyaw) * STEP;
      const zBase = dEnd < 140 ? pt2k.z * (1 - M.smoothstep(0, 140, dEnd)) : 0;
      pts.push({ x: cx, y: cy, z: zBase, yaw: cyaw, d: dEnd });
    }

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const s = { a, b, nx, ny, len, yaw: Math.atan2(dy, dx), dStart: a.d, dEnd: b.d };
      segs.push(s);
      minX = Math.min(minX, a.x, b.x); maxX = Math.max(maxX, a.x, b.x);
      minY = Math.min(minY, a.y, b.y); maxY = Math.max(maxY, a.y, b.y);
    }

    function getPointAtD(targetD) {
      const dc = M.clamp(targetD, 0, TOTAL_D);
      const idx = M.clamp(Math.floor(dc / STEP), 0, segs.length - 1);
      const seg = segs[idx];
      const f = M.clamp((dc - seg.dStart) / STEP, 0, 1);
      return {
        x: M.lerp(seg.a.x, seg.b.x, f),
        y: M.lerp(seg.a.y, seg.b.y, f),
        z: M.lerp(seg.a.z, seg.b.z, f),
        nx: seg.nx, ny: seg.ny, tx: seg.ny, ty: -seg.nx, yaw: seg.yaw, d: dc,
      };
    }

    // Pakka road: no potholes on Milak Madhwa road
    const potholes = [];

    // Temple at d = 100m on the RIGHT side (lat = -16.5m)
    const tPt = getPointAtD(100);
    const templePose = {
      x: tPt.x + tPt.nx * (-16.5),
      y: tPt.y + tPt.ny * (-16.5),
      z: tPt.z,
      yaw: tPt.yaw + Math.PI * 0.5, // Front faces the village road (+nx)
      nx: tPt.nx, ny: tPt.ny,
      roadX: tPt.x, roadY: tPt.y,
    };

    // Village Gateway at d = 400m & center at d = 470m
    const gPt = getPointAtD(400);
    const gatewayPose = { ...gPt };
    const vPt = getPointAtD(470);
    const villageCenter = { ...vPt };
    const lanes = [];

    // Simple colliders for temple & gateway pillars
    const colliders = [];
    colliders.push({ x: templePose.x - tPt.nx * 3.5, y: templePose.y - tPt.ny * 3.5, rx: 7.5, ry: 7.5 });
    colliders.push({ x: gPt.x + gPt.nx * 4.8, y: gPt.y + gPt.ny * 4.8, rx: 1.1, ry: 1.1 });
    colliders.push({ x: gPt.x - gPt.nx * 4.8, y: gPt.y - gPt.ny * 4.8, rx: 1.1, ry: 1.1 });

    return {
      pts, segs, TOTAL_D, STEP,
      minX: minX - 180, maxX: maxX + 180, minY: minY - 180, maxY: maxY + 180,
      getPointAtD, potholes, templePose, gatewayPose, villageCenter, lanes, colliders,
    };
  })();

  // ==================== BHARAT FARMHOUSE LUXURY ESTATE (~4 KM FROM HOME, TEMPLE SIDE / LEFT) ====================
  const FARMHOUSE_DATA = (() => {
    const sCenter = 3932; // + 68m home driveway = ~4.00 km road-following distance from Home
    const pt = getPointAtS(sCenter);
    const toLocal = (x, y) => {
      const dx = x - pt.x, dy = y - pt.y;
      return { u: dx * pt.tx + dy * pt.ty, v: dx * pt.nx + dy * pt.ny };
    };
    const toWorld = (u, v) => ({
      x: pt.x + pt.tx * u + pt.nx * v,
      y: pt.y + pt.ty * u + pt.ny * v,
      z: pt.z,
    });
    // Estate bounds in local (u, v): u in [-75..75] (150m), v in [28..158] (130m)
    const cx = pt.x + pt.nx * 93, cy = pt.y + pt.ny * 93;
    const boxes = [
      // Security cabin
      { u0: -15.5, u1: -9.5, v0: 30, v1: 35.5 },
      // Mansion main structure (leaving Porte-Cochere v=100..108 open for drop-off photos!)
      { u0: -24.5, u1: 24.5, v0: 108, v1: 134 },
      // Porte-Cochere pillars
      { u0: -8.0, u1: -6.2, v0: 100.0, v1: 102.0 },
      { u0: 6.2, u1: 8.0, v0: 100.0, v1: 102.0 },
      // Two permanent static display cars side-by-side in front of mansion facade (Scorpio Classic & Fortuner)
      { u0: -14.5, u1: -11.5, v0: 94.0, v1: 99.0 },
      { u0: 11.5, u1: 14.5, v0: 94.0, v1: 99.0 },
      // Swimming Pool basin
      { u0: 31, u1: 55, v0: 112, v1: 124 },
      // Poolside Cabana Lounge
      { u0: 38, u1: 50, v0: 130, v1: 136 },
      // Horse Paddock & Stable enclosure (keeps cars out and horses safely inside)
      { u0: -67, u1: -28, v0: 42, v1: 78 },
      // Covered Carport outer pillars
      { u0: -45.5, u1: -44.2, v0: 87.5, v1: 89.0 },
      { u0: -45.5, u1: -44.2, v0: 100.5, v1: 102.0 },
      { u0: -21.8, u1: -20.5, v0: 87.5, v1: 89.0 },
      { u0: -21.8, u1: -20.5, v0: 100.5, v1: 102.0 },
    ];
    return {
      sCenter, pt, cx, cy, toLocal, toWorld, boxes,
      fountain: { u: 8.0, v: 68, r: 6.7 },
      gatePillars: [{ u: -8.8, v: 28.0, rx: 1.8, rv: 1.8 }, { u: 8.8, v: 28.0, rx: 1.8, rv: 1.8 }],
    };
  })();

  function sampleFarmhouse(x, y) {
    const F = FARMHOUSE_DATA;
    if (Math.abs(x - F.cx) > 135 || Math.abs(y - F.cy) > 135) return null;
    const { u, v } = F.toLocal(x, y);
    if (Math.abs(u) > 77 || v < 16.0 || v > 160) return null;

    // Smooth asphalt/stone entrance apron connecting expressway shoulder (v=16.5) to Welcome Gate (v=28)
    if (v < 28.0) {
      if (Math.abs(u) > 26) return null;
      const t = M.smoothstep(16.2, 28.0, v);
      const expZ = getPointAtS(F.sCenter + u).z;
      const z = M.lerp(expZ, F.pt.z, t);
      const surf = Math.abs(u) <= 9.5 ? "asphalt" : "concrete";
      return { z, surfaceType: surf, ...SURFACES[surf], roadType: "farmhouse_entry", zoneName: "Bharat Farmhouse Gate" };
    }

    // Inside Estate (flat, smooth, physically drivable)
    if (Math.abs(u) <= 75 && v <= 158) {
      const inMainDrive = Math.abs(u) <= 9.5 && v <= 52;
      const distFountain = Math.hypot(u, v - 68);
      const inCircleCourt = distFountain <= 26.5 || (Math.abs(u) <= 46 && v >= 54 && v <= 107);
      const inPoolDeck = u >= 26 && u <= 62 && v >= 104 && v <= 138;
      const surf = (inMainDrive || inCircleCourt || inPoolDeck) ? "concrete" : "grass";
      return { z: F.pt.z, surfaceType: surf, ...SURFACES[surf], roadType: "farmhouse", zoneName: "Bharat Farmhouse Estate" };
    }
    return null;
  }

  function sampleMadhwaTrack(x, y) {
    const M_D = MADHWA_DATA;
    if (x < M_D.minX || x > M_D.maxX || y < M_D.minY || y > M_D.maxY) return null;

    // 1. Temple courtyard (d = 100m, right side)
    const tp = M_D.templePose;
    const tDist = Math.hypot(x - tp.roadX, y - tp.roadY);
    if (tDist < 26) {
      const dxT = x - tp.x, dyT = y - tp.y;
      if (Math.hypot(dxT, dyT) < 16.5) {
        return { z: tp.z + 0.02, surfaceType: "concrete", ...SURFACES.concrete, roadType: "madhwa_temple", zoneName: "Milak Madhwa Temple" };
      }
    }

    // 2. Main 2 km off-road + village street projection
    let best = null;
    for (let i = 0; i < M_D.segs.length; i++) {
      const seg = M_D.segs[i];
      const bx0 = Math.min(seg.a.x, seg.b.x) - 18, bx1 = Math.max(seg.a.x, seg.b.x) + 18;
      const by0 = Math.min(seg.a.y, seg.b.y) - 18, by1 = Math.max(seg.a.y, seg.b.y) + 18;
      if (x < bx0 || x > bx1 || y < by0 || y > by1) continue;
      const pr = segProj(x, y, seg.a.x, seg.a.y, seg.b.x, seg.b.y);
      if (!best || pr.dist < best.dist) {
        best = { dist: pr.dist, signedLat: pr.signedLat, z: M.lerp(seg.a.z, seg.b.z, pr.t), d: M.lerp(seg.dStart, seg.dEnd, pr.t) };
      }
    }

    if (best) {
      const d = best.d;
      const absLat = Math.abs(best.signedLat);
      const isVillage = d >= 400;
      const bellMouth = d < 40 ? M.lerp(11.5, 4.4, d / 40) : 4.4;
      const halfRoad = isVillage ? 4.4 : bellMouth;
      const halfEdge = halfRoad + 1.8;

      if (absLat <= halfEdge) {
        const z = best.z;
        let surf = absLat <= halfRoad ? "asphalt" : "gravel";
        if (d > 485 && absLat <= 11) surf = "asphalt";
        const zoneName = d < 75 ? "Km 2 · Milak Madhwa Exit" : d < 400 ? "Milak Madhwa Road" : "Milak Madhwa Village";
        return { z, surfaceType: surf, ...SURFACES[surf], roadType: isVillage ? "madhwa_village" : "madhwa_pakka", zoneName };
      }
    }

    // 3. Village residential side lanes
    for (let li = 0; li < M_D.lanes.length; li++) {
      const ln = M_D.lanes[li];
      const pr = segProj(x, y, ln.ax, ln.ay, ln.bx, ln.by);
      if (pr.dist <= ln.halfW + 1.2) {
        const surf = pr.dist <= ln.halfW ? "dirt" : "grass";
        return { z: ln.z, surfaceType: surf, ...SURFACES[surf], roadType: "madhwa_lane", zoneName: "Milak Madhwa Village" };
      }
    }
    return null;
  }

  // Focused Spawn & Fast-Travel Zones: ONLY Our House + Expressway Milestones + Madhwa Mafi
  const SPAWN_ZONES = {
    house: {
      id: "house",
      name: "Home (Residence Driveway)",
      x: -58,
      y: -1.8,
      yawDeg: 0,
      description: "Starting Indian residence compound with private driveway straight onto Km 0 Expressway",
    },
    expressway: {
      id: "expressway",
      name: "Km 0 · Expressway Entrance",
      x: 35,
      y: 8.5,
      yawDeg: 0,
      description: "55.0 km divided 8-lane Bharat Expressway starting gate (Km 0 -> Km 55)",
    },
    madhwa_exit: (() => {
      const p = getPointAtS(1780);
      return {
        id: "madhwa_exit",
        name: "Km 2 · Milak Madhwa Exit",
        x: p.x + p.nx * 10.5,
        y: p.y + p.ny * 10.5,
        yawDeg: p.yaw * M.RAD2DEG,
        description: "Approaching Km 2 green MILAK MADHWA exit signboard & left-side off-road turnoff",
      };
    })(),
    madhwa_temple: (() => {
      const p = MADHWA_DATA.getPointAtD(75);
      return {
        id: "madhwa_temple",
        name: "Milak Madhwa · Temple",
        x: p.x,
        y: p.y,
        yawDeg: p.yaw * M.RAD2DEG,
        description: "Approaching the orange & turquoise Milak Madhwa Temple (100m into off-road)",
      };
    })(),
    madhwa_village: (() => {
      const p = MADHWA_DATA.getPointAtD(365);
      return {
        id: "madhwa_village",
        name: "Milak Madhwa · Village Gate",
        x: p.x,
        y: p.y,
        yawDeg: p.yaw * M.RAD2DEG,
        description: "Entrance gateway of Milak Madhwa village (500m pakka road)",
      };
    })(),
    bharat_farmhouse: (() => {
      const p = getPointAtS(3918);
      return {
        id: "bharat_farmhouse",
        name: "Km 4 · Bharat Farmhouse",
        x: p.x + p.nx * 11.5,
        y: p.y + p.ny * 11.5,
        yawDeg: p.yaw * M.RAD2DEG,
        description: "Approaching the grand Bharat Farmhouse luxury estate (~4 km from Home, temple side)",
      };
    })(),
    km10: (() => {
      const p = getPointAtS(9860);
      return {
        id: "km10",
        name: "Km 10 · Destination Corridor",
        x: p.x + p.nx * 8.5,
        y: p.y + p.ny * 8.5,
        yawDeg: p.yaw * M.RAD2DEG,
        description: "Km 10 high-speed corridor & destination gantry",
      };
    })(),
    toll1: (() => {
      const p = getPointAtS(17780);
      return {
        id: "toll1",
        name: "Km 18 · Toll Plaza 1",
        x: p.x + p.nx * 8.5,
        y: p.y + p.ny * 8.5,
        yawDeg: p.yaw * M.RAD2DEG,
        description: "Approaching Toll Plaza 1 (12 FASTag & Cash lanes)",
      };
    })(),
    flyover: (() => {
      const p = getPointAtS(24620);
      return {
        id: "flyover",
        name: "Km 25 · Highway Flyover",
        x: p.x + p.nx * 8.5,
        y: p.y + p.ny * 8.5,
        yawDeg: p.yaw * M.RAD2DEG,
        description: "Approaching the Km 25 grade-separated overpass & cross-road interchange",
      };
    })(),
    restarea: (() => {
      const p = getPointAtS(29810);
      return {
        id: "restarea",
        name: "Km 30 · Rest Area & Fuel",
        x: p.x + p.nx * 12.5,
        y: p.y + p.ny * 12.5,
        yawDeg: p.yaw * M.RAD2DEG,
        description: "Km 30 Highway Oasis with functional Fuel Pumps, Parking, Food & Toilets",
      };
    })(),
    toll2: (() => {
      const p = getPointAtS(37780);
      return {
        id: "toll2",
        name: "Km 38 · Toll Plaza 2",
        x: p.x + p.nx * 8.5,
        y: p.y + p.ny * 8.5,
        yawDeg: p.yaw * M.RAD2DEG,
        description: "Approaching Toll Plaza 2 (Modern Cable-Arch Plaza)",
      };
    })(),
    km45: (() => {
      const p = getPointAtS(44800);
      return {
        id: "km45",
        name: "Km 45 · High-Speed Stretch",
        x: p.x + p.nx * 8.5,
        y: p.y + p.ny * 8.5,
        yawDeg: p.yaw * M.RAD2DEG,
        description: "Dead-straight high-speed cruising & top-speed test corridor",
      };
    })(),
    km50: (() => {
      const p = getPointAtS(49700);
      return {
        id: "km50",
        name: "Km 50 · Highway Exit",
        x: p.x + p.nx * 12.0,
        y: p.y + p.ny * 12.0,
        yawDeg: p.yaw * M.RAD2DEG,
        description: "Km 50 Exit interchange & parallel service road",
      };
    })(),
    exp_end: (() => {
      const p = getPointAtS(54720);
      return {
        id: "exp_end",
        name: "Km 55 · Expressway Turnaround",
        x: p.x + p.nx * 9.5,
        y: p.y + p.ny * 9.5,
        yawDeg: p.yaw * M.RAD2DEG,
        description: "Expressway terminal U-turn loop leading back Westbound",
      };
    })(),
  };

  // Dynamic World Bounds tightly framed around House Compound -> 55 km Expressway
  let _wMinX = -260, _wMaxX = 3600, _wMinY = -620, _wMaxY = 900;
  for (let i = 0; i < EXPRESSWAY_PTS.length; i += 8) {
    const p = EXPRESSWAY_PTS[i];
    if (p.x - 450 < _wMinX) _wMinX = p.x - 450;
    if (p.x + 450 > _wMaxX) _wMaxX = p.x + 450;
    if (p.y - 450 < _wMinY) _wMinY = p.y - 450;
    if (p.y + 450 > _wMaxY) _wMaxY = p.y + 450;
  }
  const WORLD_BOUNDS = {
    minX: Math.min(_wMinX, MADHWA_DATA.minX - 150),
    maxX: Math.max(_wMaxX, MADHWA_DATA.maxX + 150),
    minY: Math.min(_wMinY, MADHWA_DATA.minY - 150),
    maxY: Math.max(_wMaxY, MADHWA_DATA.maxY + 150),
  };

  // Connector Roads: ONLY Private House Driveway -> Km 0 + Km 25 Flyover Ramps + Km 50 Exit Ramps
  const ROAD_SEGMENTS = [
    { id: "house_driveway", ax: -82, ay: 0, bx: 18, by: 0, halfW: 4.8, shoulderW: 1.5, surface: "asphalt" },
    // Km 25 Flyover Underpass Cross-Road & Diamond Ramps
    {
      id: "exp_km25_underpass",
      ax: pt25.x - pt25.nx * 240,
      ay: pt25.y - pt25.ny * 240,
      bx: pt25.x + pt25.nx * 240,
      by: pt25.y + pt25.ny * 240,
      halfW: 4.8,
      shoulderW: 1.4,
      surface: "asphalt",
    },
    {
      id: "exp_km25_ramp_sw",
      ax: pt25.x - pt25.tx * 280 - pt25.nx * 14,
      ay: pt25.y - pt25.ty * 280 - pt25.ny * 14,
      bx: pt25.x - pt25.nx * 65,
      by: pt25.y - pt25.ny * 65,
      halfW: 3.6,
      shoulderW: 1.0,
      surface: "asphalt",
    },
    {
      id: "exp_km25_ramp_se",
      ax: pt25.x + pt25.tx * 280 - pt25.nx * 14,
      ay: pt25.y + pt25.ty * 280 - pt25.ny * 14,
      bx: pt25.x - pt25.nx * 65,
      by: pt25.y - pt25.ny * 65,
      halfW: 3.6,
      shoulderW: 1.0,
      surface: "asphalt",
    },
    // Km 50 Exit Interchange & Parallel Service Road Loop
    {
      id: "exp_km50_exit_ramp",
      ax: pt50.x - pt50.tx * 160 - pt50.nx * 14,
      ay: pt50.y - pt50.ty * 160 - pt50.ny * 14,
      bx: pt50.x - pt50.nx * 58,
      by: pt50.y - pt50.ny * 58,
      halfW: 3.8,
      shoulderW: 1.2,
      surface: "asphalt",
    },
    {
      id: "exp_km50_entry_ramp",
      ax: pt50.x + pt50.tx * 160 - pt50.nx * 14,
      ay: pt50.y + pt50.ty * 160 - pt50.ny * 14,
      bx: pt50.x + pt50.tx * 40 - pt50.nx * 58,
      by: pt50.y + pt50.ty * 40 - pt50.ny * 58,
      halfW: 3.8,
      shoulderW: 1.2,
      surface: "asphalt",
    },
    {
      id: "exp_km50_service_rd",
      ax: pt50.x - pt50.tx * 190 - pt50.nx * 58,
      ay: pt50.y - pt50.ty * 190 - pt50.ny * 58,
      bx: pt50.x + pt50.tx * 210 - pt50.nx * 58,
      by: pt50.y + pt50.ty * 210 - pt50.ny * 58,
      halfW: 4.0,
      shoulderW: 1.2,
      surface: "asphalt",
    },
    {
      id: "exp_km50_town_spur",
      ax: pt50.x - pt50.nx * 58,
      ay: pt50.y - pt50.ny * 58,
      bx: pt50.x - pt50.nx * 240,
      by: pt50.y - pt50.ny * 240,
      halfW: 4.2,
      shoulderW: 1.4,
      surface: "asphalt",
    },
  ];

  // Solid AABB Colliders ONLY for Our House & Compound Boundary Walls (with wide open gate at x=-32, y in [-5.5..+5.5])
  const hb = HOUSE_COMPOUND.houseBox;
  const wb = HOUSE_COMPOUND.wallBounds;
  const COLLIDERS = [
    // Main Double-Storey Luxury Kothi Building
    { minX: hb.cx - hb.d * 0.5, maxX: hb.cx + hb.d * 0.5, minY: hb.cy - hb.w * 0.5, maxY: hb.cy + hb.w * 0.5, maxZ: hb.h + 1.5 },
    // Covered Showcase Porch front corner pillars (leaving wide drive-through bay clear)
    { minX: hb.cx - 6.6, maxX: hb.cx - 5.6, minY: 1.0, maxY: 2.0, maxZ: 4.4 },
    { minX: hb.cx + 5.6, maxX: hb.cx + 6.6, minY: 1.0, maxY: 2.0, maxZ: 4.4 },
    // Compound West Back Wall, North Wall & South Wall
    { minX: wb.minX - 0.6, maxX: wb.minX + 0.6, minY: wb.minY, maxY: wb.maxY, maxZ: 2.6 },
    { minX: wb.minX, maxX: wb.maxX, minY: wb.maxY - 0.6, maxY: wb.maxY + 0.6, maxZ: 2.6 },
    { minX: wb.minX, maxX: wb.maxX, minY: wb.minY - 0.6, maxY: wb.minY + 0.6, maxZ: 2.6 },
    // Front East Gate Walls (split cleanly around open gate y in [-5.5, +5.5])
    { minX: wb.maxX - 0.6, maxX: wb.maxX + 0.6, minY: HOUSE_COMPOUND.gateHalfWidth, maxY: wb.maxY, maxZ: 2.6 },
    { minX: wb.maxX - 0.6, maxX: wb.maxX + 0.6, minY: wb.minY, maxY: -HOUSE_COMPOUND.gateHalfWidth, maxZ: 2.6 },
  ];

  // Fast O(1) spatial query returning exact highway coordinates (sDist, signedLat, z, zoneName)
  function sampleExpressway(x, y) {
    const dTurn = Math.hypot(x - TURNAROUND.cx, y - TURNAROUND.cy);
    if (dTurn <= TURNAROUND.radius) {
      if (dTurn <= TURNAROUND.islandRadius) {
        const medH = 0.22 * Math.cos((dTurn / TURNAROUND.islandRadius) * Math.PI * 0.5);
        return { z: TURNAROUND.z + medH, surfaceType: "concrete", roadType: "median", zoneName: "Expressway Turnaround (Km 55)", sDist: EXPRESSWAY_LENGTH_M, signedLat: 0 };
      }
      return { z: TURNAROUND.z, surfaceType: "asphalt", roadType: "expressway", zoneName: "Expressway Turnaround (Km 55)", sDist: EXPRESSWAY_LENGTH_M, signedLat: dTurn };
    }

    const cx = Math.floor(x / EXP_CELL);
    const cy = Math.floor(y / EXP_CELL);
    const candidates = EXP_GRID.get(expCellKey(cx, cy));
    if (!candidates || candidates.length === 0) return null;

    let best = null;
    for (let i = 0; i < candidates.length; i++) {
      const seg = EXPRESSWAY_SEGS[candidates[i]];
      if (x < seg.minX || x > seg.maxX || y < seg.minY || y > seg.maxY) continue;
      const a = seg.a;
      const b = seg.b;
      const pr = segProj(x, y, a.x, a.y, b.x, b.y);
      if (!best || pr.dist < best.dist) {
        best = {
          dist: pr.dist,
          signedLat: pr.signedLat,
          z: M.lerp(a.z, b.z, pr.t),
          sDist: M.lerp(seg.sStart, seg.sEnd, pr.t),
        };
      }
    }
    if (!best) return null;

    // Outside s = 0 Westward: only cover points >= -12m so house driveway takes cleanly West of x=0
    if (best.sDist <= 0.1 && x < -10) return null;

    const s = best.sDist;
    const lat = best.signedLat;
    const absLat = Math.abs(lat);
    const prof = getExpresswayProfileAtS(s);
    const roadLim = lat >= 0 ? prof.leftRoad : prof.rightRoad;
    const shLim = lat >= 0 ? prof.leftShoulder : prof.rightShoulder;
    const medOpen = isMedianOpenAtS(s);

    if (absLat <= 1.60 && !medOpen) {
      const medianH = 0.22 * M.smoothstep(1.65, 1.25, absLat);
      return { z: best.z + medianH, surfaceType: "concrete", roadType: "median", zoneName: "Modern Expressway", sDist: s, signedLat: lat };
    }
    if (absLat <= roadLim) {
      const zName =
        prof.extraTag === "toll_1" ? "Km 18 · Toll Plaza 1" :
        prof.extraTag === "toll_2" ? "Km 38 · Toll Plaza 2" :
        prof.extraTag === "rest_area" && absLat > 17 ? "Km 30 · Rest Area & Fuel" :
        prof.extraTag === "emergency_bay" && absLat > 15.5 ? "Km 12 · Emergency Bay" :
        (s >= 24720 && s <= 25280) ? "Km 25 · Expressway Flyover" :
        "Modern Expressway";
      return { z: best.z, surfaceType: "asphalt", roadType: "expressway", zoneName: zName, sDist: s, signedLat: lat };
    }
    // Cut open left shoulder/embankment at Km 2 Milak Madhwa Exit so Milak Madhwa road joins cleanly at grade
    if (s >= 1965 && s <= 2035 && lat > roadLim) {
      return null;
    }
    // Level paved forecourt connecting expressway to left-side commercial buildings
    if (lat > roadLim && lat <= shLim + 32 && isLeftCommercialOpen(s, 34)) {
      return {
        z: best.z + 0.06,
        surfaceType: "asphalt",
        roadType: "commercial_forecourt",
        zoneName: "Highway Commercial Plaza",
        sDist: s,
        signedLat: lat,
      };
    }
    if (absLat <= shLim) {
      return {
        z: best.z,
        surfaceType: "gravel",
        roadType: "shoulder",
        zoneName: "Modern Expressway",
        sDist: s,
        signedLat: lat,
      };
    }
    if (absLat <= shLim + 26) {
      const zDrain = Math.min(best.z * 0.4, best.z) - 0.38;
      let zOut;
      if (absLat <= shLim + 2.6) {
        const dT = M.clamp((absLat - shLim) / 2.6, 0, 1);
        zOut = M.lerp(best.z, zDrain, dT);
      } else {
        const fT = M.smoothstep(shLim + 2.6, shLim + 26, absLat);
        const targetFieldZ = Math.min(best.z * 0.3, 0) - 0.4;
        zOut = M.lerp(zDrain, targetFieldZ, fT);
      }
      return {
        z: zOut,
        surfaceType: "grass",
        roadType: "field",
        zoneName: "Expressway Countryside",
        sDist: s,
        signedLat: lat,
      };
    }
    return null;
  }

  function sampleHeightAndSurface(x, y, zHint) {
    // 1. House Compound Courtyard & Paved Carport Apron
    const yb = HOUSE_COMPOUND.yardBounds;
    if (x >= yb.minX && x <= yb.maxX && y >= yb.minY && y <= yb.maxY) {
      return { z: 0, surfaceType: "concrete", ...SURFACES.concrete, roadType: "house_yard", zoneName: "Home Residence" };
    }

    // 2. Smooth Km 0 Entry Taper joining Private Driveway (-32, 0) seamlessly to 8-Lane Expressway (0, 0)
    if (x >= -34 && x <= 28) {
      const taperT = M.smoothstep(-32, 2, x);
      const halfSpan = M.lerp(5.2, 16.5, taperT);
      if (Math.abs(y) <= halfSpan) {
        return { z: 0, surfaceType: "asphalt", ...SURFACES.asphalt, roadType: x < 0 ? "house_driveway" : "expressway", zoneName: x < 0 ? "Home Driveway" : "Km 0 · Expressway Entrance", sDist: Math.max(0, x), signedLat: y };
      }
    }

    // 3. Modern 55 km Divided Expressway (priority except when driving underneath Km 25 Flyover)
    const underFlyover = zHint !== undefined && zHint < 3.4 && Math.hypot(x - pt25.x, y - pt25.y) < 34;
    if (!underFlyover) {
      const exp = sampleExpressway(x, y);
      if (exp && (exp.roadType !== "field" || ((x < 1940 || x > 2060) && !sampleFarmhouse(x, y)))) {
        return { ...exp, ...SURFACES[exp.surfaceType] };
      }
    }

    // 3b. Madhwa Mafi 2 km Off-Road Route, Temple Courtyard & Village Road Network
    const madhwa = sampleMadhwaTrack(x, y);
    if (madhwa) return madhwa;

    // 3c. Bharat Farmhouse Estate (~4 km from Home, Temple side / Left)
    const fh = sampleFarmhouse(x, y);
    if (fh) return fh;

    // 4. House Access Road, Km 25 Flyover Underpass & Km 50 Service Loop segments
    let bestRoad = null;
    for (let i = 0; i < ROAD_SEGMENTS.length; i++) {
      const seg = ROAD_SEGMENTS[i];
      if (x < Math.min(seg.ax, seg.bx) - 10 || x > Math.max(seg.ax, seg.bx) + 10 ||
          y < Math.min(seg.ay, seg.by) - 10 || y > Math.max(seg.ay, seg.by) + 10) continue;
      const pr = segProj(x, y, seg.ax, seg.ay, seg.bx, seg.by);
      if (pr.dist <= seg.halfW + seg.shoulderW) {
        if (!bestRoad || pr.dist < bestRoad.dist) bestRoad = { seg, dist: pr.dist };
      }
    }
    if (bestRoad) {
      const { seg, dist } = bestRoad;
      const surf = dist <= seg.halfW ? seg.surface : "gravel";
      const zoneName = seg.id === "house_driveway" ? "Home Driveway" : "Expressway Interchange";
      return { z: 0, surfaceType: surf, ...SURFACES[surf], roadType: seg.id, zoneName };
    }

    // 5. Countryside Terrain with subtle undulating relief outside flat House/Corridor zones
    const nearHouseFlat = x >= -140 && x <= 40 && Math.abs(y) <= 75;
    let fieldZ = 0;
    if (!nearHouseFlat) {
      const clear = M.smoothstep(22, 65, Math.abs(y));
      fieldZ = clear * (0.9 * Math.sin(x * 0.011) * Math.cos(y * 0.013) + 0.45 * Math.sin(x * 0.021 + y * 0.019));
    }
    return { z: fieldZ, surfaceType: "grass", ...SURFACES.grass, roadType: "field", zoneName: "Expressway Countryside" };
  }

  function getGroundSample(x, y, zHint) {
    const c = sampleHeightAndSurface(x, y, zHint);
    const eps = 0.075;
    const zx1 = sampleHeightAndSurface(x + eps, y, zHint).z;
    const zx0 = sampleHeightAndSurface(x - eps, y, zHint).z;
    const zy1 = sampleHeightAndSurface(x, y + eps, zHint).z;
    const zy0 = sampleHeightAndSurface(x, y - eps, zHint).z;
    const dzdx = (zx1 - zx0) / (2 * eps);
    const dzdy = (zy1 - zy0) / (2 * eps);
    const invLen = 1 / Math.hypot(dzdx, dzdy, 1);

    return {
      z: c.z,
      nx: -dzdx * invLen,
      ny: -dzdy * invLen,
      nz: invLen,
      surfaceType: c.surfaceType,
      mu: c.mu,
      rollingMult: c.rollingMult,
      roughnessAmp: c.roughnessAmp,
      roadType: c.roadType,
      zoneName: c.zoneName,
      sDist: c.sDist,
      signedLat: c.signedLat,
    };
  }

  // Oriented Local-(s, lat) Box Collider Resolver for Toll Islands, Closed Boom Barriers & Rest Area Buildings
  function pushOutLocalBox(sim, originX, originY, tx, ty, nx, ny, sMin, sMax, latMin, latMax, bounce = 0.25) {
    const hw = sim.spec.chassis.width ? sim.spec.chassis.width * 0.48 : sim.spec.style.width * 0.46;
    const hl = sim.spec.style.length * 0.46;
    const rCar = Math.max(hw, 0.96);
    const fwd = M.quatRotateVec(sim.quat, { x: 1, y: 0, z: 0 });
    const offs = [-hl * 0.62, 0, hl * 0.62];

    for (let oi = 0; oi < offs.length; oi++) {
      const wx = sim.pos.x + fwd.x * offs[oi];
      const wy = sim.pos.y + fwd.y * offs[oi];
      const dxW = wx - originX;
      const dyW = wy - originY;
      const ps = dxW * tx + dyW * ty;
      const plat = dxW * nx + dyW * ny;

      const cs = M.clamp(ps, sMin, sMax);
      const clat = M.clamp(plat, latMin, latMax);
      const ds = ps - cs;
      const dlat = plat - clat;
      const d = Math.hypot(ds, dlat);
      if (d < rCar) {
        let ns = 0, nlat = 0, pen = rCar - d;
        if (d > 1e-4) {
          ns = ds / d;
          nlat = dlat / d;
        } else {
          const d1 = Math.abs(ps - sMin), d2 = Math.abs(sMax - ps), d3 = Math.abs(plat - latMin), d4 = Math.abs(latMax - plat);
          const m = Math.min(d1, d2, d3, d4);
          if (m === d1) ns = -1;
          else if (m === d2) ns = 1;
          else if (m === d3) nlat = -1;
          else nlat = 1;
          pen = rCar + m;
        }
        const pushX = tx * ns + nx * nlat;
        const pushY = ty * ns + ny * nlat;
        sim.pos.x += pushX * pen;
        sim.pos.y += pushY * pen;
        const vn = sim.vel.x * pushX + sim.vel.y * pushY;
        if (vn < 0) {
          const impulse = -vn * (1 + bounce);
          sim.vel.x -= vn * (1 + bounce) * pushX;
          sim.vel.y -= vn * (1 + bounce) * pushY;
          sim.vel.x *= 0.92;
          sim.vel.y *= 0.92;
          if (impulse > 2.5) {
            sim.lastImpactImpulse = Math.max(sim.lastImpactImpulse, impulse);
            sim.damagePct = M.clamp(sim.damagePct + (impulse - 2.5) * 0.7, 0, 100);
          }
        }
      }
    }
  }

  function resolveHighwayFacilityCollisions(sim) {
    // 1. Toll Plazas (concrete booths & dynamic boom barriers)
    for (let p = 0; p < TOLL_PLAZAS.length; p++) {
      const pl = TOLL_PLAZAS[p];
      if (Math.abs(sim.pos.x - pl.pt.x) > 95 || Math.abs(sim.pos.y - pl.pt.y) > 95) continue;
      const { x: ox, y: oy, tx, ty, nx, ny } = pl.pt;

      for (let k = 0; k < pl.islands.length; k++) {
        const isl = pl.islands[k];
        pushOutLocalBox(sim, ox, oy, tx, ty, nx, ny, -isl.halfS, isl.halfS, isl.latCenter - isl.halfLat, isl.latCenter + isl.halfLat, 0.28);
      }

      const tState = sim.toll && sim.toll.plazas ? sim.toll.plazas[pl.id] : null;
      const spdNow = Math.hypot(sim.vel.x, sim.vel.y);
      const dxW = sim.pos.x - ox;
      const dyW = sim.pos.y - oy;
      const dsC = dxW * tx + dyW * ty;
      const dlatC = dxW * nx + dyW * ny;
      for (let li = 0; li < pl.lanes.length; li++) {
        const lane = pl.lanes[li];
        if (tState && tState.broken && tState.broken[li]) continue;
        const openFrac = tState && tState.laneOpenFrac ? (tState.laneOpenFrac[li] || 0) : 0;
        // High-speed cars smash the barrier even if FASTag just started lifting it
        if (openFrac >= 0.85 || (openFrac >= 0.65 && spdNow < 11.2)) continue;
        const bS = lane.dir === "east" ? 2.5 : -2.5;
        const inLat = dlatC >= (lane.latCenter - lane.halfWidth - 1.1) && dlatC <= (lane.latCenter + lane.halfWidth + 1.1);
        const hitS = Math.abs(dsC - bS) <= 3.6;
        if (inLat && hitS && spdNow >= 1.5 && tState && tState.broken) {
          // Smash through boom barrier realistically — flies high forward, flips, bounces & lands ahead
          const vAlongS = sim.vel.x * tx + sim.vel.y * ty;
          const vAlongLat = sim.vel.x * nx + sim.vel.y * ny;
          const dirZ = Math.abs(vAlongS) > 0.35 ? -Math.sign(vAlongS) : (lane.dir === "east" ? -1 : 1);
          const launchSpd = Math.max(14.0, Math.min(32.0, spdNow * 1.25));
          tState.broken[li] = {
            active: true,
            settled: false,
            x: 0,
            y: 0,
            z: 0,
            vx: -vAlongLat * 0.50 + (Math.random() - 0.5) * 3.0,
            vy: Math.min(8.5, 4.2 + spdNow * 0.16),
            vz: dirZ * launchSpd,
            rx: 0,
            ry: 0,
            rz: 0,
            vrx: dirZ * (6.2 + Math.random() * 5.2),
            vry: (Math.random() - 0.5) * 9.5,
            vrz: (Math.random() - 0.5) * 5.0,
            timer: 0,
          };
          // Slight realistic impact slowdown & crunch/thud impulse
          sim.vel.x *= 0.91;
          sim.vel.y *= 0.91;
          sim.lastImpactImpulse = Math.max(sim.lastImpactImpulse || 0, Math.min(9.0, 4.8 + spdNow * 0.16));
          if (sim.toll) {
            sim.toll.pendingManual = null;
            sim.toll.notice = {
              type: "warn",
              title: "TOLL BARRIER BROKEN!",
              detail: `${pl.shortName} (${lane.label}) · Barrier tod diya!`,
              timer: 4.5,
            };
          }
          continue;
        }
        pushOutLocalBox(sim, ox, oy, tx, ty, nx, ny, bS - 0.35, bS + 0.35, lane.latCenter - lane.halfWidth, lane.latCenter + lane.halfWidth, 0.18);
      }
    }

    // 2. Km 30 Rest Area buildings & fuel pump islands
    const ra = REST_AREA;
    if (Math.abs(sim.pos.x - ra.pt.x) <= 115 && Math.abs(sim.pos.y - ra.pt.y) <= 115) {
      const { x: ox, y: oy, tx, ty, nx, ny } = ra.pt;
      for (let k = 0; k < ra.structures.length; k++) {
        const st = ra.structures[k];
        pushOutLocalBox(sim, ox, oy, tx, ty, nx, ny, st.sMin - ra.sCenter, st.sMax - ra.sCenter, st.latMin, st.latMax, 0.25);
      }
    }

    // 3. Km 55 Turnaround central planter island & outer perimeter guardrail
    const dt = Math.hypot(sim.pos.x - TURNAROUND.cx, sim.pos.y - TURNAROUND.cy);
    const minTurnDist = TURNAROUND.islandRadius + 1.05;
    if (dt < minTurnDist && dt > 1e-4) {
      const nx = (sim.pos.x - TURNAROUND.cx) / dt;
      const ny = (sim.pos.y - TURNAROUND.cy) / dt;
      sim.pos.x = TURNAROUND.cx + nx * minTurnDist;
      sim.pos.y = TURNAROUND.cy + ny * minTurnDist;
      const vn = sim.vel.x * nx + sim.vel.y * ny;
      if (vn < 0) {
        sim.vel.x -= vn * 1.2 * nx;
        sim.vel.y -= vn * 1.2 * ny;
      }
    }
    const maxTurnDist = TURNAROUND.radius - 1.05;
    const fwdFromEnd = (sim.pos.x - pt55.x) * pt55.tx + (sim.pos.y - pt55.y) * pt55.ty;
    if (fwdFromEnd > -9.5 && dt > maxTurnDist && dt < TURNAROUND.radius + 14) {
      const nx = (sim.pos.x - TURNAROUND.cx) / dt;
      const ny = (sim.pos.y - TURNAROUND.cy) / dt;
      sim.pos.x = TURNAROUND.cx + nx * maxTurnDist;
      sim.pos.y = TURNAROUND.cy + ny * maxTurnDist;
      const vn = sim.vel.x * nx + sim.vel.y * ny;
      if (vn > 0) {
        sim.vel.x -= vn * 1.18 * nx;
        sim.vel.y -= vn * 1.18 * ny;
        sim.vel.x *= 0.95;
        sim.vel.y *= 0.95;
      }
    }

    // 4. Expressway outer shoulder guardrails AND physical central median divider barrier
    const expRef = sampleExpressway(sim.pos.x, sim.pos.y);
    if (expRef && Math.abs(sim.pos.z - expRef.z) < 2.2) {
      const hw = sim.spec.chassis.width ? sim.spec.chassis.width * 0.48 : sim.spec.style.width * 0.46;
      const hl = sim.spec.style.length * 0.46;
      const rSide = Math.max(hw, 0.96);
      const fwd = M.quatRotateVec(sim.quat, { x: 1, y: 0, z: 0 });
      const offs = [-hl * 0.55, 0, hl * 0.55];

      for (let oi = 0; oi < offs.length; oi++) {
        const sx = sim.pos.x + fwd.x * offs[oi];
        const sy = sim.pos.y + fwd.y * offs[oi];
        const ptSample = sampleExpressway(sx, sy);
        if (!ptSample) continue;
        const sPos = ptSample.sDist;
        const lat = ptSample.signedLat;
        const sideSign = lat >= 0 ? 1 : -1;
        const absLat = Math.abs(lat);
        const sp = getPointAtS(sPos);

        // Central concrete divider wall check (pushes outward into car's own carriageway)
        if (!isMedianOpenAtS(sPos) && absLat < 0.85 + rSide) {
          const pen = (0.85 + rSide) - absLat;
          const outX = sideSign * sp.nx;
          const outY = sideSign * sp.ny;
          sim.pos.x += outX * pen;
          sim.pos.y += outY * pen;
          const vn = sim.vel.x * outX + sim.vel.y * outY;
          if (vn < 0) {
            const impulse = -vn * 1.18;
            sim.vel.x -= vn * 1.18 * outX;
            sim.vel.y -= vn * 1.18 * outY;
            sim.vel.x *= 0.95;
            sim.vel.y *= 0.95;
            if (impulse > 2.5) {
              sim.lastImpactImpulse = Math.max(sim.lastImpactImpulse, impulse);
              sim.damagePct = M.clamp(sim.damagePct + (impulse - 2.5) * 0.55, 0, 100);
            }
          }
          continue;
        }

        // Outer shoulder W-beam crash guardrail check (pushes inward onto highway)
        if (sPos >= EXPRESSWAY_LENGTH_M - 10 || isExpresswayRailOpen(sPos, sideSign)) continue;
        const prof = getExpresswayProfileAtS(sPos);
        const railLat = (sideSign > 0 ? prof.leftRoad : prof.rightRoad) + 0.9;
        if (absLat > railLat - rSide && absLat < railLat + 6.5) {
          const pen = absLat - (railLat - rSide);
          const inX = -sideSign * sp.nx;
          const inY = -sideSign * sp.ny;
          sim.pos.x += inX * pen;
          sim.pos.y += inY * pen;
          const vn = sim.vel.x * inX + sim.vel.y * inY;
          if (vn < 0) {
            const impulse = -vn * 1.18;
            sim.vel.x -= vn * 1.18 * inX;
            sim.vel.y -= vn * 1.18 * inY;
            sim.vel.x *= 0.95;
            sim.vel.y *= 0.95;
            if (impulse > 2.5) {
              sim.lastImpactImpulse = Math.max(sim.lastImpactImpulse, impulse);
              sim.damagePct = M.clamp(sim.damagePct + (impulse - 2.5) * 0.55, 0, 100);
            }
          }
        }
      }
    }
    // 5. Milak Madhwa Temple, Gateway & Village Building Colliders + Roadside Guardrails
    const mCols = MADHWA_DATA.colliders;
    for (let ci = 0; ci < mCols.length; ci++) {
      const bc = mCols[ci];
      if (Math.abs(sim.pos.x - bc.x) < bc.rx + 2.2 && Math.abs(sim.pos.y - bc.y) < bc.ry + 2.2) {
        pushOutLocalBox(sim, bc.x, bc.y, 1, 0, 0, 1, -bc.rx, bc.rx, -bc.ry, bc.ry, 0.25);
      }
    }

    if (sim.pos.x >= MADHWA_DATA.minX && sim.pos.x <= MADHWA_DATA.maxX &&
        sim.pos.y >= MADHWA_DATA.minY && sim.pos.y <= MADHWA_DATA.maxY) {
      const hw = sim.spec.chassis.width ? sim.spec.chassis.width * 0.48 : sim.spec.style.width * 0.46;
      const hl = sim.spec.style.length * 0.46;
      const rSide = Math.max(hw, 0.96);
      const fwd = M.quatRotateVec(sim.quat, { x: 1, y: 0, z: 0 });
      const offs = [-hl * 0.55, 0, hl * 0.55];
      for (let oi = 0; oi < offs.length; oi++) {
        const sx = sim.pos.x + fwd.x * offs[oi];
        const sy = sim.pos.y + fwd.y * offs[oi];
        let bestSeg = null;
        for (let i = 0; i < MADHWA_DATA.segs.length; i++) {
          const seg = MADHWA_DATA.segs[i];
          if (sx < Math.min(seg.a.x, seg.b.x) - 10 || sx > Math.max(seg.a.x, seg.b.x) + 10 ||
              sy < Math.min(seg.a.y, seg.b.y) - 10 || sy > Math.max(seg.a.y, seg.b.y) + 10) continue;
          const pr = segProj(sx, sy, seg.a.x, seg.a.y, seg.b.x, seg.b.y);
          if (!bestSeg || pr.dist < bestSeg.dist) {
            bestSeg = { dist: pr.dist, signedLat: pr.signedLat, d: M.lerp(seg.dStart, seg.dEnd, pr.t), nx: seg.nx, ny: seg.ny };
          }
        }
        if (!bestSeg || bestSeg.d < 40 || bestSeg.d > 490) continue;
        const sideSign = bestSeg.signedLat >= 0 ? 1 : -1;
        if (sideSign < 0 && bestSeg.d >= 80 && bestSeg.d <= 120) continue; // Temple courtyard opening
        const absLat = Math.abs(bestSeg.signedLat);
        const railLat = 5.2;
        if (absLat > railLat - rSide && absLat < railLat + 4.5) {
          const pen = absLat - (railLat - rSide);
          const inX = -sideSign * bestSeg.nx;
          const inY = -sideSign * bestSeg.ny;
          sim.pos.x += inX * pen;
          sim.pos.y += inY * pen;
          const vn = sim.vel.x * inX + sim.vel.y * inY;
          if (vn < 0) {
            const impulse = -vn * 1.18;
            sim.vel.x -= vn * 1.18 * inX;
            sim.vel.y -= vn * 1.18 * inY;
            sim.vel.x *= 0.95;
            sim.vel.y *= 0.95;
            if (impulse > 2.5) {
              sim.lastImpactImpulse = Math.max(sim.lastImpactImpulse, impulse);
              sim.damagePct = M.clamp(sim.damagePct + (impulse - 2.5) * 0.55, 0, 100);
            }
          }
        }
      }
    }
    // 6. Bharat Farmhouse Estate Colliders (boundary walls with wide 14m open gate + mansion, fountain, pool, paddock)
    const F = FARMHOUSE_DATA;
    if (Math.abs(sim.pos.x - F.cx) < 105 && Math.abs(sim.pos.y - F.cy) < 105) {
      const { x: ox, y: oy, tx, ty, nx, ny } = F.pt;
      const loc = F.toLocal(sim.pos.x, sim.pos.y);
      // Front boundary wall (v=28), leaving wide [-7.0, +7.0] Welcome Gate completely open
      if (Math.abs(loc.u) > 7.0) {
        pushOutLocalBox(sim, ox, oy, tx, ty, nx, ny, -75, -7.2, 27.3, 28.7, 0.25);
        pushOutLocalBox(sim, ox, oy, tx, ty, nx, ny, 7.2, 75, 27.3, 28.7, 0.25);
      }
      // Side & back boundary walls
      pushOutLocalBox(sim, ox, oy, tx, ty, nx, ny, -75.8, -74.2, 28, 158, 0.25);
      pushOutLocalBox(sim, ox, oy, tx, ty, nx, ny, 74.2, 75.8, 28, 158, 0.25);
      pushOutLocalBox(sim, ox, oy, tx, ty, nx, ny, -75, 75, 157.2, 158.8, 0.25);
      // Gate pillars
      for (let gi = 0; gi < F.gatePillars.length; gi++) {
        const gp = F.gatePillars[gi];
        pushOutLocalBox(sim, ox, oy, tx, ty, nx, ny, gp.u - gp.rx, gp.u + gp.rx, gp.v - gp.rv, gp.v + gp.rv, 0.25);
      }
      // Structure & enclosure boxes
      for (let bi = 0; bi < F.boxes.length; bi++) {
        const b = F.boxes[bi];
        pushOutLocalBox(sim, ox, oy, tx, ty, nx, ny, b.u0, b.u1, b.v0, b.v1, 0.25);
      }
      // Central circular fountain collider
      const fc = F.toWorld(F.fountain.u, F.fountain.v);
      const df = Math.hypot(sim.pos.x - fc.x, sim.pos.y - fc.y);
      const minF = F.fountain.r + 1.05;
      if (df < minF && df > 1e-4) {
        const fnx = (sim.pos.x - fc.x) / df, fny = (sim.pos.y - fc.y) / df;
        sim.pos.x = fc.x + fnx * minF;
        sim.pos.y = fc.y + fny * minF;
        const vn = sim.vel.x * fnx + sim.vel.y * fny;
        if (vn < 0) {
          sim.vel.x -= vn * 1.18 * fnx;
          sim.vel.y -= vn * 1.18 * fny;
          sim.vel.x *= 0.95; sim.vel.y *= 0.95;
        }
      }
    }
  }

  ApexSim.Track = {
    WORLD_BOUNDS,
    SURFACES,
    SPAWN_ZONES,
    EXPRESSWAY_PTS,
    EXPRESSWAY_SEGS,
    EXPRESSWAY_LENGTH_M,
    STEP_M,
    TOLL_PLAZAS,
    HOUSE_COMPOUND,
    REST_AREA,
    TURNAROUND,
    ROAD_SEGMENTS,
    COLLIDERS,
    MADHWA_DATA,
    FARMHOUSE_DATA,
    getPointAtS,
    getExpresswayProfileAtS,
    isMedianOpenAtS,
    isExpresswayRailOpen,
    LEFT_COMMERCIAL_PLOTS,
    isLeftCommercialOpen,
    sampleExpressway,
    sampleHeightAndSurface,
    getGroundSample,
    resolveHighwayFacilityCollisions,
  };
})(window);
