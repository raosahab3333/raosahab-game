// Bharat by Vishal Yadav — Device-Managed Vehicle Shop & Free Preview
// Single source of truth: IndexedDB ("bharat_shop_db" / store "wallet" / key "state").
// Casual device-side economy (not cheat-proof against local browser tampering).
// Preview access and driving access are strictly separated.
(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const FREE_VEHICLE_ID = "scorpio_n_z8l_4wd";
  const GLB_CACHE_NAME = "bharatdrive-glb-v2";
  const IDB_NAME = "bharat_shop_db";
  const IDB_STORE = "wallet";
  const IDB_KEY = "state";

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
    Object.freeze({ order: 20, id: "toyota_hilux", name: "Toyota Hilux", price: 6700, free: false, assetUrl: "assets/vehicles/toyota_hilux.glb" }),
    Object.freeze({ order: 21, id: "bmw_m4", name: "BMW M4 CSL", price: 7000, free: false, assetUrl: "assets/vehicles/bmw_m4.glb" }),
  ]);

  const CATALOGUE_MAP = new Map(CATALOGUE.map((v) => [v.id, v]));

  let _initialized = false;
  let _coinBalance = 0;
  let _ownedSet = new Set([FREE_VEHICLE_ID]);
  let _previewingId = null;
  let _busyPurchaseId = null;
  let _readyPromise = null;
  let _activeDownload = new Map();
  let _cachedStatus = new Map();
  let _ui = null;
  let _callbacks = { onPreviewVehicle: null, onSelectOwnedVehicle: null };

  function fmtCoins(n) {
    return Math.max(0, Math.floor(Number(n) || 0)).toLocaleString("en-IN");
  }

  function sanitizeRecord(rec) {
    const bal = rec && Number.isFinite(Number(rec.coinBalance)) ? Math.max(0, Math.floor(Number(rec.coinBalance))) : 0;
    const owned = new Set([FREE_VEHICLE_ID]);
    if (rec && Array.isArray(rec.ownedVehicles)) {
      for (const vid of rec.ownedVehicles) {
        if (typeof vid === "string" && CATALOGUE_MAP.has(vid)) owned.add(vid);
      }
    }
    return {
      initialized: true,
      coinBalance: bal,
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
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  function applyState(rec) {
    const clean = sanitizeRecord(rec);
    _initialized = true;
    _coinBalance = clean.coinBalance;
    _ownedSet = new Set(clean.ownedVehicles);
    return clean;
  }

  function syncState() {
    if (_readyPromise) return _readyPromise;
    _readyPromise = openDb().then((db) => {
      if (!db) {
        applyState({ coinBalance: 0, ownedVehicles: [FREE_VEHICLE_ID] });
        renderShop();
        return { ok: true, coinBalance: _coinBalance, ownedVehicles: Array.from(_ownedSet) };
      }
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, "readwrite");
          const store = tx.objectStore(IDB_STORE);
          const getReq = store.get(IDB_KEY);
          getReq.onsuccess = () => {
            const existing = getReq.result;
            let state;
            if (existing && existing.initialized === true) {
              state = applyState(existing);
            } else {
              // New player initialization: strictly 0 coins, Scorpio-N free only
              state = applyState({ initialized: true, coinBalance: 0, ownedVehicles: [FREE_VEHICLE_ID] });
              store.put(state, IDB_KEY);
            }
            tx.oncomplete = () => {
              db.close();
              renderShop();
              resolve({ ok: true, coinBalance: state.coinBalance, ownedVehicles: state.ownedVehicles });
            };
            tx.onerror = () => {
              db.close();
              renderShop();
              resolve({ ok: false, coinBalance: _coinBalance, ownedVehicles: Array.from(_ownedSet) });
            };
          };
          getReq.onerror = () => {
            db.close();
            applyState({ coinBalance: 0, ownedVehicles: [FREE_VEHICLE_ID] });
            renderShop();
            resolve({ ok: false, coinBalance: _coinBalance, ownedVehicles: Array.from(_ownedSet) });
          };
        } catch (_) {
          try { db.close(); } catch (__) {}
          applyState({ coinBalance: 0, ownedVehicles: [FREE_VEHICLE_ID] });
          renderShop();
          resolve({ ok: false, coinBalance: _coinBalance, ownedVehicles: Array.from(_ownedSet) });
        }
      });
    });
    return _readyPromise;
  }

  function isOwnedForDriving(vehicleId) {
    if (!vehicleId) return false;
    if (vehicleId === FREE_VEHICLE_ID) return true;
    return _ownedSet.has(vehicleId);
  }

  // Atomic IndexedDB read-check-deduct-grant transaction
  async function purchaseVehicle(vehicleId) {
    if (_busyPurchaseId) return { ok: false, error: "Purchase in progress" };
    await syncState();
    const item = CATALOGUE_MAP.get(vehicleId);
    if (!item) {
      setStatus("Unknown vehicle.");
      return { ok: false, error: "Unknown vehicle" };
    }
    if (isOwnedForDriving(vehicleId)) {
      setStatus(`${item.name} is already owned.`);
      return { ok: true, alreadyOwned: true };
    }
    if (_coinBalance < item.price) {
      setStatus(`Insufficient balance: need ${fmtCoins(item.price)} coins (have ${fmtCoins(_coinBalance)}).`);
      return { ok: false, error: "Insufficient balance" };
    }
    const okConfirm = global.confirm(`Buy ${item.name} for ${fmtCoins(item.price)} coins?`);
    if (!okConfirm) return { ok: false, cancelled: true };

    _busyPurchaseId = vehicleId;
    renderShop();
    try {
      const db = await openDb();
      if (!db) {
        setStatus("Device storage unavailable. Purchase cancelled safely.");
        return { ok: false, error: "IndexedDB unavailable" };
      }
      const result = await new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, "readwrite");
          const store = tx.objectStore(IDB_STORE);
          const getReq = store.get(IDB_KEY);
          let outcome = { ok: false, error: "Transaction failed" };
          getReq.onsuccess = () => {
            const current = sanitizeRecord(getReq.result || { coinBalance: 0, ownedVehicles: [FREE_VEHICLE_ID] });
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
      if (result.ok) {
        setStatus(result.alreadyOwned ? `${item.name} is already owned.` : `Purchased ${item.name}!`);
      } else {
        setStatus(result.error || "Purchase failed. No coins deducted.");
      }
      return result;
    } finally {
      _busyPurchaseId = null;
      renderShop();
    }
  }

  async function checkAssetCached(vehicle) {
    if (!vehicle || !vehicle.assetUrl || typeof caches === "undefined") return false;
    try {
      const cache = await caches.open(GLB_CACHE_NAME);
      const match = await cache.match(vehicle.assetUrl);
      const cached = !!match;
      _cachedStatus.set(vehicle.id, cached);
      return cached;
    } catch (_) {
      return false;
    }
  }

  function showDownloadOverlay(vehicleName, state, loadedBytes, totalBytes, errMsg) {
    ensureUi();
    const ov = _ui.dlOverlay;
    ov.classList.remove("hidden");
    _ui.dlTitle.textContent = String(vehicleName || "VEHICLE").toUpperCase();
    const hasTotal = Number.isFinite(totalBytes) && totalBytes > 0;
    if (state === "downloading") {
      _ui.dlState.textContent = "Downloading vehicle...";
      const mbDone = (loadedBytes / (1024 * 1024)).toFixed(1);
      if (hasTotal) {
        const mbTot = (totalBytes / (1024 * 1024)).toFixed(1);
        const pct = Math.min(99, Math.floor((loadedBytes / totalBytes) * 100));
        _ui.dlMetrics.textContent = `${mbDone} MB / ${mbTot} MB  •  ${pct}%`;
        _ui.dlBar.style.width = `${pct}%`;
      } else {
        _ui.dlMetrics.textContent = `${mbDone} MB downloaded`;
        _ui.dlBar.style.width = "35%";
      }
      _ui.dlRetry.classList.add("hidden");
    } else if (state === "loading") {
      _ui.dlState.textContent = "Loading vehicle...";
      _ui.dlMetrics.textContent = hasTotal ? `${(totalBytes / (1024 * 1024)).toFixed(1)} MB  •  Preparing model` : "Preparing model...";
      _ui.dlBar.style.width = "100%";
      _ui.dlRetry.classList.add("hidden");
    } else if (state === "ready") {
      _ui.dlState.textContent = "Ready";
      _ui.dlMetrics.textContent = "Cached on device";
      _ui.dlBar.style.width = "100%";
      _ui.dlRetry.classList.add("hidden");
      setTimeout(() => ov.classList.add("hidden"), 450);
    } else if (state === "error") {
      _ui.dlState.textContent = "Download failed";
      _ui.dlMetrics.textContent = errMsg || "Check your internet connection and retry.";
      _ui.dlRetry.classList.remove("hidden");
    }
  }

  async function downloadVehicleWithProgress(vehicle) {
    const url = vehicle.assetUrl;
    if (!url) return true;
    if (await checkAssetCached(vehicle)) {
      showDownloadOverlay(vehicle.name, "ready", 0, 0);
      return true;
    }
    if (_activeDownload.has(url)) return _activeDownload.get(url);

    const p = (async () => {
      try {
        const useGz = typeof DecompressionStream !== "undefined";
        const fetchUrl = useGz ? `${url}.gz` : url;
        showDownloadOverlay(vehicle.name, "downloading", 0, 0);
        let resp = await fetch(fetchUrl);
        let actualGz = useGz;
        if (!resp.ok && useGz) {
          resp = await fetch(url);
          actualGz = false;
        }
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
            if (value) {
              chunks.push(value);
              loaded += value.byteLength;
              showDownloadOverlay(vehicle.name, "downloading", loaded, total);
            }
          }
          bytes = new Uint8Array(loaded);
          let off = 0;
          for (const c of chunks) { bytes.set(c, off); off += c.byteLength; }
        } else {
          const ab = await resp.arrayBuffer();
          bytes = new Uint8Array(ab);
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
        _cachedStatus.set(vehicle.id, true);
        showDownloadOverlay(vehicle.name, "ready", loaded, total || loaded);
        renderShop();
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
    ensureUi();
    _ui.dlRetry.onclick = () => previewVehicle(vehicleId);
    const ok = await downloadVehicleWithProgress(item);
    if (!ok) return;
    _previewingId = vehicleId;
    if (typeof _callbacks.onPreviewVehicle === "function") {
      _callbacks.onPreviewVehicle(vehicleId);
    }
    setStatus(`Previewing ${item.name} (FREE — does not grant ownership).`);
    closeShop();
  }

  function setStatus(msg) {
    if (_ui && _ui.status) _ui.status.textContent = msg || "";
  }

  function ensureUi() {
    if (_ui) return;
    const style = document.createElement("style");
    style.textContent = `
      .bharat-shop-overlay{position:fixed;inset:0;z-index:12000;background:rgba(6,9,15,.92);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);display:flex;flex-direction:column;color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;}
      .bharat-shop-overlay.hidden{display:none!important;}
      .bs-hdr{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;border-bottom:1px solid rgba(255,255,255,.1);background:rgba(15,23,42,.8);}
      .bs-title{font-size:16px;font-weight:700;letter-spacing:.05em;}
      .bs-bal{padding:6px 12px;border-radius:999px;background:rgba(245,158,11,.15);border:1px solid rgba(245,158,11,.4);color:#fbbf24;font-size:13px;font-weight:700;}
      .bs-close{padding:7px 14px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;font-size:12px;font-weight:700;cursor:pointer;}
      .bs-status{padding:8px 16px;font-size:12px;color:#93c5fd;min-height:18px;border-bottom:1px solid rgba(255,255,255,.05);}
      .bs-grid{flex:1;overflow-y:auto;padding:14px;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px;align-content:start;}
      .bs-card{background:rgba(15,23,42,.85);border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px;}
      .bs-card.is-owned{border-color:rgba(34,197,94,.45);}
      .bs-top{display:flex;align-items:center;justify-content:space-between;gap:6px;}
      .bs-ord{font-size:11px;color:#94a3b8;font-weight:600;}
      .bs-badge{font-size:10px;font-weight:700;padding:3px 7px;border-radius:6px;letter-spacing:.05em;}
      .bs-badge.owned{background:rgba(34,197,94,.18);color:#4ade80;border:1px solid rgba(34,197,94,.35);}
      .bs-badge.locked{background:rgba(148,163,184,.12);color:#cbd5e1;border:1px solid rgba(148,163,184,.25);}
      .bs-badge.free{background:rgba(56,189,248,.18);color:#38bdf8;border:1px solid rgba(56,189,248,.35);}
      .bs-name{font-size:14px;font-weight:700;color:#f8fafc;}
      .bs-price{font-size:12px;color:#fbbf24;font-weight:600;}
      .bs-cache{font-size:10px;color:#64748b;}
      .bs-actions{display:flex;gap:6px;margin-top:4px;}
      .bs-btn{flex:1;padding:8px 8px;border-radius:8px;border:none;font-size:11px;font-weight:700;cursor:pointer;letter-spacing:.03em;touch-action:manipulation;}
      .bs-btn.preview{background:rgba(255,255,255,.1);color:#f8fafc;border:1px solid rgba(255,255,255,.18);}
      .bs-btn.buy{background:#f97316;color:#fff;}
      .bs-btn.buy:disabled{background:#334155;color:#94a3b8;cursor:not-allowed;}
      .bs-btn.drive{background:#16a34a;color:#fff;}
      .bs-dl-ov{position:fixed;inset:0;z-index:13000;background:rgba(6,9,15,.86);display:flex;align-items:center;justify-content:center;padding:20px;}
      .bs-dl-ov.hidden{display:none!important;}
      .bs-dl-card{width:100%;max-width:340px;background:#0f172a;border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:20px;text-align:center;}
      .bs-dl-track{height:8px;border-radius:999px;background:rgba(255,255,255,.12);overflow:hidden;margin:12px 0;}
      .bs-dl-bar{height:100%;width:0;background:#f97316;transition:width .12s linear;}
    `;
    document.head.appendChild(style);

    const ov = document.createElement("div");
    ov.id = "bharat-shop-overlay";
    ov.className = "bharat-shop-overlay hidden";
    ov.innerHTML = `
      <div class="bs-hdr">
        <div class="bs-title">VEHICLE SHOP</div>
        <div style="display:flex;align-items:center;gap:10px;">
          <div class="bs-bal" id="bs-coin-bal">0 COINS</div>
          <button type="button" class="bs-close" id="bs-btn-close">CLOSE</button>
        </div>
      </div>
      <div class="bs-status" id="bs-status"></div>
      <div class="bs-grid" id="bs-grid"></div>
    `;
    document.body.appendChild(ov);

    const dlOv = document.createElement("div");
    dlOv.id = "bharat-dl-overlay";
    dlOv.className = "bs-dl-ov hidden";
    dlOv.innerHTML = `
      <div class="bs-dl-card">
        <div id="bs-dl-title" style="font-size:15px;font-weight:700;color:#fff;margin-bottom:6px;"></div>
        <div id="bs-dl-state" style="font-size:13px;color:#cbd5e1;"></div>
        <div class="bs-dl-track"><div id="bs-dl-bar" class="bs-dl-bar"></div></div>
        <div id="bs-dl-metrics" style="font-size:12px;color:#94a3b8;margin-bottom:10px;"></div>
        <div style="display:flex;gap:8px;justify-content:center;">
          <button type="button" id="bs-dl-retry" class="bs-btn buy hidden" style="max-width:120px;">RETRY</button>
          <button type="button" id="bs-dl-cancel" class="bs-close">CLOSE</button>
        </div>
      </div>
    `;
    document.body.appendChild(dlOv);

    _ui = {
      overlay: ov,
      bal: ov.querySelector("#bs-coin-bal"),
      status: ov.querySelector("#bs-status"),
      grid: ov.querySelector("#bs-grid"),
      dlOverlay: dlOv,
      dlTitle: dlOv.querySelector("#bs-dl-title"),
      dlState: dlOv.querySelector("#bs-dl-state"),
      dlBar: dlOv.querySelector("#bs-dl-bar"),
      dlMetrics: dlOv.querySelector("#bs-dl-metrics"),
      dlRetry: dlOv.querySelector("#bs-dl-retry"),
    };
    ov.querySelector("#bs-btn-close").addEventListener("click", closeShop);
    dlOv.querySelector("#bs-dl-cancel").addEventListener("click", () => dlOv.classList.add("hidden"));
  }

  function renderShop() {
    if (!_ui) return;
    _ui.bal.textContent = `${fmtCoins(_coinBalance)} COINS`;
    _ui.grid.innerHTML = "";
    for (const v of CATALOGUE) {
      const owned = isOwnedForDriving(v.id);
      const cached = _cachedStatus.get(v.id) === true;
      const canAfford = _coinBalance >= v.price;
      const card = document.createElement("div");
      card.className = "bs-card" + (owned ? " is-owned" : "");
      card.innerHTML = `
        <div class="bs-top">
          <span class="bs-ord">#${String(v.order).padStart(2, "0")}</span>
          <span class="bs-badge ${v.free ? "free" : owned ? "owned" : "locked"}">${v.free ? "FREE • OWNED" : owned ? "OWNED" : "LOCKED"}</span>
        </div>
        <div class="bs-name">${v.name}</div>
        <div class="bs-price">${v.free ? "FREE" : `${fmtCoins(v.price)} COINS`}</div>
        <div class="bs-cache">${cached ? "READY / CACHED" : "Free preview available"}</div>
        <div class="bs-actions">
          <button type="button" class="bs-btn preview" data-act="preview">PREVIEW</button>
          ${owned
            ? `<button type="button" class="bs-btn drive" data-act="drive">DRIVE</button>`
            : `<button type="button" class="bs-btn buy" data-act="buy" ${_busyPurchaseId === v.id ? "disabled" : ""}>${_busyPurchaseId === v.id ? "BUYING..." : canAfford ? `BUY • ${fmtCoins(v.price)}` : `${fmtCoins(v.price)} COINS`}</button>`}
        </div>
      `;
      card.querySelector('[data-act="preview"]').addEventListener("click", () => previewVehicle(v.id));
      const drvBtn = card.querySelector('[data-act="drive"]');
      if (drvBtn) {
        drvBtn.addEventListener("click", () => {
          closeShop();
          if (typeof _callbacks.onSelectOwnedVehicle === "function") {
            _callbacks.onSelectOwnedVehicle(v.id);
          }
        });
      }
      const buyBtn = card.querySelector('[data-act="buy"]');
      if (buyBtn) buyBtn.addEventListener("click", () => purchaseVehicle(v.id));
      _ui.grid.appendChild(card);
    }
  }

  function openShop() {
    ensureUi();
    _ui.overlay.classList.remove("hidden");
    renderShop();
    syncState();
    for (const v of CATALOGUE) {
      checkAssetCached(v).then(() => {
        if (_ui && !_ui.overlay.classList.contains("hidden")) renderShop();
      });
    }
  }

  function closeShop() {
    if (_ui && _ui.overlay) _ui.overlay.classList.add("hidden");
  }

  function toggleShop() {
    ensureUi();
    if (_ui.overlay.classList.contains("hidden")) openShop();
    else closeShop();
  }

  function configureCallbacks(cbs) {
    if (cbs && typeof cbs === "object") _callbacks = { ..._callbacks, ...cbs };
  }

  ApexSim.VehicleShop = {
    FREE_VEHICLE_ID,
    IDB_NAME,
    configureCallbacks,
    syncState,
    openShop,
    closeShop,
    toggleShop,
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
