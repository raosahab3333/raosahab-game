// Bharat by Vishal Yadav — Garage-Integrated Device Coin Economy & Free Preview
// Single source of truth: IndexedDB ("bharat_shop_db" / store "wallet" / key "state").
// No separate shop overlay or shop button — integrates directly into the existing garage.
(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const FREE_VEHICLE_ID = "scorpio_n_z8l_4wd";
  const GLB_CACHE_NAME = "bharatdrive-glb-v2";
  const IDB_NAME = "bharat_shop_db";
  const IDB_STORE = "wallet";
  const IDB_KEY = "state";
  const COINS_PER_KM = 10;
  const HIGH_SPEED_THRESHOLD_KMH = 150;
  const HIGH_SPEED_INTERVAL_SEC = 10;
  const HIGH_SPEED_REWARD = 5;
  const CLOSE_OVERTAKE_REWARD = 5;

  const CATALOGUE = Object.freeze([
    Object.freeze({ order: 1, id: "scorpio_n_z8l_4wd", name: "Mahindra Scorpio-N", price: 0, free: true, assetUrl: "assets/vehicles/scorpio_n.glb" }),
    Object.freeze({ order: 2, id: "maruti_swift", name: "Maruti Suzuki Swift", price: 2000, free: false, assetUrl: "assets/vehicles/maruti_swift.glb" }),
    Object.freeze({ order: 3, id: "hero_splendor", name: "Hero Splendor Modified", price: 2000, free: false, assetUrl: "assets/vehicles/hero_splendor.glb" }),
    Object.freeze({ order: 4, id: "maruti_baleno", name: "Maruti Suzuki Baleno", price: 2200, free: false, assetUrl: "assets/vehicles/maruti_baleno.glb" }),
    Object.freeze({ order: 5, id: "re_bullet_350", name: "Royal Enfield Bullet 350", price: 2400, free: false, assetUrl: "assets/vehicles/re_bullet_350.glb" }),
    Object.freeze({ order: 6, id: "mahindra_bolero", name: "Mahindra Bolero", price: 2600, free: false, assetUrl: "assets/vehicles/mahindra_bolero.glb" }),
    Object.freeze({ order: 7, id: "toyota_innova", name: "Toyota Innova", price: 2800, free: false, assetUrl: "assets/vehicles/toyota_innova.glb" }),
    Object.freeze({ order: 8, id: "maruti_brezza", name: "Maruti Brezza", price: 3000, free: false, assetUrl: "assets/vehicles/maruti_brezza.glb" }),
    Object.freeze({ order: 9, id: "hyundai_creta", name: "Hyundai Creta", price: 3200, free: false, assetUrl: "assets/vehicles/hyundai_creta.glb" }),
    // Kia Seltos hidden & locked online until explicitly released by owner
    ...((typeof window !== "undefined" && (window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost" || window.location.hostname.startsWith("192.168.") || window.location.hostname.startsWith("10."))) ? [Object.freeze({ order: 10, id: "kia_seltos", name: "Kia Seltos", price: 3300, free: false, assetUrl: "assets/vehicles/kia_seltos.glb" })] : []),
    Object.freeze({ order: 10, id: "maruti_fronx", name: "Maruti Fronx", price: 3400, free: false, assetUrl: "assets/vehicles/maruti_fronx.glb" }),
    Object.freeze({ order: 11, id: "swaraj_855", name: "Swaraj 855", price: 3600, free: false, assetUrl: "assets/vehicles/swaraj_855.glb" }),
    Object.freeze({ order: 12, id: "mahindra_thar_2door", name: "Thar 2 Door", price: 3800, free: false, assetUrl: "assets/vehicles/mahindra_thar_2door.glb" }),
    Object.freeze({ order: 13, id: "tata_safari", name: "Tata Safari Kryotec", price: 4100, free: false, assetUrl: "assets/vehicles/tata_safari.glb" }),
    Object.freeze({ order: 14, id: "mahindra_scorpio_s11", name: "Mahindra Scorpio S11", price: 4400, free: false, assetUrl: "assets/vehicles/scorpio_s11.glb" }),
    Object.freeze({ order: 15, id: "mahindra_xuv_7xo", name: "Mahindra XUV 7XO", price: 4600, free: false, assetUrl: "assets/vehicles/mahindra_xuv_7xo.glb" }),
    Object.freeze({ order: 16, id: "mahindra_thar_roxx", name: "Mahindra Thar ROXX Modified", price: 4900, free: false, assetUrl: "assets/vehicles/mahindra_thar_roxx.glb" }),
    Object.freeze({ order: 17, id: "ford_endeavour", name: "Ford Endeavour", price: 5300, free: false, assetUrl: "assets/vehicles/ford_endeavour.glb" }),
    Object.freeze({ order: 18, id: "fortuner_2021_4x4", name: "Toyota Fortuner", price: 5800, free: false, assetUrl: "assets/vehicles/fortuner_2021.glb" }),
    Object.freeze({ order: 19, id: "fortuner_legender", name: "Toyota Fortuner Legender", price: 6300, free: false, assetUrl: "assets/vehicles/fortuner_legender.glb" }),
    Object.freeze({ order: 20, id: "defender_110_d300", name: "Land Rover Defender 110 Diesel", price: 6400, free: false, assetUrl: "assets/vehicles/defender_110.glb" }),
    Object.freeze({ order: 21, id: "defender_110_octa", name: "Land Rover Defender OCTA", price: 6600, free: false, assetUrl: "assets/vehicles/defender_110.glb" }),
    Object.freeze({ order: 22, id: "toyota_hilux", name: "Toyota Hilux", price: 6700, free: false, assetUrl: "assets/vehicles/toyota_hilux.glb" }),
    Object.freeze({ order: 23, id: "bmw_m4", name: "BMW M4 CSL", price: 7000, free: false, assetUrl: "assets/vehicles/bmw_m4.glb" }),
  ]);

  const CATALOGUE_MAP = new Map(CATALOGUE.map((v) => [v.id, v]));

  let _initialized = false;
  let _coinBalance = 0;
  let _distanceAccumKm = 0;
  let _ownedSet = new Set([FREE_VEHICLE_ID]);
  let _currentGarageVehicleId = FREE_VEHICLE_ID;
  let _previewingId = null;
  let _busyPurchaseId = null;
  let _readyPromise = null;
  let _activeDownload = new Map();
  let _dlUi = null;
  let _toastStack = 0;
  let _highSpeedSec = 0;
  let _callbacks = { onPreviewVehicle: null, onSelectOwnedVehicle: null };

  function fmtCoins(n) {
    return Math.max(0, Math.floor(Number(n) || 0)).toLocaleString("en-IN");
  }

  function sanitizeRecord(rec) {
    const bal = rec && Number.isFinite(Number(rec.coinBalance)) ? Math.max(0, Math.floor(Number(rec.coinBalance))) : 0;
    const dist = rec && Number.isFinite(Number(rec.distanceAccumKm)) ? Math.max(0, Number(rec.distanceAccumKm)) : 0;
    const owned = new Set([FREE_VEHICLE_ID]);
    if (rec && Array.isArray(rec.ownedVehicles)) {
      for (const vid of rec.ownedVehicles) {
        if (typeof vid === "string" && CATALOGUE_MAP.has(vid)) owned.add(vid);
      }
    }
    return {
      initialized: true,
      coinBalance: bal,
      distanceAccumKm: dist,
      ownedVehicles: Array.from(owned),
      updatedAt: Date.now(),
    };
  }

  function openDb() {
    return new Promise((resolve) => {
      if (!global.indexedDB || typeof global.indexedDB.open !== "function") {
        resolve(null);
        return;
      }
      try {
        const req = global.indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  function persistState(state) {
    openDb().then((db) => {
      if (!db) return;
      try {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(state, IDB_KEY);
        tx.oncomplete = () => db.close();
        tx.onerror = () => db.close();
      } catch (_) {
        try { db.close(); } catch (__) {}
      }
    });
  }

  function applyState(rec) {
    const clean = sanitizeRecord(rec);
    _initialized = true;
    _coinBalance = clean.coinBalance;
    _distanceAccumKm = clean.distanceAccumKm;
    _ownedSet = new Set(clean.ownedVehicles);
    updateCoinBadges();
    updateGarageActionButton(_currentGarageVehicleId);
    return clean;
  }

  function updateCoinBadges() {
    const gEl = global.document && global.document.getElementById("garage-coin-badge");
    if (gEl) gEl.textContent = `\u{1FA99} ${fmtCoins(_coinBalance)} COINS`;
    const hEl = global.document && global.document.getElementById("hud-coin-badge");
    if (hEl) hEl.textContent = `\u{1FA99} ${fmtCoins(_coinBalance)}`;
  }

  function showCoinToast(text) {
    const doc = global.document;
    if (!doc || !doc.body) return;
    const badge = doc.getElementById("hud-coin-badge");
    const rect = badge && badge.getBoundingClientRect ? badge.getBoundingClientRect() : null;
    const hasRect = rect && rect.width > 0 && rect.height > 0;
    const slot = _toastStack++;
    const topPx = hasRect ? Math.max(8, rect.top + slot * 22) : (56 + slot * 22);
    const leftPx = hasRect ? Math.min(global.innerWidth - 115, rect.right + 8) : 112;
    const pill = doc.createElement("div");
    pill.textContent = text;
    pill.style.cssText = `position:fixed;top:${Math.round(topPx)}px;left:${Math.round(leftPx)}px;z-index:12500;padding:3px 8px;border-radius:8px;background:rgba(22,163,74,.94);color:#fff;font:700 11px/1.15 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;white-space:nowrap;pointer-events:none;box-shadow:0 4px 12px rgba(0,0,0,.35);opacity:1;transform:translateY(0);transition:transform 1.35s ease-out,opacity 1.35s ease-out;`;
    doc.body.appendChild(pill);
    const raf = global.requestAnimationFrame || ((fn) => setTimeout(fn, 16));
    raf(() => {
      raf(() => {
        pill.style.transform = "translateY(-22px)";
        pill.style.opacity = "0";
      });
    });
    setTimeout(() => {
      _toastStack = Math.max(0, _toastStack - 1);
      if (pill.parentNode) pill.parentNode.removeChild(pill);
    }, 1450);
  }

  function awardCoins(amount, label) {
    const pts = Math.floor(Number(amount) || 0);
    if (pts <= 0 || pts > 500) return false;
    _coinBalance += pts;
    updateCoinBadges();
    const suffix = label ? ` ${label}` : "";
    showCoinToast(`+${fmtCoins(pts)} COINS${suffix}`);
    persistState({
      initialized: true,
      coinBalance: _coinBalance,
      distanceAccumKm: _distanceAccumKm,
      ownedVehicles: Array.from(_ownedSet),
      updatedAt: Date.now(),
    });
    return true;
  }

  async function grantRedeemedCoins(amount) {
    const pts = Math.floor(Number(amount) || 0);
    if (pts <= 0 || pts > 100000) return false;
    try { await syncState(); } catch (_) {}
    _coinBalance += pts;
    updateCoinBadges();
    showCoinToast(`+${fmtCoins(pts)} COINS`);
    await persistState({
      initialized: true,
      coinBalance: _coinBalance,
      distanceAccumKm: _distanceAccumKm,
      ownedVehicles: Array.from(_ownedSet),
      updatedAt: Date.now(),
    });
    return true;
  }

  function recordHighSpeed(speedKmh, dtSec) {
    const spd = Math.abs(Number(speedKmh) || 0);
    const dt = Number(dtSec) || 0;
    if (!Number.isFinite(spd) || !Number.isFinite(dt) || dt <= 0 || dt > 1.0) return;
    if (spd > HIGH_SPEED_THRESHOLD_KMH && spd < 450) {
      _highSpeedSec += dt;
      if (_highSpeedSec + 1e-9 >= HIGH_SPEED_INTERVAL_SEC) {
        _highSpeedSec = Math.max(0, _highSpeedSec - HIGH_SPEED_INTERVAL_SEC);
        awardCoins(HIGH_SPEED_REWARD, "");
      }
    } else {
      _highSpeedSec = 0;
    }
  }

  function updateGarageActionButton(vehicleId) {
    if (vehicleId) _currentGarageVehicleId = vehicleId;
    const vid = _currentGarageVehicleId;
    updateCoinBadges();
    const btn = global.document && global.document.getElementById("btn-start-driving");
    if (!btn) return;
    const item = CATALOGUE_MAP.get(vid);
    const owned = isOwnedForDriving(vid);
    if (!item || owned) {
      btn.textContent = "DRIVE NOW";
      btn.classList.remove("is-locked-buy");
    } else if (_busyPurchaseId === vid) {
      btn.textContent = "BUYING...";
      btn.classList.add("is-locked-buy");
    } else {
      btn.textContent = `BUY \u2014 ${fmtCoins(item.price)} COINS`;
      btn.classList.add("is-locked-buy");
    }
  }

  function syncState() {
    if (_readyPromise) return _readyPromise;
    _readyPromise = openDb().then((db) => {
      if (!db) {
        applyState({ coinBalance: 0, distanceAccumKm: 0, ownedVehicles: [FREE_VEHICLE_ID] });
        return { ok: true, coinBalance: _coinBalance, ownedVehicles: Array.from(_ownedSet) };
      }
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, "readwrite");
          const store = tx.objectStore(IDB_STORE);
          const getReq = store.get(IDB_KEY);
          getReq.onsuccess = () => {
            const existing = getReq.result;
            const state = existing && existing.initialized === true
              ? applyState(existing)
              : applyState({ initialized: true, coinBalance: 0, distanceAccumKm: 0, ownedVehicles: [FREE_VEHICLE_ID] });
            if (!existing || existing.initialized !== true) store.put(state, IDB_KEY);
            tx.oncomplete = () => { db.close(); resolve({ ok: true, coinBalance: state.coinBalance, ownedVehicles: state.ownedVehicles }); };
            tx.onerror = () => { db.close(); resolve({ ok: false, coinBalance: _coinBalance, ownedVehicles: Array.from(_ownedSet) }); };
          };
          getReq.onerror = () => {
            db.close();
            applyState({ coinBalance: 0, distanceAccumKm: 0, ownedVehicles: [FREE_VEHICLE_ID] });
            resolve({ ok: false, coinBalance: _coinBalance, ownedVehicles: Array.from(_ownedSet) });
          };
        } catch (_) {
          try { db.close(); } catch (__) {}
          applyState({ coinBalance: 0, distanceAccumKm: 0, ownedVehicles: [FREE_VEHICLE_ID] });
          resolve({ ok: false, coinBalance: _coinBalance, ownedVehicles: Array.from(_ownedSet) });
        }
      });
    });
    return _readyPromise;
  }

  function isLocalDevHost() {
    try {
      const h = (window.location && window.location.hostname) || "";
      return h === "127.0.0.1" || h === "localhost" || h.startsWith("192.168.") || h.startsWith("10.");
    } catch (_) {
      return false;
    }
  }

  function isOwnedForDriving(vehicleId) {
    if (!vehicleId) return false;
    if (isLocalDevHost()) return true;
    if (vehicleId === "kia_seltos") return false;
    if (vehicleId === FREE_VEHICLE_ID) return true;
    if (ApexSim.UnlockOffer && ApexSim.UnlockOffer.hasAllVehicles && ApexSim.UnlockOffer.hasAllVehicles()) return true;
    return _ownedSet.has(vehicleId);
  }

  // Award 20 coins per full 1.0 km driven (never rewards stationary idling)
  let _lastPersistedDistKm = 0;
  function recordDrivingDistance(deltaKm) {
    if (!Number.isFinite(deltaKm) || deltaKm <= 0 || deltaKm > 0.25) return;
    _distanceAccumKm += deltaKm;
    if (_distanceAccumKm + 1e-9 >= 1.0) {
      const wholeKm = Math.floor(_distanceAccumKm + 1e-9);
      _distanceAccumKm = Math.max(0, _distanceAccumKm - wholeKm);
      _lastPersistedDistKm = _distanceAccumKm;
      awardCoins(wholeKm * COINS_PER_KM, "");
    } else if (_distanceAccumKm - _lastPersistedDistKm >= 0.1) {
      _lastPersistedDistKm = _distanceAccumKm;
      persistState({
        initialized: true,
        coinBalance: _coinBalance,
        distanceAccumKm: _distanceAccumKm,
        ownedVehicles: Array.from(_ownedSet),
        updatedAt: Date.now(),
      });
    }
  }

  let _modalEl = null;
  function showCustomModal(opts) {
    return new Promise((resolve) => {
      if (!_modalEl) {
        const ov = document.createElement("div");
        ov.id = "bharat-coins-modal";
        ov.style.cssText = "position:fixed;inset:0;z-index:14000;background:rgba(4,7,14,.74);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:none;align-items:center;justify-content:center;padding:20px;opacity:0;transition:opacity .18s ease;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;";
        ov.innerHTML = `
          <div style="width:100%;max-width:320px;background:linear-gradient(180deg,rgba(20,28,44,.98),rgba(11,16,28,.98));border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:22px 20px;text-align:center;color:#f8fafc;box-shadow:0 20px 50px rgba(0,0,0,.55);transform:scale(.96);transition:transform .18s ease;" id="bcm-card">
            <div style="width:48px;height:48px;margin:0 auto 12px;border-radius:50%;background:rgba(245,158,11,.16);border:1px solid rgba(245,158,11,.4);display:flex;align-items:center;justify-content:center;font-size:24px;">&#x1FA99;</div>
            <div id="bcm-title" style="font-size:18px;font-weight:700;margin-bottom:6px;letter-spacing:.01em;"></div>
            <div id="bcm-veh" style="font-size:14px;font-weight:600;color:#cbd5e1;margin-bottom:12px;"></div>
            <div id="bcm-body" style="font-size:13px;line-height:1.65;color:#94a3b8;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:10px 12px;margin-bottom:16px;"></div>
            <div style="display:flex;gap:10px;justify-content:center;">
              <button type="button" id="bcm-cancel" style="display:none;flex:1;padding:11px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#e2e8f0;font:700 13px/1 sans-serif;cursor:pointer;touch-action:manipulation;">CANCEL</button>
              <button type="button" id="bcm-ok" style="flex:1;padding:11px 14px;border-radius:10px;border:none;background:linear-gradient(135deg,#f59e0b,#ea580c);color:#fff;font:700 13px/1 sans-serif;cursor:pointer;touch-action:manipulation;">OK</button>
            </div>
          </div>
        `;
        document.body.appendChild(ov);
        _modalEl = {
          ov,
          card: ov.querySelector("#bcm-card"),
          title: ov.querySelector("#bcm-title"),
          veh: ov.querySelector("#bcm-veh"),
          body: ov.querySelector("#bcm-body"),
          cancel: ov.querySelector("#bcm-cancel"),
          ok: ov.querySelector("#bcm-ok"),
        };
      }
      const m = _modalEl;
      m.title.textContent = opts.title || "";
      m.veh.textContent = opts.vehicleName || "";
      m.body.innerHTML = opts.bodyHtml || "";
      m.ok.textContent = opts.okLabel || "OK";
      m.cancel.style.display = opts.showCancel ? "inline-block" : "none";
      m.cancel.textContent = opts.cancelLabel || "CANCEL";
      const close = (val) => {
        m.ov.style.opacity = "0";
        m.card.style.transform = "scale(.96)";
        setTimeout(() => { m.ov.style.display = "none"; }, 180);
        resolve(val);
      };
      m.ok.onclick = () => close(true);
      m.cancel.onclick = () => close(false);
      m.ov.onclick = (e) => { if (e.target === m.ov) close(false); };
      m.ov.style.display = "flex";
      requestAnimationFrame(() => {
        m.ov.style.opacity = "1";
        m.card.style.transform = "scale(1)";
      });
    });
  }

  async function purchaseVehicle(vehicleId) {
    if (_busyPurchaseId) return { ok: false, error: "Purchase in progress" };
    await syncState();
    const item = CATALOGUE_MAP.get(vehicleId);
    if (!item) return { ok: false, error: "Unknown vehicle" };
    if (isOwnedForDriving(vehicleId)) {
      updateGarageActionButton(vehicleId);
      return { ok: true, alreadyOwned: true };
    }
    if (_coinBalance < item.price) {
      await showCustomModal({
        title: "Not Enough Coins!",
        vehicleName: item.name,
        bodyHtml: `Required: <strong style="color:#fbbf24;">${fmtCoins(item.price)} coins</strong><br>Your balance: <strong style="color:#f8fafc;">${fmtCoins(_coinBalance)} coins</strong>`,
        okLabel: "OK",
        showCancel: false,
      });
      return { ok: false, error: "Insufficient balance" };
    }
    const okConfirm = await showCustomModal({
      title: "Confirm Purchase",
      vehicleName: item.name,
      bodyHtml: `Price: <strong style="color:#fbbf24;">${fmtCoins(item.price)} coins</strong><br>Your balance: <strong style="color:#f8fafc;">${fmtCoins(_coinBalance)} coins</strong>`,
      okLabel: `BUY \u2022 ${fmtCoins(item.price)}`,
      cancelLabel: "CANCEL",
      showCancel: true,
    });
    if (!okConfirm) return { ok: false, cancelled: true };

    _busyPurchaseId = vehicleId;
    updateGarageActionButton(vehicleId);
    try {
      const db = await openDb();
      if (!db) {
        await showCustomModal({
          title: "Storage Unavailable",
          vehicleName: item.name,
          bodyHtml: "Device storage is unavailable. No coins were deducted.",
          okLabel: "OK",
          showCancel: false,
        });
        return { ok: false, error: "IndexedDB unavailable" };
      }
      const result = await new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, "readwrite");
          const store = tx.objectStore(IDB_STORE);
          const getReq = store.get(IDB_KEY);
          let outcome = { ok: false, error: "Transaction failed" };
          getReq.onsuccess = () => {
            const current = sanitizeRecord(getReq.result || { coinBalance: 0, distanceAccumKm: 0, ownedVehicles: [FREE_VEHICLE_ID] });
            if (current.ownedVehicles.includes(vehicleId)) {
              outcome = { ok: true, alreadyOwned: true, state: current };
              return;
            }
            if (current.coinBalance < item.price) {
              outcome = { ok: false, error: "Insufficient balance", state: current };
              return;
            }
            const nextState = {
              initialized: true,
              coinBalance: current.coinBalance - item.price,
              distanceAccumKm: current.distanceAccumKm,
              ownedVehicles: [...current.ownedVehicles, vehicleId],
              updatedAt: Date.now(),
            };
            store.put(nextState, IDB_KEY);
            outcome = { ok: true, state: nextState };
          };
          tx.oncomplete = () => { db.close(); resolve(outcome); };
          tx.onerror = () => { db.close(); resolve({ ok: false, error: "Storage write failed" }); };
          tx.onabort = () => { db.close(); resolve({ ok: false, error: "Transaction aborted" }); };
        } catch (_) {
          try { db.close(); } catch (__) {}
          resolve({ ok: false, error: "Transaction error" });
        }
      });

      if (result.state) applyState(result.state);
      if (result.ok) showCoinToast(`UNLOCKED: ${item.name.toUpperCase()}`);
      return result;
    } finally {
      _busyPurchaseId = null;
      updateGarageActionButton(vehicleId);
    }
  }

  function ensureDownloadUi() {
    if (_dlUi) return;
    const dlOv = document.createElement("div");
    dlOv.id = "bharat-dl-overlay";
    dlOv.style.cssText = "position:fixed;inset:0;z-index:13000;background:rgba(6,9,15,.86);display:none;align-items:center;justify-content:center;padding:20px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;";
    dlOv.innerHTML = `
      <div style="width:100%;max-width:340px;background:#0f172a;border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:20px;text-align:center;color:#f8fafc;">
        <div id="bs-dl-title" style="font-size:15px;font-weight:700;margin-bottom:6px;"></div>
        <div id="bs-dl-state" style="font-size:13px;color:#cbd5e1;"></div>
        <div style="height:8px;border-radius:999px;background:rgba(255,255,255,.12);overflow:hidden;margin:12px 0;"><div id="bs-dl-bar" style="height:100%;width:0;background:#f97316;transition:width .12s linear;"></div></div>
        <div id="bs-dl-metrics" style="font-size:12px;color:#94a3b8;margin-bottom:10px;"></div>
        <div style="display:flex;gap:8px;justify-content:center;">
          <button type="button" id="bs-dl-retry" style="display:none;padding:8px 14px;border-radius:8px;border:none;background:#f97316;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">RETRY</button>
          <button type="button" id="bs-dl-cancel" style="padding:8px 14px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;font-size:12px;font-weight:700;cursor:pointer;">CLOSE</button>
        </div>
      </div>
    `;
    document.body.appendChild(dlOv);
    _dlUi = {
      ov: dlOv,
      title: dlOv.querySelector("#bs-dl-title"),
      state: dlOv.querySelector("#bs-dl-state"),
      bar: dlOv.querySelector("#bs-dl-bar"),
      metrics: dlOv.querySelector("#bs-dl-metrics"),
      retry: dlOv.querySelector("#bs-dl-retry"),
    };
    dlOv.querySelector("#bs-dl-cancel").addEventListener("click", () => { dlOv.style.display = "none"; });
  }

  function showDownloadOverlay(name, state, loaded, total, errMsg) {
    ensureDownloadUi();
    _dlUi.ov.style.display = "flex";
    _dlUi.title.textContent = String(name || "VEHICLE").toUpperCase();
    const hasTotal = Number.isFinite(total) && total > 0;
    if (state === "downloading") {
      _dlUi.state.textContent = "Downloading vehicle...";
      const mbDone = (loaded / (1024 * 1024)).toFixed(1);
      if (hasTotal) {
        const pct = Math.min(99, Math.floor((loaded / total) * 100));
        _dlUi.metrics.textContent = `${mbDone} MB / ${(total / (1024 * 1024)).toFixed(1)} MB \u2022 ${pct}%`;
        _dlUi.bar.style.width = `${pct}%`;
      } else {
        _dlUi.metrics.textContent = `${mbDone} MB downloaded`;
        _dlUi.bar.style.width = "35%";
      }
      _dlUi.retry.style.display = "none";
    } else if (state === "loading") {
      _dlUi.state.textContent = "Loading vehicle...";
      _dlUi.metrics.textContent = "Preparing model...";
      _dlUi.bar.style.width = "100%";
      _dlUi.retry.style.display = "none";
    } else if (state === "ready") {
      _dlUi.state.textContent = "Ready";
      _dlUi.metrics.textContent = "Cached on device";
      _dlUi.bar.style.width = "100%";
      _dlUi.retry.style.display = "none";
      setTimeout(() => { _dlUi.ov.style.display = "none"; }, 400);
    } else if (state === "error") {
      _dlUi.state.textContent = "Download failed";
      _dlUi.metrics.textContent = errMsg || "Check your connection and retry.";
      _dlUi.retry.style.display = "inline-block";
    }
  }

  async function downloadVehicleWithProgress(vehicle) {
    const url = vehicle.assetUrl;
    if (!url) return true;
    if (typeof caches !== "undefined") {
      try {
        const c = await caches.open(GLB_CACHE_NAME);
        if (await c.match(url)) return true;
      } catch (_) {}
    }
    if (_activeDownload.has(url)) return _activeDownload.get(url);
    const p = (async () => {
      try {
        const useGz = typeof DecompressionStream !== "undefined";
        let resp = await fetch(useGz ? `${url}.gz` : url);
        let actualGz = useGz;
        if (!resp.ok && useGz) { resp = await fetch(url); actualGz = false; }
        if (!resp || !resp.ok) throw new Error(`HTTP ${resp ? resp.status : "network"}`);
        const total = Number(resp.headers.get("content-length") || 0);
        let loaded = 0;
        let bytes;
        if (resp.body && typeof resp.body.getReader === "function") {
          const reader = resp.body.getReader();
          const chunks = [];
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) { chunks.push(value); loaded += value.byteLength; showDownloadOverlay(vehicle.name, "downloading", loaded, total); }
          }
          bytes = new Uint8Array(loaded);
          let off = 0;
          for (const ch of chunks) { bytes.set(ch, off); off += ch.byteLength; }
        } else {
          bytes = new Uint8Array(await resp.arrayBuffer());
          loaded = bytes.byteLength;
        }
        showDownloadOverlay(vehicle.name, "loading", loaded, total || loaded);
        const finalBuf = actualGz
          ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()
          : bytes.buffer;
        if (typeof caches !== "undefined") {
          try {
            const cache = await caches.open(GLB_CACHE_NAME);
            await cache.put(url, new Response(finalBuf, { headers: { "Content-Type": "model/gltf-binary" } }));
          } catch (_) {}
        }
        showDownloadOverlay(vehicle.name, "ready", loaded, total || loaded);
        return true;
      } catch (err) {
        showDownloadOverlay(vehicle.name, "error", 0, 0, err && err.message ? err.message : "Network error");
        return false;
      } finally {
        _activeDownload.delete(url);
      }
    })();
    _activeDownload.set(url, p);
    return p;
  }

  async function previewVehicle(vehicleId) {
    const item = CATALOGUE_MAP.get(vehicleId);
    if (!item) return;
    ensureDownloadUi();
    _dlUi.retry.onclick = () => previewVehicle(vehicleId);
    const ok = await downloadVehicleWithProgress(item);
    if (!ok) return;
    _previewingId = vehicleId;
    if (typeof _callbacks.onPreviewVehicle === "function") _callbacks.onPreviewVehicle(vehicleId);
    updateGarageActionButton(vehicleId);
  }

  function configureCallbacks(cbs) {
    if (cbs && typeof cbs === "object") _callbacks = { ..._callbacks, ...cbs };
  }

  function grantUnlockedVehicles(ids) {
    if (!Array.isArray(ids) || !ids.length) return false;
    let added = false;
    for (const id of ids) {
      if (typeof id === "string" && CATALOGUE_MAP.has(id) && !_ownedSet.has(id)) {
        _ownedSet.add(id);
        added = true;
      }
    }
    try {
      persistState({
        initialized: true,
        coinBalance: _coinBalance,
        distanceAccumKm: _distanceAccumKm,
        ownedVehicles: Array.from(_ownedSet),
        updatedAt: Date.now(),
      });
    } catch (_) {}
    updateGarageActionButton(_currentGarageVehicleId);
    return added || ids.some((id) => _ownedSet.has(id));
  }

  ApexSim.VehicleShop = {
    FREE_VEHICLE_ID,
    COINS_PER_KM,
    CLOSE_OVERTAKE_REWARD,
    HIGH_SPEED_REWARD,
    IDB_NAME,
    configureCallbacks,
    syncState,
    openShop: () => updateGarageActionButton(_currentGarageVehicleId),
    closeShop: () => {},
    toggleShop: () => {},
    updateGarageActionButton,
    awardCoins,
    grantRedeemedCoins,
    grantUnlockedVehicles,
    recordDrivingDistance,
    recordHighSpeed,
    isOwnedForDriving,
    previewVehicle,
    purchaseVehicle,
    getCoinBalance: () => _coinBalance,
    isInitialized: () => _initialized,
    getCatalogue: () => CATALOGUE.slice(),
    isPreviewing: () => !!_previewingId,
    clearPreviewFlag: () => { _previewingId = null; },
  };
})(window);
