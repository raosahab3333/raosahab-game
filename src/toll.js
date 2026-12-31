(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const M = ApexSim.Math;

  const DEFAULT_RATES = {
    car_suv: { label: "Car / SUV / Jeep", plaza_1: 95, plaza_2: 115 },
    lcv: { label: "Commercial (LCV)", plaza_1: 155, plaza_2: 185 },
    bus_truck: { label: "Bus / Truck", plaza_1: 315, plaza_2: 375 },
  };

  function cloneRates(rates) {
    return {
      car_suv: { ...rates.car_suv },
      lcv: { ...rates.lcv },
      bus_truck: { ...rates.bus_truck },
    };
  }

  function createTollState(spec) {
    const T = ApexSim.Track;
    const plazas = {};
    for (const pl of T.TOLL_PLAZAS) {
      plazas[pl.id] = {
        laneOpenFrac: new Float32Array(pl.lanes.length),
        broken: new Array(pl.lanes.length).fill(null),
        lock: { east: false, west: false },
        openLane: { east: -1, west: -1 },
      };
    }

    return {
      walletInr: 1500,
      paymentMethod: "fastag", // "fastag" | "manual"
      vehicleCategory: (spec && spec.tollCategory) || "car_suv",
      rates: cloneRates(DEFAULT_RATES),
      dieselPricePerL: 92,
      plazas,
      activePlazaId: null,
      activeLaneIdx: -1,
      pendingManual: null,     // { plazaId, plazaName, dir, laneIdx, laneLabel, fee }
      notice: null,            // { type: "ok"|"warn"|"info", title, detail, timer }
      lastReceipt: null,       // { id, plazaId, plazaName, dir, mode, laneLabel, category, categoryLabel, feeInr, balanceAfter, odometerKm, timeSec }
      receipts: [],
      atFuelStation: false,
      journey: {
        totalKm: T.EXPRESSWAY_LENGTH_M / 1000,
        onExpressway: false,
        corridorKm: 0,
        remainingKm: T.EXPRESSWAY_LENGTH_M / 1000,
        headingDir: "east",
        nextTollName: "Toll Plaza 1 (Km 18)",
        nextTollDistKm: 18.0,
      },
    };
  }

  function resetCrossingLatches(sim) {
    if (!sim || !sim.toll) return;
    for (const ps of Object.values(sim.toll.plazas)) {
      ps.lock.east = false;
      ps.lock.west = false;
      ps.openLane.east = -1;
      ps.openLane.west = -1;
      ps.laneOpenFrac.fill(0);
      if (ps.broken) ps.broken.fill(null);
    }
    sim.toll.pendingManual = null;
    sim.toll.activePlazaId = null;
    sim.toll.activeLaneIdx = -1;
    sim.toll.notice = null;
    sim.toll.atFuelStation = false;
  }

  function getTollFee(sim, plazaId, categoryOverride) {
    const t = sim.toll;
    const cat = categoryOverride || t.vehicleCategory || "car_suv";
    const row = t.rates[cat] || t.rates.car_suv;
    return Math.max(0, Math.round(row[plazaId] !== undefined ? row[plazaId] : 95));
  }

  function setTollRate(sim, category, plazaId, amountInr) {
    if (!sim || !sim.toll || !sim.toll.rates[category]) return;
    const val = Math.max(0, Math.min(2000, Math.round(Number(amountInr) || 0)));
    sim.toll.rates[category][plazaId] = val;
  }

  function setPaymentMethod(sim, mode) {
    if (!sim || !sim.toll) return;
    if (mode === "fastag" || mode === "manual") {
      sim.toll.paymentMethod = mode;
    }
  }

  function topUpWallet(sim, amountInr = 500) {
    if (!sim || !sim.toll) return 0;
    const add = Math.max(0, Math.round(Number(amountInr) || 0));
    sim.toll.walletInr = Math.round(sim.toll.walletInr + add);
    sim.toll.notice = {
      type: "ok",
      title: `WALLET RECHARGED +₹${add}`,
      detail: `New Balance: ₹${sim.toll.walletInr}`,
      timer: 4.5,
    };
    return sim.toll.walletInr;
  }

  function setWalletBalance(sim, amountInr) {
    if (!sim || !sim.toll) return;
    sim.toll.walletInr = Math.max(0, Math.round(Number(amountInr) || 0));
  }

  function completeTollTransaction(sim, plaza, lane, dir, modeLabel) {
    const t = sim.toll;
    const ps = t.plazas[plaza.id];
    const cat = t.vehicleCategory || "car_suv";
    const fee = getTollFee(sim, plaza.id, cat);

    if (t.walletInr < fee) {
      t.notice = {
        type: "warn",
        title: `INSUFFICIENT BALANCE · NEED ₹${fee}`,
        detail: `Wallet ₹${t.walletInr} is too low for ${plaza.shortName} (${lane.label}). Top up wallet to lift barrier.`,
        timer: 3.5,
      };
      return { ok: false, reason: "insufficient_balance", fee };
    }

    t.walletInr -= fee;
    ps.lock[dir] = true;
    ps.openLane[dir] = lane.laneIdx;
    t.pendingManual = null;

    const receipt = {
      id: `BD-${t.receipts.length + 1}-${plaza.id === "plaza_1" ? "18K" : "38K"}`,
      plazaId: plaza.id,
      plazaName: plaza.name,
      dir,
      mode: modeLabel,
      laneLabel: lane.label,
      category: cat,
      categoryLabel: (t.rates[cat] && t.rates[cat].label) || "Car / SUV",
      feeInr: fee,
      balanceAfter: t.walletInr,
      odometerKm: +(sim.drivetrain.odometerKm || 0).toFixed(2),
      timeSec: +sim.timeSec.toFixed(1),
    };
    t.lastReceipt = receipt;
    t.receipts.unshift(receipt);
    if (t.receipts.length > 20) t.receipts.pop();

    t.notice = {
      type: "ok",
      title: `${modeLabel} PAID ₹${fee} · BARRIER OPEN`,
      detail: `${plaza.shortName} (${lane.label}) · Bal: ₹${t.walletInr}`,
      timer: 5.5,
    };
    return { ok: true, receipt };
  }

  function payManualToll(sim) {
    if (!sim || !sim.toll) return { ok: false, reason: "no_toll_state" };
    const t = sim.toll;
    const p = t.pendingManual;
    if (!p) return { ok: false, reason: "not_at_manual_gate" };
    const plaza = ApexSim.Track.TOLL_PLAZAS.find((pl) => pl.id === p.plazaId);
    if (!plaza) return { ok: false, reason: "missing_plaza" };
    if (t.plazas[plaza.id].lock[p.dir]) {
      return { ok: false, reason: "already_charged" };
    }
    const lane = plaza.lanes[p.laneIdx];
    return completeTollTransaction(sim, plaza, lane, p.dir, "CASH");
  }

  function refuelAtStation(sim) {
    if (!sim || !sim.toll || !sim.toll.atFuelStation) {
      return { ok: false, reason: "not_at_fuel_station" };
    }
    const drv = sim.drivetrain;
    const cap = sim.spec.engine.fuelTankLiters;
    const missing = Math.max(0, cap - drv.fuelLiters);
    if (missing < 0.25) {
      sim.toll.notice = {
        type: "info",
        title: "TANK ALREADY FULL",
        detail: `${drv.fuelLiters.toFixed(1)} / ${cap} L Diesel`,
        timer: 3.0,
      };
      return { ok: true, addedL: 0, costInr: 0 };
    }
    const fullCost = Math.round(missing * sim.toll.dieselPricePerL);
    let paidCost = 0;
    let added = missing;
    if (sim.toll.walletInr >= fullCost) {
      sim.toll.walletInr -= fullCost;
      paidCost = fullCost;
      drv.fuelLiters = cap;
    } else if (sim.toll.walletInr >= 50) {
      added = Math.min(missing, sim.toll.walletInr / sim.toll.dieselPricePerL);
      paidCost = Math.round(added * sim.toll.dieselPricePerL);
      sim.toll.walletInr = Math.max(0, sim.toll.walletInr - paidCost);
      drv.fuelLiters = Math.min(cap, drv.fuelLiters + added);
    } else {
      sim.toll.notice = {
        type: "warn",
        title: "FUEL PUMP: LOW WALLET BALANCE",
        detail: `Need ₹${fullCost} for full refill (${missing.toFixed(1)} L). Top up wallet.`,
        timer: 3.5,
      };
      return { ok: false, reason: "insufficient_balance", costInr: fullCost };
    }
    sim.toll.notice = {
      type: "ok",
      title: `REFUELLED +${added.toFixed(1)} L · ₹${paidCost}`,
      detail: `Tank: ${drv.fuelLiters.toFixed(1)}/${cap} L · Bal: ₹${sim.toll.walletInr}`,
      timer: 4.5,
    };
    return { ok: true, addedL: +added.toFixed(2), costInr: paidCost };
  }

  function updateTollAndFacilities(sim, dt) {
    if (!sim || !sim.toll) return;
    const T = ApexSim.Track;
    const t = sim.toll;

    if (t.notice && t.notice.timer > 0) {
      t.notice.timer -= dt;
      if (t.notice.timer <= 0) t.notice = null;
    }

    const expSample = T.sampleExpressway(sim.pos.x, sim.pos.y);
    const j = t.journey;
    j.totalKm = +(T.EXPRESSWAY_LENGTH_M / 1000).toFixed(2);

    let sDist = 0;
    let lat = 0;
    if (expSample && expSample.sDist !== undefined) {
      j.onExpressway = true;
      sDist = expSample.sDist;
      lat = expSample.signedLat !== undefined ? expSample.signedLat : 0;
      const ptAtS = T.getPointAtS(sDist);
      const fwd = M.quatRotateVec(sim.quat, { x: 1, y: 0, z: 0 });
      const alignDot = fwd.x * ptAtS.tx + fwd.y * ptAtS.ty;
      j.headingDir = alignDot >= 0 ? "east" : "west";
      j.corridorKm = +(sDist / 1000).toFixed(3);
      j.remainingKm = j.headingDir === "east"
        ? +Math.max(0, j.totalKm - j.corridorKm).toFixed(3)
        : +j.corridorKm.toFixed(3);
    } else {
      j.onExpressway = false;
      j.corridorKm = 0;
      j.remainingKm = j.totalKm;
      j.headingDir = "east";
    }

    // Next Toll Plaza readout
    if (!j.onExpressway) {
      j.nextTollName = "Toll Plaza 1 (Km 18)";
      j.nextTollDistKm = 18.0;
    } else if (j.headingDir === "east") {
      if (sDist <= 18020) {
        j.nextTollName = "Toll Plaza 1 (Km 18)";
        j.nextTollDistKm = +Math.max(0, (18000 - sDist) / 1000).toFixed(2);
      } else if (sDist <= 38020) {
        j.nextTollName = "Toll Plaza 2 (Km 38)";
        j.nextTollDistKm = +Math.max(0, (38000 - sDist) / 1000).toFixed(2);
      } else {
        j.nextTollName = "Km 55 Turnaround";
        j.nextTollDistKm = +Math.max(0, (T.EXPRESSWAY_LENGTH_M - sDist) / 1000).toFixed(2);
      }
    } else {
      if (sDist >= 37980) {
        j.nextTollName = "Toll Plaza 2 (Km 38)";
        j.nextTollDistKm = +Math.max(0, (sDist - 38000) / 1000).toFixed(2);
      } else if (sDist >= 17980) {
        j.nextTollName = "Toll Plaza 1 (Km 18)";
        j.nextTollDistKm = +Math.max(0, (sDist - 18000) / 1000).toFixed(2);
      } else {
        j.nextTollName = "Km 0 Entrance";
        j.nextTollDistKm = +Math.max(0, sDist / 1000).toFixed(2);
      }
    }

    // Evaluate Plaza Detection, Automatic FASTag, Manual Cash Prompts & Boom Barrier Animation
    let activePlaza = null;
    let activeLane = -1;
    let nextPending = null;

    for (let pi = 0; pi < T.TOLL_PLAZAS.length; pi++) {
      const pl = T.TOLL_PLAZAS[pi];
      const ps = t.plazas[pl.id];
      const dxW = sim.pos.x - pl.pt.x;
      const dyW = sim.pos.y - pl.pt.y;
      const ds = dxW * pl.pt.tx + dyW * pl.pt.ty;
      const dlat = dxW * pl.pt.nx + dyW * pl.pt.ny;

      // Clear single-charge lock & repair broken barriers only when car has driven well clear (>420m away)
      if (Math.abs(ds) > 420) {
        ps.lock.east = false;
        ps.lock.west = false;
        ps.openLane.east = -1;
        ps.openLane.west = -1;
        if (ps.broken) {
          for (let bi = 0; bi < ps.broken.length; bi++) {
            if (ps.broken[bi]) ps.broken[bi] = null;
          }
        }
      }

      if (Math.abs(ds) <= 95 && Math.abs(dlat) <= 38) {
        activePlaza = pl.id;
        // Pick matching directional carriage lanes (-lat = east, +lat = west)
        const laneDir = dlat <= 0 ? "east" : "west";
        let bestLane = null;
        let bestDist = Infinity;
        for (let li = 0; li < pl.lanes.length; li++) {
          const ln = pl.lanes[li];
          if (ln.dir !== laneDir) continue;
          const ld = Math.abs(dlat - ln.latCenter);
          if (ld < bestDist) {
            bestDist = ld;
            bestLane = ln;
          }
        }
        if (bestLane && bestDist <= 2.25) {
          activeLane = bestLane.laneIdx;
          const distBeforeBarrier = laneDir === "east" ? (2.5 - ds) : (ds - (-2.5));
          const inDetectionZone = distBeforeBarrier <= 11 && distBeforeBarrier >= -3.5;
          const fee = getTollFee(sim, pl.id);

          if (inDetectionZone && !ps.lock[laneDir] && !(ps.broken && ps.broken[bestLane.laneIdx])) {
            const carSpdMps = Math.hypot(sim.vel ? sim.vel.x : 0, sim.vel ? sim.vel.y : 0);
            const useFastag = t.paymentMethod === "fastag" && bestLane.kind === "fastag" && carSpdMps <= 11.2;
            if (useFastag) {
              completeTollTransaction(sim, pl, bestLane, laneDir, "FASTag");
            } else if (carSpdMps <= 11.2) {
              nextPending = {
                plazaId: pl.id,
                plazaName: pl.shortName,
                dir: laneDir,
                laneIdx: bestLane.laneIdx,
                laneLabel: bestLane.label,
                fee,
                reason: bestLane.kind === "manual" ? "Manual Cash Lane" : "Manual Pay Mode",
              };
            }
          }
        }
      }

      // Smoothly animate each lane's boom barrier arm (open=1.0, closed=0.0) & broken barrier physics
      for (let li = 0; li < pl.lanes.length; li++) {
        const b = ps.broken && ps.broken[li];
        if (b && b.active && !b.settled) {
          b.timer += dt;
          b.vy -= 18.5 * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.z += b.vz * dt;
          b.rx += b.vrx * dt;
          b.ry += b.vry * dt;
          b.rz += b.vrz * dt;
          if (b.y <= -0.98) {
            b.y = -0.98;
            if (Math.abs(b.vy) > 1.35) {
              b.vy = -b.vy * 0.36;
              b.vx *= 0.62;
              b.vz *= 0.64;
              b.vrx *= 0.56;
              b.vry *= 0.58;
              b.vrz *= 0.54;
            } else {
              b.vy = 0;
              const damp = Math.exp(-5.8 * dt);
              b.vx *= damp;
              b.vz *= damp;
              b.vry *= damp;
              b.rx *= Math.exp(-8.0 * dt);
              b.rz *= Math.exp(-8.0 * dt);
              b.vrx = 0;
              b.vrz = 0;
              if (Math.hypot(b.vx, b.vz) < 0.08 && Math.abs(b.vry) < 0.08 && b.timer > 0.6) {
                b.vx = 0; b.vz = 0; b.vry = 0; b.rx = 0; b.rz = 0;
                b.settled = true;
              }
            }
          }
          continue;
        }
        const ln = pl.lanes[li];
        const isUnlocked = ps.lock[ln.dir] && (ps.openLane[ln.dir] === li) && Math.abs(ds) < 160;
        const target = isUnlocked ? 1.0 : 0.0;
        const cur = ps.laneOpenFrac[li];
        if (cur < target) ps.laneOpenFrac[li] = Math.min(target, cur + dt * 3.2);
        else if (cur > target) ps.laneOpenFrac[li] = Math.max(target, cur - dt * 1.4);
      }
    }

    t.activePlazaId = activePlaza;
    t.activeLaneIdx = activeLane;
    t.pendingManual = nextPending;

    // Check Km 30 Rest Area Functional Fuel Station proximity
    let atFuel = false;
    const ra = T.REST_AREA;
    if (Math.abs(sim.pos.x - ra.pt.x) <= 105 && Math.abs(sim.pos.y - ra.pt.y) <= 105) {
      const dxR = sim.pos.x - ra.pt.x;
      const dyR = sim.pos.y - ra.pt.y;
      const localS = ra.sCenter + dxR * ra.pt.tx + dyR * ra.pt.ty;
      const localLat = dxR * ra.pt.nx + dyR * ra.pt.ny;
      for (let fz = 0; fz < ra.fuelZones.length; fz++) {
        const zone = ra.fuelZones[fz];
        if (localS >= zone.sMin && localS <= zone.sMax && localLat >= zone.latMin && localLat <= zone.latMax) {
          atFuel = true;
          break;
        }
      }
    }
    t.atFuelStation = atFuel;
    void lat;
  }

  ApexSim.Toll = {
    DEFAULT_RATES,
    createTollState,
    resetCrossingLatches,
    getTollFee,
    setTollRate,
    setPaymentMethod,
    topUpWallet,
    setWalletBalance,
    payManualToll,
    refuelAtStation,
    updateTollAndFacilities,
  };
})(window);
