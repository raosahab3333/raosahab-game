(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});

  /**
   * Authoritative per-vehicle Developer Studio calibration configurations.
   * One central source of truth: loaded before main.js and applied deterministically.
   * Bump calibrationVersion whenever built-in defaults change so stale browser
   * localStorage overrides from older versions never double-apply.
   */
  ApexSim.CALIBRATIONS = {
    swaraj_855: {
      vehicleId: "swaraj_855",
      calibrationVersion: 353,
      settings: {
        flx: 0.0,
        frx: 0.0,
        rlx: -0.104,
        rrx: -0.104,
        flw: 1.0,
        frw: 1.0,
        rlw: 1.0,
        rrw: 1.0,
        y: 0.792,
        z: -0.460,
        t: 1.867,
        fy: -0.016,
        fs: 1.0,
        ry: -0.076,
        rs: 1.0,
        "rpm-x": 0.2395,
        "rpm-y": 0.0515,
        "spd-x": 0.4145,
        "spd-y": 0.0520,
      },
    },
    hero_splendor: {
      vehicleId: "hero_splendor",
      calibrationVersion: 371,
      settings: {
        flz: -0.9594,
        rlz: 0.5706,
        flx: 0.0,
        frx: 0.0,
        rlx: 0.0,
        rrx: 0.0,
        flw: 0.665,
        frw: 1.0,
        rlw: 0.570,
        rrw: 0.850,
        y: 0.072,
        z: -0.033,
        t: 0.560,
        fy: 0.012,
        fs: 1.150,
        ry: 0.088,
        rs: 1.185,
        "rider-y": 0.0,
        "rpm-x": 0.2395,
        "rpm-y": 0.0515,
        "spd-x": 0.4145,
        "spd-y": 0.0520,
      },
    },
    maruti_fronx: {
      vehicleId: "maruti_fronx",
      calibrationVersion: 410,
      settings: {
        flz: -1.135,
        rlz: 1.28,
        flx: 0.0,
        frx: 0.0,
        rlx: 0.0,
        rrx: 0.0,
        flw: 1.115,
        frw: 1.115,
        rlw: 1.115,
        rrw: 1.115,
        y: 0.3992,
        z: 0.15,
        t: 1.388,
        fy: 0.0,
        fs: 1.215,
        ry: 0.054,
        rs: 1.125,
        "rider-y": 0.0,
        "rpm-x": -0.088,
        "rpm-y": -0.0075,
        "spd-x": 0.087,
        "spd-y": -0.007,
      },
    },
  };
})(window);
