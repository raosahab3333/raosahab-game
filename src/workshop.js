(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const M = ApexSim.Math;

  const STORAGE_KEY = "bharatdrive_workshop_saves_v1";

  const WORKSHOP_PRESETS = [
    { id: "stock", label: "Stock", patch: {} },
    {
      id: "road",
      label: "Road",
      patch: {
        compound: "highway_touring", tireWidthMm: 255, sidewallPct: 55, wheelDiameterIn: 19,
        psiCorners: [35, 35, 35, 35], rideHeightFrontMm: -15, rideHeightRearMm: -15,
        springFrontKNm: 62, springRearKNm: 64, arbFrontKNm: 20, arbRearKNm: 15,
        compDampMult: 1.15, rebDampMult: 1.15, suspMode: "normal",
        ecuMap: "stage1", turboBoostBar: 1.55, powerMult: 1.04, finalDrive: 3.55,
        paintColor: "#121419", bullBar: "none", snorkel: false, roofRack: "none", roofLightBar: false,
      },
    },
    {
      id: "sport",
      label: "Sport",
      patch: {
        compound: "highway_touring", tireWidthMm: 275, sidewallPct: 50, wheelDiameterIn: 20,
        psiCorners: [36, 36, 35, 35], tireGripMult: 1.08,
        rideHeightFrontMm: -28, rideHeightRearMm: -24, springFrontKNm: 78, springRearKNm: 82,
        arbFrontKNm: 32, arbRearKNm: 24, compDampMult: 1.35, rebDampMult: 1.35, suspMode: "sport",
        camberFrontDeg: -1.4, camberRearDeg: -0.9,
        ecuMap: "stage2", turboBoostBar: 1.85, powerMult: 1.08, limiterRpm: 5150, throttleResponse: 1.3,
        exhaustType: "sport", gearboxMode: "manual", shiftTimeSec: 0.14, finalDrive: 3.45,
        brakeForceMult: 1.25, absMode: "track", escMode: "sport", massOffsetKg: -85,
        grilleStyle: "blackout", windowTint: 0.65, wheelStyle: "multi_spoke", wheelColor: "#2b303a",
        wheelOffsetMm: 15, clusterTheme: "trailhead", paintColor: "#181c24",
      },
    },
    {
      id: "desert_runner",
      label: "Desert Runner",
      patch: {
        compound: "all_terrain", tireWidthMm: 295, sidewallPct: 65, wheelDiameterIn: 17,
        psiCorners: [22, 22, 22, 22], tireGripMult: 1.05,
        rideHeightFrontMm: 55, rideHeightRearMm: 50, springFrontKNm: 50, springRearKNm: 54,
        compDampMult: 1.25, rebDampMult: 1.05, maxTravelMm: 300, suspMode: "offroad",
        ecuMap: "stage1", turboBoostBar: 1.68, coolingMult: 1.35, finalDrive: 4.10,
        skidPlate: "aluminum", bullBar: "nudge", auxFrontLeds: true, roofLightBar: true,
        fenderFlares: "wide", wheelStyle: "offroad_matte", wheelColor: "#92784f", wheelOffsetMm: 20,
        paintColor: "#9e8560", metallic: 0.35, gloss: 0.68,
      },
    },
    {
      id: "rock_crawler",
      label: "Rock Crawler",
      patch: {
        compound: "off_road", tireWidthMm: 305, sidewallPct: 72, wheelDiameterIn: 17,
        psiCorners: [18, 18, 18, 18], tireGripMult: 1.12,
        rideHeightFrontMm: 75, rideHeightRearMm: 75, springFrontKNm: 44, springRearKNm: 48,
        arbFrontKNm: 4, arbRearKNm: 4, maxTravelMm: 335, compDampMult: 0.85, rebDampMult: 0.9, suspMode: "offroad",
        finalDrive: 4.56, lowRangeRatio: 3.15, rearDiffType: "locked", frontDiffType: "locked",
        bullBar: "winch_bumper", rearBumper: "heavy", skidPlate: "steel", rockSliders: true,
        diffGuard: true, fuelGuard: true, rollCage: true, snorkel: true, spareCarrier: true,
        auxFrontLeds: true, roofLightBar: true, wheelStyle: "steel_beadlock", wheelColor: "#1f2329",
        wheelOffsetMm: 25, paintColor: "#1e3226", metallic: 0.3, gloss: 0.55,
      },
    },
    {
      id: "mud_bogger",
      label: "Mud Bogger",
      patch: {
        compound: "mud_terrain", tireWidthMm: 315, sidewallPct: 70, wheelDiameterIn: 17,
        psiCorners: [17, 17, 17, 17], tireGripMult: 1.10,
        rideHeightFrontMm: 70, rideHeightRearMm: 70, maxTravelMm: 310, suspMode: "offroad",
        ecuMap: "stage2", turboBoostBar: 1.80, finalDrive: 4.30, lowRangeRatio: 2.9,
        rearDiffType: "locked", tcsLevel: 0, escMode: "off",
        bullBar: "winch_bumper", rearBumper: "heavy", snorkel: true, rockSliders: true,
        mudFlaps: true, roofRack: "expedition", roofLightBar: true,
        wheelStyle: "steel_beadlock", wheelColor: "#1a1c20", wheelOffsetMm: 30, paintColor: "#6d1a1a",
      },
    },
    {
      id: "snow",
      label: "Snow",
      patch: {
        compound: "snow", tireWidthMm: 255, sidewallPct: 62, wheelDiameterIn: 18,
        psiCorners: [27, 27, 27, 27], rideHeightFrontMm: 25, rideHeightRearMm: 25,
        suspMode: "comfort", absMode: "street", tcsLevel: 3, escMode: "on",
        headlightStyle: "warm_rally", auxFrontLeds: true, roofLightBar: true, fogColor: "amber",
        paintColor: "#dfe5ed", metallic: 0.45, gloss: 0.88, wheelColor: "#333942",
      },
    },
    {
      id: "drift",
      label: "Drift",
      patch: {
        compound: "highway_touring", tireWidthMm: 265, sidewallPct: 48, wheelDiameterIn: 19,
        psiCorners: [34, 34, 42, 42], rideHeightFrontMm: -25, rideHeightRearMm: -20,
        springFrontKNm: 76, springRearKNm: 72, arbFrontKNm: 30, arbRearKNm: 38,
        camberFrontDeg: -2.6, camberRearDeg: -0.4, ackermannPct: 45, suspMode: "sport",
        ecuMap: "race", turboBoostBar: 1.95, limiterRpm: 5300, gearboxMode: "manual",
        rearDiffType: "locked", absMode: "off", tcsLevel: 0, escMode: "off", steerAssist: false,
        exhaustType: "straight", massOffsetKg: -140, wheelColor: "#d97706", paintColor: "#14161b",
      },
    },
    {
      id: "overland",
      label: "Overland",
      patch: {
        compound: "all_terrain", tireWidthMm: 265, sidewallPct: 65, wheelDiameterIn: 17,
        psiCorners: [30, 30, 31, 31], rideHeightFrontMm: 40, rideHeightRearMm: 45,
        springFrontKNm: 62, springRearKNm: 76, maxTravelMm: 270, suspMode: "offroad",
        roofLoadKg: 45, cargoKg: 85, recoveryGearKg: 35, spareWheelMounted: true,
        bullBar: "winch_bumper", skidPlate: "steel", rockSliders: true, roofRack: "expedition",
        roofLightBar: true, auxFrontLeds: true, snorkel: true, spareCarrier: true,
        coolingMult: 1.25, paintColor: "#2b382c", metallic: 0.4, gloss: 0.72,
      },
    },
    { id: "custom", label: "Custom", patch: null },
  ];

  const WORKSHOP_TABS = [
    {
      id: "engine",
      label: "Engine",
      desc: "ECU calibration, turbocharger boost, torque delivery, RPM limit & thermal cooling.",
      fields: [
        { key: "ecuMap", label: "ECU Mapping", type: "select", options: [
          { value: "stock", label: "Factory Z8L mHawk" },
          { value: "eco", label: "Eco Torque Saver (-14%)" },
          { value: "stage1", label: "Stage 1 Remap (+14%)" },
          { value: "stage2", label: "Stage 2 Performance (+28%)" },
          { value: "race", label: "Race Spec High-Flow (+42%)" },
        ]},
        { key: "turboBoostBar", label: "Turbo Boost Target", type: "range", min: 0.6, max: 2.2, step: 0.05, unit: "bar" },
        { key: "powerMult", label: "Fuel & Timing Trim", type: "range", min: 0.8, max: 1.35, step: 0.02, unit: "x" },
        { key: "limiterRpm", label: "RPM Rev Limiter", type: "range", min: 4200, max: 7600, step: 50, unit: "RPM" },
        { key: "throttleResponse", label: "Throttle Response", type: "range", min: 0.7, max: 1.6, step: 0.05, unit: "x" },
        { key: "coolingMult", label: "Intercooler / Cooling", type: "range", min: 0.7, max: 1.6, step: 0.05, unit: "x" },
        { key: "exhaustType", label: "Exhaust System", type: "select", options: [
          { value: "stock", label: "Factory DPF + Muffler" },
          { value: "sport", label: "Free-Flow Sport (+4%)" },
          { value: "straight", label: "Straight Pipe (+7%)" },
        ]},
      ],
    },
    {
      id: "drive",
      label: "Drive",
      desc: "Gearbox mode, ratios, differentials, AWD split & low-range gearing.",
      fields: [
        { key: "gearboxMode", label: "Transmission Mode", type: "select", options: [
          { value: "auto", label: "6-Speed Automatic" },
          { value: "manual", label: "6-Speed Manual (Z / X)" },
        ]},
        { key: "finalDrive", label: "Final Drive Ratio", type: "range", min: 2.9, max: 4.88, step: 0.05, unit: ":1" },
        { key: "lowRangeRatio", label: "4L Low-Range Ratio", type: "range", min: 1.8, max: 3.5, step: 0.05, unit: ":1" },
        { key: "centerFrontSplitPct", label: "AWD Front Split", type: "range", min: 20, max: 50, step: 2, unit: "%" },
        { key: "rearDiffType", label: "Rear Differential", type: "select", options: [
          { value: "open", label: "Open" },
          { value: "clutch_lsd", label: "MLD Mechanical LSD" },
          { value: "torsen", label: "Torsen Helical LSD" },
          { value: "locked", label: "Full Spool / Locked" },
        ]},
        { key: "frontDiffType", label: "Front Differential", type: "select", options: [
          { value: "open", label: "Open (BLD Assist)" },
          { value: "clutch_lsd", label: "Clutch LSD" },
          { value: "locked", label: "Locked Diff" },
        ]},
        { key: "shiftTimeSec", label: "Gear Shift Delay", type: "range", min: 0.08, max: 0.35, step: 0.02, unit: "s" },
        { key: "clutchMaxTorqueNm", label: "Driveline Torque Cap", type: "range", min: 550, max: 1800, step: 50, unit: "Nm" },
        { key: "gear1Ratio", label: "1st Gear Ratio", type: "range", min: 2.8, max: 5.2, step: 0.05, unit: ":1" },
        { key: "gear2Ratio", label: "2nd Gear Ratio", type: "range", min: 1.8, max: 3.2, step: 0.04, unit: ":1" },
        { key: "gear3Ratio", label: "3rd Gear Ratio", type: "range", min: 1.15, max: 2.1, step: 0.03, unit: ":1" },
        { key: "gear4Ratio", label: "4th Gear Ratio", type: "range", min: 0.85, max: 1.5, step: 0.02, unit: ":1" },
        { key: "gear5Ratio", label: "5th Gear Ratio", type: "range", min: 0.65, max: 1.2, step: 0.02, unit: ":1" },
        { key: "gear6Ratio", label: "6th Gear Ratio", type: "range", min: 0.50, max: 1.05, step: 0.02, unit: ":1" },
        { key: "gear7Ratio", label: "7th Gear Ratio", type: "range", min: 0.50, max: 0.95, step: 0.02, unit: ":1" },
        { key: "gear8Ratio", label: "8th Gear Ratio", type: "range", min: 0.45, max: 0.85, step: 0.02, unit: ":1" },
      ],
    },
    {
      id: "suspension",
      label: "Suspension",
      desc: "Ride height, spring stiffness, Frequency Selective Damping, travel & anti-roll bars.",
      fields: [
        { key: "suspMode", label: "Damper Mapping", type: "select", options: [
          { value: "comfort", label: "Comfort Cruise" },
          { value: "normal", label: "Factory Normal (FSD)" },
          { value: "sport", label: "Sport Firm" },
          { value: "offroad", label: "Off-Road Articulation" },
        ]},
        { key: "rideHeightFrontMm", label: "Front Ride Height", type: "range", min: -40, max: 90, step: 5, unit: "mm" },
        { key: "rideHeightRearMm", label: "Rear Ride Height", type: "range", min: -40, max: 90, step: 5, unit: "mm" },
        { key: "springFrontKNm", label: "Front Springs", type: "range", min: 30, max: 105, step: 2, unit: "kN/m" },
        { key: "springRearKNm", label: "Rear Springs", type: "range", min: 30, max: 110, step: 2, unit: "kN/m" },
        { key: "compDampMult", label: "Compression Damping", type: "range", min: 0.6, max: 1.8, step: 0.05, unit: "x" },
        { key: "rebDampMult", label: "Rebound Damping", type: "range", min: 0.6, max: 1.8, step: 0.05, unit: "x" },
        { key: "maxTravelMm", label: "Suspension Travel", type: "range", min: 150, max: 350, step: 5, unit: "mm" },
        { key: "arbFrontKNm", label: "Front Anti-Roll Bar", type: "range", min: 0, max: 55, step: 1, unit: "kN/m" },
        { key: "arbRearKNm", label: "Rear Anti-Roll Bar", type: "range", min: 0, max: 55, step: 1, unit: "kN/m" },
        { key: "camberFrontDeg", label: "Front Camber", type: "range", min: -3.5, max: 0.5, step: 0.1, unit: "°" },
        { key: "camberRearDeg", label: "Rear Camber", type: "range", min: -2.5, max: 0.5, step: 0.1, unit: "°" },
      ],
    },
    {
      id: "tyres",
      label: "Tyres",
      desc: "Tread compound, section width, sidewall profile, inflation PSI & grip characteristics.",
      fields: [
        { key: "compound", label: "Tyre Compound", type: "select", options: Object.values(ApexSim.TIRE_COMPOUNDS).map((c) => ({ value: c.id, label: c.label })) },
        { key: "tireWidthMm", label: "Section Width", type: "range", min: 225, max: 325, step: 5, unit: "mm" },
        { key: "sidewallPct", label: "Sidewall Profile", type: "range", min: 45, max: 75, step: 5, unit: "%" },
        { key: "coldPsiFront", label: "Front Cold Pressure", type: "range", min: 16, max: 45, step: 1, unit: "PSI" },
        { key: "coldPsiRear", label: "Rear Cold Pressure", type: "range", min: 16, max: 45, step: 1, unit: "PSI" },
        { key: "tireGripMult", label: "Compound Grip Trim", type: "range", min: 0.85, max: 1.25, step: 0.02, unit: "x" },
      ],
    },
    {
      id: "brakes",
      label: "Brakes",
      desc: "Hydraulic caliper torque, front/rear balance, cooling ducts, ABS & handbrake.",
      fields: [
        { key: "brakeForceMult", label: "Brake Clamping Force", type: "range", min: 0.75, max: 1.5, step: 0.05, unit: "x" },
        { key: "brakeBiasPct", label: "Front Brake Balance", type: "range", min: 50, max: 75, step: 1, unit: "%" },
        { key: "brakeCoolingMult", label: "Rotor Cooling", type: "range", min: 0.6, max: 1.8, step: 0.05, unit: "x" },
        { key: "absMode", label: "ABS Calibration", type: "select", options: [
          { value: "off", label: "OFF (Full Wheel Lock)" },
          { value: "street", label: "Street" },
          { value: "track", label: "Sport / Track" },
        ]},
        { key: "handbrakeMult", label: "Handbrake Strength", type: "range", min: 0.7, max: 1.6, step: 0.05, unit: "x" },
      ],
    },
    {
      id: "weight",
      label: "Weight",
      desc: "Chassis weight reduction, axle ballast, roof payload & overland equipment.",
      fields: [
        { key: "massOffsetKg", label: "Body Weight / Strip", type: "range", min: -250, max: 300, step: 10, unit: "kg" },
        { key: "frontWeightBiasPct", label: "Base Front Bias", type: "range", min: 45, max: 58, step: 1, unit: "%" },
        { key: "frontBallastKg", label: "Front Ballast", type: "range", min: -100, max: 150, step: 10, unit: "kg" },
        { key: "rearBallastKg", label: "Rear Ballast", type: "range", min: -100, max: 150, step: 10, unit: "kg" },
        { key: "roofLoadKg", label: "Roof Rack Cargo", type: "range", min: 0, max: 120, step: 5, unit: "kg" },
        { key: "cargoKg", label: "Boot Cargo", type: "range", min: 0, max: 250, step: 10, unit: "kg" },
        { key: "recoveryGearKg", label: "Recovery Kit", type: "range", min: 0, max: 80, step: 5, unit: "kg" },
        { key: "spareWheelMounted", label: "Full-Size Spare (28 kg)", type: "check" },
      ],
    },
    {
      id: "armour",
      label: "Armour",
      desc: "Underbody protection, steel bull bars, sliders & off-road recovery hardware.",
      fields: [
        { key: "bullBar", label: "Front Bull Bar", type: "select", options: [
          { value: "none", label: "Factory Bumper" },
          { value: "nudge", label: "Steel Nudge Bar (+24 kg)" },
          { value: "winch_bumper", label: "Heavy Winch Bumper (+58 kg)" },
        ]},
        { key: "rearBumper", label: "Rear Protection", type: "select", options: [
          { value: "stock", label: "Factory Cladding" },
          { value: "heavy", label: "Heavy Steel Step (+36 kg)" },
        ]},
        { key: "skidPlate", label: "Underbody Skid Plate", type: "select", options: [
          { value: "stock", label: "Standard Guard" },
          { value: "aluminum", label: "5mm Aluminum Bash (+14 kg)" },
          { value: "steel", label: "Heavy Steel Plate (+28 kg)" },
        ]},
        { key: "rockSliders", label: "Steel Rock Sliders (+32 kg)", type: "check" },
        { key: "diffGuard", label: "Differential Skid Guard", type: "check" },
        { key: "fuelGuard", label: "Fuel Tank Armour", type: "check" },
        { key: "recoveryPoints", label: "Rated Recovery Hooks", type: "check" },
        { key: "rollCage", label: "Interior Roll Cage (+48 kg)", type: "check" },
      ],
    },
    {
      id: "exterior",
      label: "Exterior",
      desc: "Paint finish, window tint, grille styling, snorkel, roof rack & body trim.",
      fields: [
        { key: "paintColor", label: "Body Paint", type: "color", swatches: ["#0b0b0d", "#dfe5ed", "#1e3226", "#6d1a1a", "#9e8560", "#2f3d52"] },
        { key: "metallic", label: "Metallic Flake", type: "range", min: 0, max: 1, step: 0.05, unit: "" },
        { key: "gloss", label: "Clearcoat Gloss", type: "range", min: 0.2, max: 1, step: 0.05, unit: "" },
        { key: "windowTint", label: "Window Tint", type: "range", min: 0, max: 0.85, step: 0.05, unit: "" },
        { key: "grilleStyle", label: "Front Grille Finish", type: "select", options: [
          { value: "chrome", label: "Z8L Chrome Slats" },
          { value: "blackout", label: "Stealth Blackout" },
          { value: "matte", label: "Matte Gunmetal" },
        ]},
        { key: "roofRack", label: "Roof Rack", type: "select", options: [
          { value: "none", label: "Factory Flush Rails" },
          { value: "expedition", label: "Expedition Roof Rack" },
        ]},
        { key: "snorkel", label: "Raised Air Snorkel (+0.45m wading)", type: "check" },
        { key: "spareCarrier", label: "Tailgate Spare Wheel Carrier", type: "check" },
        { key: "bonnetScoop", label: "Bonnet Intake Trim", type: "check" },
        { key: "mudFlaps", label: "Off-Road Mud Flaps", type: "check" },
      ],
    },
    {
      id: "wheels",
      label: "Wheels",
      desc: "Alloy/steel wheel styles, rim diameter, track spacers & finishes.",
      fields: [
        { key: "wheelStyle", label: "Wheel Design", type: "select", options: [
          { value: "z8l_diamond", label: "18\" Z8L Diamond-Cut" },
          { value: "offroad_matte", label: "Matte Trail Alloy" },
          { value: "steel_beadlock", label: "Steel Beadlock" },
          { value: "multi_spoke", label: "Sport Multi-Spoke" },
        ]},
        { key: "wheelColor", label: "Wheel Finish", type: "color", swatches: ["#d6dbe3", "#2b303a", "#16181c", "#92784f", "#d97706"] },
        { key: "wheelDiameterIn", label: "Wheel Diameter", type: "range", min: 17, max: 22, step: 1, unit: "in" },
        { key: "wheelOffsetMm", label: "Track Wheel Spacers", type: "range", min: 0, max: 40, step: 5, unit: "mm" },
      ],
    },
    {
      id: "lighting",
      label: "Lighting",
      desc: "Headlight projector tint, bumper LED pods, roof light bar & fog bulbs.",
      fields: [
        { key: "headlightStyle", label: "Headlight Beam", type: "select", options: [
          { value: "xenon", label: "Factory Dual-LED 5500K" },
          { value: "ice_led", label: "Ice White 6500K" },
          { value: "warm_rally", label: "Warm All-Weather 4300K" },
        ]},
        { key: "fogColor", label: "Fog Lamp Tone", type: "select", options: [
          { value: "white", label: "Crisp White LED" },
          { value: "amber", label: "Selective Yellow" },
        ]},
        { key: "auxFrontLeds", label: "Aux Front LED Pods", type: "check" },
        { key: "roofLightBar", label: "Roof LED Light Bar", type: "check" },
        { key: "roofWorkLights", label: "Roof Side Work Lamps", type: "check" },
        { key: "rearWorkLights", label: "Rear Recovery Floods", type: "check" },
      ],
    },
    {
      id: "interior",
      label: "Interior",
      desc: "Cabin upholstery, steering trim, dashboard finish & instrument theme.",
      fields: [
        { key: "seatMaterial", label: "Seat Upholstery", type: "select", options: [
          { value: "leather_tan", label: "Coffee Tan Leatherette" },
          { value: "leather_black", label: "Stealth Black Leather" },
          { value: "alcantara", label: "Charcoal Alcantara" },
          { value: "canvas", label: "Expedition Canvas" },
        ]},
        { key: "dashFinish", label: "Dashboard Trim", type: "select", options: [
          { value: "piano", label: "Brushed & Piano Black" },
          { value: "alu", label: "Satin Aluminum" },
          { value: "carbon", label: "Matte Carbon Weave" },
        ]},
        { key: "clusterTheme", label: "Digital Cluster Theme", type: "select", options: [
          { value: "adrenox", label: "AdrenoX Blue" },
          { value: "trailhead", label: "Trailhead Orange" },
          { value: "ice", label: "Arctic Ice" },
        ]},
        { key: "steeringStyle", label: "Steering Wheel", type: "select", options: [
          { value: "leather", label: "Factory Leather" },
          { value: "sport", label: "Sport Contoured" },
        ]},
        { key: "dashGrabHandle", label: "Passenger Grab Handle", type: "check" },
      ],
    },
    {
      id: "electronics",
      label: "Electronics",
      desc: "Driver aid calibrations, cruise assist & steering assist tuning.",
      fields: [
        { key: "absMode", label: "ABS Calibration", type: "select", options: [
          { value: "off", label: "OFF" },
          { value: "street", label: "Street" },
          { value: "track", label: "Track" },
        ]},
        { key: "tcsLevel", label: "TCS Intervention", type: "select", options: [
          { value: 0, label: "OFF" },
          { value: 1, label: "Level 1 (Mild)" },
          { value: 2, label: "Level 2 (Standard)" },
          { value: 3, label: "Level 3 (Strict)" },
        ]},
        { key: "escMode", label: "ESC Stability", type: "select", options: [
          { value: "off", label: "OFF" },
          { value: "sport", label: "Sport" },
          { value: "on", label: "ON" },
        ]},
        { key: "steerAssist", label: "Steering Assistance", type: "check" },
        { key: "cruiseEnabled", label: "Cruise Control Module", type: "check" },
        { key: "defaultTerrainMode", label: "Default 4XPLOR Mode", type: "select", options: [
          { value: "normal", label: "Normal" },
          { value: "snow", label: "Snow" },
          { value: "mud", label: "Mud" },
          { value: "sand", label: "Sand" },
        ]},
      ],
    },
  ];

  /**
   * Computes deterministic physics-model estimates for Stock vs Current configuration.
   */
  function computeEstimates(spec, setup) {
    const eng = spec.engine;
    const drv = spec.drivetrain;
    const wheelR = spec.tires.front.radiusM || 0.382;
    const mass = spec.chassis.massKg || 2050;
    const boost = eng.turbo ? eng.turbo.maxBoostBar : 0;
    const pwrMult = eng.powerMult || 1.0;

    // Sample peak power (PS) and peak torque (Nm) across engine torque curve
    let peakTorque = 0;
    let peakKw = 0;
    const turboPeakMult = eng.turbo ? (1 + Math.max(0, boost) * eng.turbo.torqueGainPerBar) : 1.0;
    for (let rpm = eng.idleRpm; rpm <= eng.limiterRpm; rpm += 150) {
      const t = M.sampleCurve(eng.torqueCurve, rpm) * turboPeakMult * pwrMult;
      peakTorque = Math.max(peakTorque, t);
      const kw = (t * (rpm * Math.PI / 30)) / 1000;
      peakKw = Math.max(peakKw, kw);
    }
    const horsepowerPs = Math.round(peakKw * 1.35962);
    const torqueNm = Math.round(peakTorque);

    // Top speed limited by drag-power equilibrium & 6th gear limiter
    const dragFactor = 0.5 * 1.225 * spec.aero.cd * spec.aero.frontalArea;
    const aeroVmaxMps = Math.pow((peakKw * 1000 * drv.efficiency) / Math.max(0.2, dragFactor), 1 / 3);
    const gearTopRatio = Math.abs(drv.gearRatios[drv.gearRatios.length - 1] * drv.finalDrive);
    const mechVmaxMps = ((eng.limiterRpm * Math.PI / 30) / Math.max(0.8, gearTopRatio)) * wheelR;
    const topSpeedKmh = Math.round(Math.min(aeroVmaxMps, mechVmaxMps) * 3.6);

    // Acceleration estimates (0-60 and 0-100 km/h)
    const wheelTractionBonus = drv.driveType === "RWD" ? 0.92 : 1.04;
    const comp = ApexSim.TIRE_COMPOUNDS[spec.tires.compound] || ApexSim.TIRE_COMPOUNDS.all_terrain;
    const gripScale = M.clamp((comp.muXPeak || 1.0) * (setup.tireGripMult || 1.0), 0.75, 1.35);
    const pwrToWt = (peakKw * drv.efficiency) / (mass / 1000);
    const gearLaunchBoost = M.clamp((drv.gearRatios[1] * drv.finalDrive) / (4.17 * 3.73), 0.85, 1.25);
    const t0to60 = +(4.2 * Math.pow(76 / Math.max(35, pwrToWt), 0.72) / (wheelTractionBonus * Math.pow(gripScale, 0.3) * Math.pow(gearLaunchBoost, 0.25))).toFixed(1);
    const t0to100 = +(9.8 * Math.pow(76 / Math.max(35, pwrToWt), 0.80) / (wheelTractionBonus * Math.pow(gripScale, 0.2))).toFixed(1);

    // Max climb % based on low-range torque / weight / off-road grip
    const maxTotalRatio = drv.gearRatios[1] * drv.finalDrive * (drv.lowRangeRatio || 2.48);
    const maxWheelForceN = (peakTorque * maxTotalRatio * drv.efficiency) / wheelR;
    const offroadGrip = ((comp.offroadGrip && comp.offroadGrip.dirt) || 1.0) * gripScale * 0.72;
    const gradeRatio = Math.min(offroadGrip, maxWheelForceN / (mass * M.GRAVITY));
    const maxClimbPct = Math.round(M.clamp(Math.tan(Math.asin(M.clamp(gradeRatio, 0.1, 0.9))) * 100, 28, 120));

    // Clearance & wading depth
    const baseClearMm = spec.dimensions.groundClearanceMm || 187;
    const stockRefR = spec.modelId === "defender_110" ? 0.409 : 0.382;
    const wheelLiftMm = (wheelR - stockRefR) * 1000;
    const suspLiftMm = ((setup.rideHeightFrontMm || 0) + (setup.rideHeightRearMm || 0)) * 0.5;
    const clearanceCm = Math.round((baseClearMm + wheelLiftMm + suspLiftMm) / 10);
    const wadingM = +((0.55 + Math.max(0, clearanceCm - 18) * 0.01 + (setup.snorkel ? 0.45 : 0))).toFixed(2);

    const avgPsi = Math.round(((setup.coldPsiFront || 33) + (setup.coldPsiRear || 33)) * 0.5);
    const travelMm = Math.round((spec.suspension.front.maxTravelM || 0.215) * 1000);

    return {
      t0to60,
      t0to100,
      topSpeedKmh,
      maxClimbPct,
      clearanceCm,
      wadingM,
      horsepowerPs,
      torqueNm,
      weightKg: Math.round(mass),
      avgPsi,
      travelMm,
    };
  }

  function loadSavedConfigs() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function persistSavedConfigs(map) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function saveConfig(name, setup) {
    const cleanName = String(name || "").trim();
    if (!cleanName) return false;
    const all = loadSavedConfigs();
    all[cleanName] = JSON.parse(JSON.stringify(setup));
    persistSavedConfigs(all);
    return true;
  }

  function deleteConfig(name) {
    const all = loadSavedConfigs();
    if (!all[name]) return false;
    delete all[name];
    persistSavedConfigs(all);
    return true;
  }

  ApexSim.Workshop = {
    WORKSHOP_PRESETS,
    WORKSHOP_TABS,
    computeEstimates,
    loadSavedConfigs,
    saveConfig,
    deleteConfig,
  };
})(window);
