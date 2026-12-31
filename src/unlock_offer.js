// Bharat by Vishal Yadav — Limited Unlock All Vehicles Offer (₹199) + Redeem Code UI
// Zero plaintext redeem codes live in frontend code; verification is 100% server-side (/api/redeem + D1).
(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const QR_SRC = "assets/ui/unlock_all_qr.jpg?v=470";
  const QR_99_SRC = "assets/ui/unlock_all_99_qr.jpg?v=492";
  const COINS_QR_SRC = "assets/ui/coins_49_qr.jpg?v=480";
  // Permanent ₹99 Unlock All Vehicles offer, always displayed as a live limited-time offer
  const isFlashSaleActive = () => true;
  const getFlashRemainingMs = () => {
    const istOffsetMs = 5.5 * 3600 * 1000;
    const istNow = Date.now() + istOffsetMs;
    const nextMidnightIst = Math.ceil((istNow + 1) / 86400000) * 86400000;
    return Math.max(0, nextMidnightIst - istNow);
  };
  const fmtFlashLeft = (ms) => {
    const t = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(t / 3600);
    const m = Math.floor((t % 3600) / 60);
    const s = t % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };
  const AD_DIRECT_LINK = "https://uplcm.com/4/12557793";
  const AD_COIN_REWARD = 60;
  const AD_COIN_COOLDOWN_MS = 5 * 60 * 1000;
  const AD_COIN_DAILY_MAX = 10;
  const AD_COIN_CD_LS_KEY = "bharat_ad_coin_cd_v2";
  const INSTAGRAM_HANDLE = "@bharatsimulatorbyrao";
  const INSTAGRAM_DM_URL = "https://ig.me/m/bharatsimulatorbyrao";
  const ENTITLEMENT_LS_KEY = "bharat_all_vehicles_v1";
  const ENTITLEMENT_IDB_NAME = "bharat_device_db";
  const ENTITLEMENT_IDB_STORE = "identity";
  const ENTITLEMENT_IDB_KEY = "all_vehicles_entitlement";

  let _allVehiclesUnlocked = false;
  let _checkedServer = false;
  let _offerUi = null;
  let _qrModal = null;
  let _coinsQrModal = null;
  let _offersMenuModal = null;
  let _earnGuideModal = null;
  let _redeemModal = null;

  function getDeviceHeader() {
    try {
      if (ApexSim.DeviceIdentity && ApexSim.DeviceIdentity.getId) {
        return { "X-Bharat-Device-Id": ApexSim.DeviceIdentity.getId() };
      }
    } catch (_) {}
    return {};
  }

  function readLocalEntitlement() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(ENTITLEMENT_LS_KEY);
      if (raw === "1") return true;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.allVehiclesUnlocked === true) return true;
      }
    } catch (_) {}
    return false;
  }

  function writeLocalEntitlement() {
    const rec = { allVehiclesUnlocked: true, savedAt: Date.now() };
    try {
      if (global.localStorage) global.localStorage.setItem(ENTITLEMENT_LS_KEY, JSON.stringify(rec));
    } catch (_) {}
    if (!global.indexedDB || typeof global.indexedDB.open !== "function") return;
    try {
      const req = global.indexedDB.open(ENTITLEMENT_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(ENTITLEMENT_IDB_STORE)) db.createObjectStore(ENTITLEMENT_IDB_STORE);
      };
      req.onsuccess = () => {
        const db = req.result;
        try {
          const tx = db.transaction(ENTITLEMENT_IDB_STORE, "readwrite");
          tx.objectStore(ENTITLEMENT_IDB_STORE).put(rec, ENTITLEMENT_IDB_KEY);
          tx.oncomplete = () => db.close();
          tx.onerror = () => db.close();
        } catch (_) {
          try { db.close(); } catch (__) {}
        }
      };
    } catch (_) {}
  }

  function readIdbEntitlement() {
    return new Promise((resolve) => {
      if (!global.indexedDB || typeof global.indexedDB.open !== "function") { resolve(false); return; }
      try {
        const req = global.indexedDB.open(ENTITLEMENT_IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(ENTITLEMENT_IDB_STORE)) db.createObjectStore(ENTITLEMENT_IDB_STORE);
        };
        req.onsuccess = () => {
          const db = req.result;
          try {
            const tx = db.transaction(ENTITLEMENT_IDB_STORE, "readonly");
            const g = tx.objectStore(ENTITLEMENT_IDB_STORE).get(ENTITLEMENT_IDB_KEY);
            g.onsuccess = () => {
              db.close();
              const v = g.result;
              resolve(!!(v && v.allVehiclesUnlocked === true));
            };
            g.onerror = () => { db.close(); resolve(false); };
          } catch (_) {
            try { db.close(); } catch (__) {}
            resolve(false);
          }
        };
        req.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  function markAllVehiclesUnlocked() {
    _allVehiclesUnlocked = true;
    writeLocalEntitlement();
    applyUnlockedState();
  }

  function clearLocalEntitlement() {
    _allVehiclesUnlocked = false;
    try {
      if (global.localStorage) global.localStorage.removeItem(ENTITLEMENT_LS_KEY);
    } catch (_) {}
    if (!global.indexedDB || typeof global.indexedDB.open !== "function") {
      applyUnlockedState();
      return;
    }
    try {
      const req = global.indexedDB.open(ENTITLEMENT_IDB_NAME, 1);
      req.onsuccess = () => {
        const db = req.result;
        try {
          if (db.objectStoreNames.contains(ENTITLEMENT_IDB_STORE)) {
            const tx = db.transaction(ENTITLEMENT_IDB_STORE, "readwrite");
            tx.objectStore(ENTITLEMENT_IDB_STORE).delete(ENTITLEMENT_IDB_KEY);
            tx.oncomplete = () => db.close();
            tx.onerror = () => db.close();
          } else {
            db.close();
          }
        } catch (_) {
          try { db.close(); } catch (__) {}
        }
      };
    } catch (_) {}
    applyUnlockedState();
  }

  // Restore synchronously from localStorage immediately on script load so zero flicker happens after updates
  if (readLocalEntitlement()) {
    _allVehiclesUnlocked = true;
  }

  function hasAllVehicles() {
    if (_allVehiclesUnlocked) return true;
    if (readLocalEntitlement()) {
      _allVehiclesUnlocked = true;
      return true;
    }
    return false;
  }

  function updateMenuOwnedState() {
    if (!_offersMenuModal) return;
    const allBtn = _offersMenuModal.querySelector("#bom-pick-199");
    const statusEl = _offersMenuModal.querySelector("#bom-199-status");
    if (allBtn && statusEl) {
      if (_allVehiclesUnlocked) {
        allBtn.disabled = true;
        allBtn.style.opacity = "0.65";
        statusEl.textContent = "OWNED";
        statusEl.style.background = "rgba(34,197,94,.24)";
        statusEl.style.color = "#4ade80";
        statusEl.style.borderColor = "rgba(74,222,128,.5)";
      } else {
        allBtn.disabled = false;
        allBtn.style.opacity = "1";
        statusEl.textContent = "LIMITED OFFER";
        statusEl.style.background = "rgba(245,158,11,.24)";
        statusEl.style.color = "#fbbf24";
        statusEl.style.borderColor = "rgba(251,191,36,.45)";
      }
    }
  }

  function applyUnlockedState() {
    updateMenuOwnedState();
    if (_offerUi && _offerUi.banner) {
      _offerUi.banner.style.display = "block";
    }
    if (ApexSim.VehicleShop && ApexSim.VehicleShop.updateGarageActionButton) {
      ApexSim.VehicleShop.updateGarageActionButton();
    }
  }

  async function getStableDeviceHeader() {
    try {
      if (ApexSim.DeviceIdentity) {
        if (typeof ApexSim.DeviceIdentity.ensureReady === "function") {
          await ApexSim.DeviceIdentity.ensureReady();
        }
        if (typeof ApexSim.DeviceIdentity.getId === "function") {
          return { "X-Bharat-Device-Id": ApexSim.DeviceIdentity.getId() };
        }
      }
    } catch (_) {}
    return {};
  }

  async function syncEntitlement() {
    // 1. Restore from IndexedDB backup if localStorage was cleared by an update
    if (!_allVehiclesUnlocked) {
      const fromIdb = await readIdbEntitlement();
      if (fromIdb) {
        markAllVehiclesUnlocked();
      }
    }
    if (typeof location !== "undefined" && (location.hostname === "127.0.0.1" || location.hostname === "localhost")) {
      _checkedServer = true;
      return _allVehiclesUnlocked;
    }
    // 2. Wait for stable device identity, then verify authoritatively with server
    try {
      const headers = await getStableDeviceHeader();
      const res = await fetch("/api/redeem", { cache: "no-store", credentials: "same-origin", headers });
      if (res && res.ok) {
        const data = await res.json();
        _checkedServer = true;
        if (data && data.ok && data.allVehiclesUnlocked === true) {
          markAllVehiclesUnlocked();
        } else if (data && data.ok === true && data.allVehiclesUnlocked === false) {
          // Authoritative server response: entitlement is not active for this device (e.g. transferred to another device)
          clearLocalEntitlement();
        }
      }
    } catch (_) {}
    return _allVehiclesUnlocked;
  }

  function copyText(text) {
    if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
      return global.navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;left:-9999px;top:-9999px;opacity:0;";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = !!(document.execCommand && document.execCommand("copy"));
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  function injectStyles() {
    if (document.getElementById("bharat-offer-styles")) return;
    const st = document.createElement("style");
    st.id = "bharat-offer-styles";
    st.textContent = `
      @keyframes bharatGoldGlow{0%,100%{box-shadow:0 0 12px rgba(245,158,11,.28),inset 0 0 10px rgba(251,191,36,.08);}50%{box-shadow:0 0 22px rgba(251,191,36,.52),inset 0 0 14px rgba(251,191,36,.16);}}
      @keyframes bharatCoinGlow{0%,100%{box-shadow:0 0 10px rgba(16,185,129,.28),inset 0 0 10px rgba(52,211,153,.08);}50%{box-shadow:0 0 20px rgba(52,211,153,.55),inset 0 0 14px rgba(16,185,129,.18);}}
      @keyframes bharatOfferShine{0%{transform:translateX(-120%) skewX(-20deg);}100%{transform:translateX(220%) skewX(-20deg);}}
      @keyframes bharatOfferIn{from{opacity:0;transform:translateY(-6px) scale(.97);}to{opacity:1;transform:translateY(0) scale(1);}}
      @keyframes bharatCoinPulse{0%,100%{transform:scale(1);}50%{transform:scale(1.08);}}
      @keyframes bharatLootGlow{0%,100%{box-shadow:0 0 18px rgba(239,68,68,.55),0 0 34px rgba(250,204,21,.28),0 10px 26px rgba(0,0,0,.62),inset 0 1px 0 rgba(255,255,255,.22);}50%{box-shadow:0 0 28px rgba(250,204,21,.82),0 0 44px rgba(239,68,68,.62),0 12px 30px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,255,255,.32);}}
      @keyframes bharatLootPulse{0%,82%,100%{transform:scale(1);}88%{transform:scale(1.032);}94%{transform:scale(0.992);}}
      @keyframes bharatTagBlink{0%,100%{opacity:1;}50%{opacity:.78;}}
      #bharat-offer-wrap{display:flex;flex-direction:column;gap:6px;margin-top:8px;max-width:228px;pointer-events:auto;position:relative;z-index:30;animation:bharatOfferIn .35s ease-out;}
      #bharat-offer-card{position:relative;overflow:hidden;border:2px solid #facc15;border-radius:14px;padding:9px 11px 10px;background:linear-gradient(145deg,#4c0a0a 0%,#1a0b11 45%,#451a03 100%);color:#fef3c7;text-align:left;cursor:pointer;pointer-events:auto;touch-action:manipulation;animation:bharatLootGlow 2.1s ease-in-out infinite,bharatLootPulse 3.6s ease-in-out infinite;}
      #bharat-offer-card::after{content:"";position:absolute;top:0;bottom:0;left:0;width:48%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.28),transparent);animation:bharatOfferShine 2.5s ease-in-out infinite;pointer-events:none;}
      #bharat-offer-card:active{transform:scale(.96)!important;}
      .bof-top-row{display:flex;align-items:center;justify-content:space-between;gap:5px;margin-bottom:5px;}
      .bof-loot-pill{display:inline-flex;align-items:center;gap:3px;font:900 8.5px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;letter-spacing:.07em;padding:3px 6px;border-radius:999px;background:linear-gradient(90deg,#ef4444,#dc2626);color:#fff;box-shadow:0 0 10px rgba(239,68,68,.75);animation:bharatTagBlink 1.3s ease-in-out infinite;}
      .bof-per-car{font:900 8px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;letter-spacing:.05em;padding:3px 6px;border-radius:999px;background:#fef08a;color:#451a03;white-space:nowrap;}
      .bof-hero-price{display:flex;align-items:baseline;gap:6px;margin:1px 0 2px;}
      .bof-hero-old{font:700 13px/1 sans-serif;color:#fca5a5;text-decoration:line-through;opacity:.85;}
      .bof-hero-new{font:900 28px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#fff;text-shadow:0 2px 12px rgba(250,204,21,.75);letter-spacing:-.02em;}
      .bof-save-tag{font:800 8.5px/1 sans-serif;color:#4ade80;background:rgba(22,163,74,.24);border:1px solid rgba(74,222,128,.5);padding:2px 5px;border-radius:5px;margin-left:auto;white-space:nowrap;}
      .bof-hero-title{font:900 10.5px/1.15 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;letter-spacing:.06em;color:#fde68a;margin-bottom:6px;text-transform:uppercase;}
      .bof-cta-bar{display:flex;align-items:center;justify-content:center;gap:5px;width:100%;padding:7px 8px;border-radius:9px;background:linear-gradient(90deg,#10b981,#059669 50%,#d97706);border:1px solid #fef08a;color:#fff;font:900 10.5px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;letter-spacing:.07em;text-shadow:0 1px 3px rgba(0,0,0,.45);box-shadow:0 4px 12px rgba(16,185,129,.45);box-sizing:border-box;}
      .bof-timer-line{margin-top:5px;text-align:center;font:800 9.5px/1 ui-monospace,SFMono-Regular,Consolas,monospace;color:#fde68a;letter-spacing:.06em;opacity:.95;}
      #bharat-coins-card{position:relative;overflow:hidden;border:1px solid rgba(52,211,153,.65);border-radius:10px;padding:7px 10px;background:linear-gradient(135deg,rgba(6,34,26,.94),rgba(10,20,32,.95));color:#d1fae5;text-align:left;cursor:pointer;pointer-events:auto;touch-action:manipulation;animation:bharatCoinGlow 2.6s ease-in-out infinite;}
      #bharat-coins-card::after{content:"";position:absolute;top:0;bottom:0;left:0;width:45%;background:linear-gradient(90deg,transparent,rgba(110,231,183,.22),transparent);animation:bharatOfferShine 3.1s ease-in-out infinite .8s;pointer-events:none;}
      .bof-badge{display:inline-block;font:800 8px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;letter-spacing:.08em;padding:2px 5px;border-radius:4px;background:rgba(245,158,11,.24);color:#fbbf24;border:1px solid rgba(251,191,36,.45);margin-bottom:3px;}
      .bof-badge-coin{display:inline-block;font:800 8px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;letter-spacing:.08em;padding:2px 5px;border-radius:4px;background:rgba(16,185,129,.24);color:#34d399;border:1px solid rgba(52,211,153,.5);margin-bottom:3px;}
      .bof-coin-row{display:flex;align-items:center;justify-content:space-between;gap:6px;}
      .bof-coin-pill{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:radial-gradient(circle at 30% 30%,#fef08a,#f59e0b);color:#451a03;font:900 12px/1 sans-serif;box-shadow:0 0 10px rgba(251,191,36,.5);animation:bharatCoinPulse 2.2s ease-in-out infinite;flex-shrink:0;}
      .bof-title{font:800 11px/1.15 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;letter-spacing:.04em;color:#fff;}
      .bof-price{display:flex;align-items:baseline;gap:6px;margin-top:3px;}
      .bof-old{font:600 10px/1 sans-serif;color:#94a3b8;text-decoration:line-through;}
      .bof-new{font:800 14px/1 sans-serif;color:#fbbf24;}
      .bof-new-coin{font:900 14px/1 sans-serif;color:#34d399;}
      .bof-sub{font:500 9px/1.2 sans-serif;color:#cbd5e1;margin-top:2px;opacity:.9;}
      #btn-open-redeem{padding:5px 9px;border-radius:8px;border:1px solid rgba(251,191,36,.38);background:rgba(15,23,42,.82);color:#fde68a;font:700 10px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;letter-spacing:.06em;cursor:pointer;pointer-events:auto;touch-action:manipulation;text-align:center;}
      #btn-how-to-earn{padding:5px 9px;border-radius:8px;border:1px solid rgba(148,163,184,.32);background:rgba(15,23,42,.72);color:#cbd5e1;font:700 9.5px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;letter-spacing:.05em;cursor:pointer;pointer-events:auto;touch-action:manipulation;text-align:center;}
      .beg-list{display:flex;flex-direction:column;gap:8px;margin:12px 0 14px;text-align:left;}
      .beg-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);}
      .beg-label{font:700 12px/1.2 sans-serif;color:#f1f5f9;}
      .beg-sub{font:500 10px/1.2 sans-serif;color:#94a3b8;margin-top:2px;}
      .beg-val{font:800 12px/1 sans-serif;color:#fbbf24;white-space:nowrap;}
      @keyframes bharatAdHook{0%,72%,100%{transform:translateY(-50%) scale(1) rotate(0deg);}78%{transform:translateY(-56%) scale(1.09) rotate(-3deg);}84%{transform:translateY(-50%) scale(1.06) rotate(3deg);}90%{transform:translateY(-54%) scale(1.08) rotate(-2deg);}95%{transform:translateY(-50%) scale(1.02) rotate(1deg);}}
      @keyframes bharatAdGlow{0%,100%{box-shadow:0 0 16px rgba(251,191,36,.55),0 0 30px rgba(16,185,129,.35),0 8px 22px rgba(0,0,0,.45);}50%{box-shadow:0 0 28px rgba(251,191,36,.9),0 0 42px rgba(52,211,153,.6),0 10px 26px rgba(0,0,0,.55);}}
      #btn-ad-free-coins{position:absolute;top:56%;right:clamp(12px,2.8vw,26px);z-index:35;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:98px;padding:10px 14px;border-radius:16px;border:2px solid #fef08a;background:linear-gradient(145deg,#10b981,#059669 48%,#d97706);color:#fff;font:900 12px/1.1 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;letter-spacing:.03em;text-align:center;cursor:pointer;pointer-events:auto;touch-action:manipulation;white-space:nowrap;text-shadow:0 1px 4px rgba(0,0,0,.55);animation:bharatAdHook 3.2s ease-in-out infinite,bharatAdGlow 1.9s ease-in-out infinite;transform:translateY(-50%);}
      #btn-ad-free-coins::after{content:"";position:absolute;top:0;bottom:0;left:0;width:55%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.42),transparent);animation:bharatOfferShine 2.4s ease-in-out infinite;pointer-events:none;}
      #btn-ad-free-coins .bac-tag{font:900 9px/1 sans-serif;letter-spacing:.08em;padding:2px 7px;border-radius:999px;background:#fef08a;color:#451a03;text-shadow:none;margin-bottom:1px;}
      #btn-ad-free-coins .bac-main{font:900 14px/1.05 sans-serif;color:#fff;}
      #btn-ad-free-coins .bac-sub{font:700 9px/1 sans-serif;color:#ecfdf5;opacity:.92;}
      #btn-ad-free-coins:active{transform:translateY(-50%) scale(.94)!important;}
      #btn-ad-free-coins:disabled{opacity:.78;cursor:default;background:rgba(15,23,42,.9);border-color:rgba(148,163,184,.45);color:#cbd5e1;box-shadow:none;animation:none;transform:translateY(-50%);}
      #btn-ad-free-coins:disabled::after{display:none;}
      #btn-ad-free-coins:disabled .bac-tag{background:rgba(148,163,184,.28);color:#cbd5e1;}
      .bof-modal-ov{position:fixed;inset:0;z-index:14500;background:rgba(4,7,14,.78);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);display:none;align-items:center;justify-content:center;padding:16px;pointer-events:auto;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;}
      .bof-modal-ov.is-open{display:flex;}
      .bof-modal-card{width:100%;max-width:350px;max-height:90vh;overflow-y:auto;background:linear-gradient(180deg,rgba(20,24,36,.98),rgba(10,13,22,.98));border:1px solid rgba(251,191,36,.42);border-radius:16px;padding:18px;color:#f8fafc;box-shadow:0 24px 60px rgba(0,0,0,.6);text-align:center;}
      .bof-modal-card-coin{border-color:rgba(52,211,153,.5);}
      .bof-btn-coin{padding:11px 14px;border-radius:10px;border:none;background:linear-gradient(135deg,#10b981,#059669);color:#022c22;font:800 12px/1 sans-serif;letter-spacing:.05em;cursor:pointer;touch-action:manipulation;}
      .bom-list{display:flex;flex-direction:column;gap:10px;margin:12px 0 14px;}
      .bom-opt{width:100%;text-align:left;padding:12px 14px;border-radius:12px;cursor:pointer;pointer-events:auto;touch-action:manipulation;position:relative;overflow:hidden;border:1px solid rgba(255,255,255,.16);color:#fff;transition:transform .12s ease;}
      .bom-opt:active{transform:scale(.98);}
      .bom-opt-49{background:linear-gradient(135deg,rgba(6,44,33,.95),rgba(11,22,34,.95));border-color:rgba(52,211,153,.6);}
      .bom-opt-199{background:linear-gradient(135deg,rgba(42,30,10,.95),rgba(16,18,28,.95));border-color:rgba(251,191,36,.65);}
      .bom-opt-row{display:flex;align-items:center;justify-content:space-between;gap:10px;}
      .bom-opt-title{font:800 15px/1.15 sans-serif;color:#fff;}
      .bom-opt-desc{font:500 11px/1.3 sans-serif;color:#cbd5e1;margin-top:3px;}
      .bom-opt-price{text-align:right;flex-shrink:0;}
      .bom-opt-old{display:block;font:600 11px/1 sans-serif;color:#94a3b8;text-decoration:line-through;}
      .bom-opt-new-49{font:900 20px/1.1 sans-serif;color:#34d399;}
      .bom-opt-new-199{font:900 20px/1.1 sans-serif;color:#fbbf24;}
      .bof-qr-img{width:176px;height:176px;object-fit:contain;border-radius:12px;background:#fff;padding:8px;margin:10px auto;display:block;}
      .bof-steps{margin:10px 0 0;padding:12px 12px 12px 28px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);text-align:left;font-size:12px;line-height:1.55;color:#cbd5e1;}
      .bof-input{width:100%;box-sizing:border-box;padding:11px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.22);background:rgba(2,6,23,.85);color:#fff;font:700 13px/1 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.08em;text-align:center;text-transform:uppercase;margin:12px 0;}
      .bof-btn-gold{padding:11px 14px;border-radius:10px;border:none;background:linear-gradient(135deg,#f59e0b,#d97706);color:#0f172a;font:800 12px/1 sans-serif;letter-spacing:.05em;cursor:pointer;touch-action:manipulation;}
      .bof-btn-sec{padding:10px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#e2e8f0;font:700 12px/1 sans-serif;cursor:pointer;touch-action:manipulation;}
    `;
    document.head.appendChild(st);
  }

  function openQrModal() {
    injectStyles();
    const sale = isFlashSaleActive();
    if (!_qrModal) {
      const ov = document.createElement("div");
      ov.id = "bharat-offer-qr-modal";
      ov.className = "bof-modal-ov";
      ov.innerHTML = `
        <div class="bof-modal-card">
          <div id="bof-qr-badge" class="bof-badge">LIMITED OFFER</div>
          <h2 style="margin:4px 0 4px;font-size:18px;font-weight:800;color:#fff;">Unlock All Vehicles</h2>
          <div style="display:flex;align-items:baseline;justify-content:center;gap:8px;margin-bottom:4px;">
            <span id="bof-qr-old" style="font-size:14px;color:#94a3b8;text-decoration:line-through;">&#8377;499</span>
            <span id="bof-qr-new" style="font-size:26px;font-weight:900;color:#fbbf24;">&#8377;199</span>
          </div>
          <div id="bof-qr-timer" style="display:none;font:800 11px/1 ui-monospace,monospace;color:#fca5a5;letter-spacing:.06em;margin-bottom:6px;"></div>
          <img id="bof-qr-img" src="${QR_SRC}" alt="UPI QR Code" class="bof-qr-img" decoding="async" />
          <ol class="bof-steps">
            <li>Scan the QR code.</li>
            <li>Pay <strong id="bof-qr-pay">&#8377;199</strong>.</li>
            <li>Take a screenshot of successful payment.</li>
            <li>Send the payment screenshot to our Instagram account (<strong>${INSTAGRAM_HANDLE}</strong>).</li>
            <li>After manual payment verification, receive a redeem code.</li>
            <li>Enter the redeem code in the game to unlock all vehicles.</li>
          </ol>
          <p style="font-size:11px;color:#fbbf24;margin:10px 0 12px;line-height:1.4;">Payment does not automatically unlock vehicles. Unlocking happens after entering a valid redeem code.</p>
          <a id="bof-dm-insta" href="${INSTAGRAM_DM_URL}" target="_blank" rel="noopener noreferrer" style="display:block;width:100%;box-sizing:border-box;padding:11px 14px;border-radius:10px;background:linear-gradient(135deg,#e1306c,#f56040,#fcaf45);color:#fff;font:800 12px/1 sans-serif;letter-spacing:.05em;text-decoration:none;text-align:center;margin-bottom:8px;touch-action:manipulation;">DM ON INSTAGRAM (${INSTAGRAM_HANDLE})</a>
          <div style="display:flex;gap:8px;">
            <button type="button" id="bof-qr-redeem" class="bof-btn-gold" style="flex:1;">ENTER REDEEM CODE</button>
            <button type="button" id="bof-qr-close" class="bof-btn-sec">CLOSE</button>
          </div>
        </div>
      `;
      document.body.appendChild(ov);
      ov.querySelector("#bof-qr-close").addEventListener("click", () => ov.classList.remove("is-open"));
      ov.addEventListener("click", (e) => { if (e.target === ov) ov.classList.remove("is-open"); });
      ov.querySelector("#bof-qr-redeem").addEventListener("click", () => {
        ov.classList.remove("is-open");
        openRedeemModal();
      });
      _qrModal = ov;
    }
    const badgeEl = _qrModal.querySelector("#bof-qr-badge");
    const oldEl = _qrModal.querySelector("#bof-qr-old");
    const newEl = _qrModal.querySelector("#bof-qr-new");
    const timerEl = _qrModal.querySelector("#bof-qr-timer");
    const imgEl = _qrModal.querySelector("#bof-qr-img");
    const payEl = _qrModal.querySelector("#bof-qr-pay");
    if (sale) {
      badgeEl.textContent = "50% OFF \u2022 12-HOUR FLASH SALE";
      badgeEl.style.background = "rgba(239,68,68,.24)";
      badgeEl.style.color = "#fca5a5";
      badgeEl.style.borderColor = "rgba(248,113,113,.55)";
      oldEl.textContent = "\u20B9199";
      newEl.textContent = "\u20B999";
      imgEl.src = QR_99_SRC;
      payEl.textContent = "\u20B999";
      timerEl.style.display = "block";
      timerEl.textContent = `ENDS IN ${fmtFlashLeft(getFlashRemainingMs())}`;
    } else {
      badgeEl.textContent = "LIMITED OFFER";
      badgeEl.style.background = "";
      badgeEl.style.color = "";
      badgeEl.style.borderColor = "";
      oldEl.textContent = "\u20B9499";
      newEl.textContent = "\u20B9199";
      imgEl.src = QR_SRC;
      payEl.textContent = "\u20B9199";
      timerEl.style.display = "none";
    }
    _qrModal.classList.add("is-open");
  }

  function openCoinsQrModal() {
    injectStyles();
    if (!_coinsQrModal) {
      const ov = document.createElement("div");
      ov.id = "bharat-coins-qr-modal";
      ov.className = "bof-modal-ov";
      ov.innerHTML = `
        <div class="bof-modal-card bof-modal-card-coin">
          <div class="bof-badge-coin">MOST POPULAR &bull; BEST STARTER</div>
          <h2 style="margin:4px 0 4px;font-size:19px;font-weight:900;color:#fff;">10,000 Coins Pack</h2>
          <div style="display:flex;align-items:baseline;justify-content:center;gap:8px;margin-bottom:6px;">
            <span style="font-size:14px;color:#94a3b8;text-decoration:line-through;">&#8377;149</span>
            <span style="font-size:26px;font-weight:900;color:#34d399;">&#8377;49</span>
          </div>
          <img src="${COINS_QR_SRC}" alt="UPI QR Code for 10,000 Coins" class="bof-qr-img" decoding="async" />
          <ol class="bof-steps">
            <li>Scan the QR code.</li>
            <li>Pay &#8377;49.</li>
            <li>Take a screenshot of successful payment.</li>
            <li>Send the payment screenshot to our Instagram account (<strong>${INSTAGRAM_HANDLE}</strong>).</li>
            <li>After manual verification, receive your <strong>10,000 Coins</strong> redeem code.</li>
            <li>Tap <strong>REDEEM CODE</strong> in the garage to add coins instantly.</li>
          </ol>
          <p style="font-size:11px;color:#34d399;margin:10px 0 12px;line-height:1.4;">One-time code credits 10,000 coins straight to your garage wallet.</p>
          <a id="bof-coin-dm-insta" href="${INSTAGRAM_DM_URL}" target="_blank" rel="noopener noreferrer" style="display:block;width:100%;box-sizing:border-box;padding:11px 14px;border-radius:10px;background:linear-gradient(135deg,#e1306c,#f56040,#fcaf45);color:#fff;font:800 12px/1 sans-serif;letter-spacing:.05em;text-decoration:none;text-align:center;margin-bottom:8px;touch-action:manipulation;">DM ON INSTAGRAM (${INSTAGRAM_HANDLE})</a>
          <div style="display:flex;gap:8px;">
            <button type="button" id="bof-coin-qr-redeem" class="bof-btn-coin" style="flex:1;">ENTER REDEEM CODE</button>
            <button type="button" id="bof-coin-qr-close" class="bof-btn-sec">CLOSE</button>
          </div>
        </div>
      `;
      document.body.appendChild(ov);
      ov.querySelector("#bof-coin-qr-close").addEventListener("click", () => ov.classList.remove("is-open"));
      ov.addEventListener("click", (e) => { if (e.target === ov) ov.classList.remove("is-open"); });
      ov.querySelector("#bof-coin-qr-redeem").addEventListener("click", () => {
        ov.classList.remove("is-open");
        openRedeemModal();
      });
      _coinsQrModal = ov;
    }
    _coinsQrModal.classList.add("is-open");
  }

  function openEarnGuideModal() {
    injectStyles();
    if (!_earnGuideModal) {
      const ov = document.createElement("div");
      ov.id = "bharat-earn-guide-modal";
      ov.className = "bof-modal-ov";
      ov.innerHTML = `
        <div class="bof-modal-card" style="border-color:rgba(52,211,153,.45);">
          <div class="bof-badge-coin">FREE COINS GUIDE</div>
          <h2 style="margin:5px 0 2px;font-size:18px;font-weight:900;color:#fff;">How to Earn Coins</h2>
          <p style="font-size:11px;color:#94a3b8;margin:0;">Earn coins automatically while driving or in the garage.</p>
          <div class="beg-list">
            <div class="beg-row">
              <div><div class="beg-label">&#x1F6E3; Drive Distance</div><div class="beg-sub">Keep driving any vehicle</div></div>
              <div class="beg-val">+10 / km</div>
            </div>
            <div class="beg-row">
              <div><div class="beg-label">&#x1F697; Close Overtake</div><div class="beg-sub">Safely pass traffic closely</div></div>
              <div class="beg-val">+5 / pass</div>
            </div>
            <div class="beg-row">
              <div><div class="beg-label">&#x26A1; High Speed (&gt;150 km/h)</div><div class="beg-sub">Hold speed above 150 km/h</div></div>
              <div class="beg-val">+5 / 10s</div>
            </div>
            <div class="beg-row" style="border-color:rgba(52,211,153,.35);background:rgba(16,185,129,.08);">
              <div><div class="beg-label" style="color:#6ee7b7;">&#x1F381; Garage Bonus</div><div class="beg-sub">Every 5 min &bull; max 10/day</div></div>
              <div class="beg-val" style="color:#34d399;">+60</div>
            </div>
          </div>
          <button type="button" id="beg-close" class="bof-btn-gold" style="width:100%;">GOT IT</button>
        </div>
      `;
      document.body.appendChild(ov);
      ov.querySelector("#beg-close").addEventListener("click", () => ov.classList.remove("is-open"));
      ov.addEventListener("click", (e) => { if (e.target === ov) ov.classList.remove("is-open"); });
      _earnGuideModal = ov;
    }
    _earnGuideModal.classList.add("is-open");
  }

  function openRedeemModal() {
    injectStyles();
    if (!_redeemModal) {
      const ov = document.createElement("div");
      ov.id = "bharat-redeem-modal";
      ov.className = "bof-modal-ov";
      ov.innerHTML = `
        <div class="bof-modal-card">
          <div class="bof-badge">REDEEM CODE</div>
          <h2 style="margin:6px 0 4px;font-size:18px;font-weight:800;color:#fff;">REDEEM YOUR CODE</h2>
          <p style="font-size:12px;color:#94a3b8;margin:0;">Enter your Unlock All or 10,000 Coins code below.</p>
          <input id="bof-redeem-input" class="bof-input" type="text" placeholder="BHARAT-... or COIN-..." maxlength="21" autocomplete="off" spellcheck="false" />
          <div id="bof-redeem-msg" style="min-height:18px;font-size:12px;margin-bottom:10px;line-height:1.4;"></div>
          <div style="display:flex;gap:8px;">
            <button type="button" id="bof-redeem-submit" class="bof-btn-gold" style="flex:1;">REDEEM</button>
            <button type="button" id="bof-redeem-close" class="bof-btn-sec">CLOSE</button>
          </div>
        </div>
      `;
      document.body.appendChild(ov);
      const input = ov.querySelector("#bof-redeem-input");
      const msg = ov.querySelector("#bof-redeem-msg");
      const submitBtn = ov.querySelector("#bof-redeem-submit");
      ov.querySelector("#bof-redeem-close").addEventListener("click", () => ov.classList.remove("is-open"));
      ov.addEventListener("click", (e) => { if (e.target === ov) ov.classList.remove("is-open"); });
      submitBtn.addEventListener("click", async () => {
        const code = (input.value || "").trim().toUpperCase();
        if (!code) {
          msg.style.color = "#f87171";
          msg.textContent = "Invalid redeem code.";
          return;
        }
        submitBtn.disabled = true;
        submitBtn.textContent = "CHECKING...";
        msg.style.color = "#93c5fd";
        msg.textContent = "Verifying code...";
        try {
          const devHeaders = await getStableDeviceHeader();
          const res = await fetch("/api/redeem", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json", ...devHeaders },
            body: JSON.stringify({ code }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data && data.ok && data.rewardType === "coins" && Number(data.coinsAwarded) > 0) {
            const amt = Number(data.coinsAwarded);
            let credited = false;
            if (ApexSim.VehicleShop && typeof ApexSim.VehicleShop.grantRedeemedCoins === "function") {
              credited = await ApexSim.VehicleShop.grantRedeemedCoins(amt);
            }
            if (credited) {
              msg.style.color = "#34d399";
              msg.textContent = `+${amt.toLocaleString("en-IN")} Coins added to your wallet!`;
              input.value = "";
            } else {
              msg.style.color = "#f87171";
              msg.textContent = "Wallet not ready. Please contact support with your code.";
            }
          } else if (res.ok && data && data.ok && data.allVehiclesUnlocked) {
            markAllVehiclesUnlocked();
            msg.style.color = "#4ade80";
            msg.textContent = "Congratulations! All vehicles have been unlocked permanently.";
          } else {
            msg.style.color = "#f87171";
            msg.textContent = (data && data.error) || "Unable to verify code. Please try again.";
          }
        } catch (_) {
          msg.style.color = "#f87171";
          msg.textContent = "Unable to verify code. Please try again.";
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = "REDEEM";
        }
      });
      _redeemModal = ov;
    }
    _redeemModal.classList.add("is-open");
  }

  function openOffersMenuModal() {
    injectStyles();
    if (!_offersMenuModal) {
      const ov = document.createElement("div");
      ov.id = "bharat-offers-menu-modal";
      ov.className = "bof-modal-ov";
      ov.innerHTML = `
        <div class="bof-modal-card">
          <div class="bof-badge">SPECIAL OFFERS</div>
          <h2 style="margin:4px 0 2px;font-size:19px;font-weight:900;color:#fff;">Choose Your Pack</h2>
          <p style="font-size:11px;color:#94a3b8;margin:0;">Select a plan below to pay via UPI &amp; get your code.</p>
          <div class="bom-list">
            <button type="button" id="bom-pick-49" class="bom-opt bom-opt-49">
              <div class="bof-badge-coin">MOST POPULAR &bull; INSTANT</div>
              <div class="bom-opt-row">
                <div>
                  <div class="bom-opt-title">10,000 Coins</div>
                  <div class="bom-opt-desc">Buy your favourite car fast</div>
                </div>
                <div class="bom-opt-price">
                  <span class="bom-opt-old">&#8377;149</span>
                  <span class="bom-opt-new-49">&#8377;49</span>
                </div>
              </div>
            </button>
            <button type="button" id="bom-pick-199" class="bom-opt bom-opt-199">
              <div id="bom-199-status" class="bof-badge">LIMITED OFFER</div>
              <div class="bom-opt-row">
                <div>
                  <div class="bom-opt-title">Unlock All Vehicles</div>
                  <div class="bom-opt-desc">Every car &amp; bike permanently</div>
                </div>
                <div class="bom-opt-price">
                  <span class="bom-opt-old">&#8377;499</span>
                  <span class="bom-opt-new-199">&#8377;199</span>
                </div>
              </div>
            </button>
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" id="bom-open-redeem" class="bof-btn-gold" style="flex:1;">REDEEM CODE</button>
            <button type="button" id="bom-close" class="bof-btn-sec">CLOSE</button>
          </div>
        </div>
      `;
      document.body.appendChild(ov);
      ov.querySelector("#bom-close").addEventListener("click", () => ov.classList.remove("is-open"));
      ov.addEventListener("click", (e) => { if (e.target === ov) ov.classList.remove("is-open"); });
      ov.querySelector("#bom-pick-49").addEventListener("click", () => {
        ov.classList.remove("is-open");
        openCoinsQrModal();
      });
      ov.querySelector("#bom-pick-199").addEventListener("click", () => {
        if (_allVehiclesUnlocked) return;
        ov.classList.remove("is-open");
        openQrModal();
      });
      ov.querySelector("#bom-open-redeem").addEventListener("click", () => {
        ov.classList.remove("is-open");
        openRedeemModal();
      });
      _offersMenuModal = ov;
    }
    updateMenuOwnedState();
    _offersMenuModal.classList.add("is-open");
  }

  function mountGarageOffer() {
    if (document.getElementById("bharat-offer-wrap")) return;
    const anchor = document.getElementById("lux-veh-specs");
    if (!anchor || !anchor.parentNode) return;
    injectStyles();
    const wrap = document.createElement("div");
    wrap.id = "bharat-offer-wrap";
    wrap.innerHTML = `
      <button type="button" id="bharat-offer-card">
        <div class="bof-badge">LIMITED OFFER</div>
        <div class="bof-title">UNLOCK ALL VEHICLES</div>
        <div class="bof-price"><span class="bof-old">&#8377;499</span><span class="bof-new">&#8377;199</span></div>
        <div class="bof-sub">Unlock every vehicle permanently</div>
      </button>
      <button type="button" id="btn-open-redeem">REDEEM CODE</button>
      <button type="button" id="btn-how-to-earn">? HOW TO EARN COINS</button>
    `;
    anchor.parentNode.appendChild(wrap);
    const garageStage = document.getElementById("lux-veh-select") || anchor.parentNode;
    const adBtn = document.createElement("button");
    adBtn.type = "button";
    adBtn.id = "btn-ad-free-coins";
    adBtn.textContent = "FREE +60 COINS (10/10)";
    garageStage.appendChild(adBtn);
    const banner = wrap.querySelector("#bharat-offer-card");
    const renderBanner = () => {
      if (isFlashSaleActive()) {
        const left = fmtFlashLeft(getFlashRemainingMs());
        banner.style.borderColor = "#facc15";
        banner.innerHTML = `
          <div class="bof-top-row">
            <span class="bof-loot-pill">&#128293; 50% OFF</span>
            <span class="bof-per-car">ONLY &#8377;5 / CAR</span>
          </div>
          <div class="bof-hero-price">
            <span class="bof-hero-new">&#8377;99</span>
            <span class="bof-hero-old">&#8377;199</span>
            <span class="bof-save-tag">SAVE &#8377;100</span>
          </div>
          <div class="bof-hero-title">ALL 20+ VEHICLES &bull; PERMANENT</div>
          <div class="bof-cta-bar">&#9889; UNLOCK ALL NOW &rarr;</div>
          <div class="bof-timer-line">DEAL ENDS IN ${left}</div>
        `;
        if (_qrModal && _qrModal.classList.contains("is-open")) {
          const tEl = _qrModal.querySelector("#bof-qr-timer");
          if (tEl) tEl.textContent = `ENDS IN ${left}`;
        }
      } else {
        banner.style.borderColor = "";
        banner.innerHTML = `
          <div class="bof-badge">LIMITED OFFER</div>
          <div class="bof-title">UNLOCK ALL VEHICLES</div>
          <div class="bof-price"><span class="bof-old">&#8377;499</span><span class="bof-new">&#8377;199</span></div>
          <div class="bof-sub">Unlock every vehicle permanently</div>
        `;
      }
    };
    renderBanner();
    setInterval(renderBanner, 1000);
    banner.addEventListener("click", () => {
      openQrModal();
    });
    wrap.querySelector("#btn-open-redeem").addEventListener("click", openRedeemModal);
    wrap.querySelector("#btn-how-to-earn").addEventListener("click", openEarnGuideModal);

    let _adCdTimer = null;
    const todayKey = () => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };
    const readAdState = () => {
      try {
        const raw = global.localStorage && global.localStorage.getItem(AD_COIN_CD_LS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            const count = parsed.day === todayKey() ? (Number(parsed.count) || 0) : 0;
            return { lastAt: Number(parsed.lastAt) || 0, day: todayKey(), count };
          }
        }
      } catch (_) {}
      return { lastAt: 0, day: todayKey(), count: 0 };
    };
    const writeAdState = (st) => {
      try { if (global.localStorage) global.localStorage.setItem(AD_COIN_CD_LS_KEY, JSON.stringify(st)); } catch (_) {}
    };
    const fmtLeft = (ms) => {
      const total = Math.max(0, Math.ceil(ms / 1000));
      const m = Math.floor(total / 60);
      const s = total % 60;
      return `${m}:${String(s).padStart(2, "0")}`;
    };
    const updateAdBtn = () => {
      const render = (tag, main, sub, disabled) => {
        adBtn.disabled = disabled;
        adBtn.innerHTML = `<span class="bac-tag">${tag}</span><span class="bac-main">${main}</span><span class="bac-sub">${sub}</span>`;
      };
      const st = readAdState();
      const remDaily = Math.max(0, AD_COIN_DAILY_MAX - st.count);
      const leftMs = AD_COIN_COOLDOWN_MS - (Date.now() - st.lastAt);
      if (remDaily <= 0) {
        if (_adCdTimer) { clearInterval(_adCdTimer); _adCdTimer = null; }
        render("DONE", "LIMIT REACHED", `0/${AD_COIN_DAILY_MAX} TODAY`, true);
      } else if (leftMs > 0) {
        render("WAIT", fmtLeft(leftMs), `NEXT +${AD_COIN_REWARD} COINS`, true);
        if (!_adCdTimer) {
          _adCdTimer = setInterval(() => {
            const cur = readAdState();
            const rDaily = Math.max(0, AD_COIN_DAILY_MAX - cur.count);
            const rem = AD_COIN_COOLDOWN_MS - (Date.now() - cur.lastAt);
            if (rDaily <= 0) {
              clearInterval(_adCdTimer);
              _adCdTimer = null;
              render("DONE", "LIMIT REACHED", `0/${AD_COIN_DAILY_MAX} TODAY`, true);
            } else if (rem <= 0) {
              clearInterval(_adCdTimer);
              _adCdTimer = null;
              render("FREE", `+${AD_COIN_REWARD} COINS`, `${rDaily}/${AD_COIN_DAILY_MAX} LEFT`, false);
            } else {
              render("WAIT", fmtLeft(rem), `NEXT +${AD_COIN_REWARD} COINS`, true);
            }
          }, 1000);
        }
      } else {
        if (_adCdTimer) { clearInterval(_adCdTimer); _adCdTimer = null; }
        render("FREE", `+${AD_COIN_REWARD} COINS`, `${remDaily}/${AD_COIN_DAILY_MAX} LEFT`, false);
      }
    };
    updateAdBtn();
    adBtn.addEventListener("click", () => {
      const st = readAdState();
      if (st.count >= AD_COIN_DAILY_MAX) { updateAdBtn(); return; }
      if (AD_COIN_COOLDOWN_MS - (Date.now() - st.lastAt) > 0) { updateAdBtn(); return; }
      const nextSt = { lastAt: Date.now(), day: todayKey(), count: st.count + 1 };
      writeAdState(nextSt);
      try { global.open(AD_DIRECT_LINK, "_blank", "noopener,noreferrer"); } catch (_) {}
      if (ApexSim.VehicleShop && typeof ApexSim.VehicleShop.awardCoins === "function") {
        setTimeout(() => {
          ApexSim.VehicleShop.awardCoins(AD_COIN_REWARD, "");
        }, 10000);
      }
      updateAdBtn();
    });

    _offerUi = { wrap, banner, adBtn };
    if (_allVehiclesUnlocked) applyUnlockedState();
  }

  function probeUrlBlocked(url, timeoutMs) {
    return new Promise((resolve) => {
      if (typeof global.fetch !== "function") { resolve(false); return; }
      let settled = false;
      const done = (blocked) => {
        if (!settled) { settled = true; clearTimeout(timer); resolve(blocked); }
      };
      const timer = setTimeout(() => done(false), timeoutMs || 4500);
      try {
        global.fetch(url, { mode: "no-cors", cache: "no-store", credentials: "omit" })
          .then(() => done(false))
          .catch(() => done(!(global.navigator && global.navigator.onLine === false)));
      } catch (_) {
        done(true);
      }
    });
  }

  function checkAdBlocker() {
    return new Promise((resolve) => {
      if (typeof location !== "undefined" && (location.hostname === "127.0.0.1" || location.hostname === "localhost")) {
        resolve(false);
        return;
      }
      if (global.navigator && global.navigator.onLine === false) {
        resolve(false);
        return;
      }
      // 1. Cosmetic filter bait (catches uBlock / AdBlock / AdGuard extensions)
      let baitBlocked = false;
      try {
        const bait = document.createElement("div");
        bait.className = "adsbox ad-banner ad-placement pub_300x250 text-ad";
        bait.style.cssText = "position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;pointer-events:none;";
        bait.innerHTML = "&nbsp;";
        document.body.appendChild(bait);
        const cs = global.getComputedStyle ? global.getComputedStyle(bait) : null;
        if (bait.offsetHeight === 0 || (cs && (cs.display === "none" || cs.visibility === "hidden"))) {
          baitBlocked = true;
        }
        bait.remove();
      } catch (_) {}
      if (baitBlocked) { resolve(true); return; }

      // 2. Network / Private DNS probe (catches AdGuard DNS, NextDNS, Control D, Pi-hole, Brave Shields)
      // Uses fetch(no-cors) only — never injects a duplicate Monetag script tag.
      Promise.all([
        probeUrlBlocked("https://nap5k.com/tag.min.js?_=" + Date.now(), 4500),
        probeUrlBlocked("https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?_=" + Date.now(), 4500),
        probeUrlBlocked("https://securepubads.g.doubleclick.net/tag/js/gpt.js?_=" + Date.now(), 4500),
      ]).then((results) => {
        if (global.navigator && global.navigator.onLine === false) {
          resolve(false);
          return;
        }
        // Only trigger if the player really has internet (confirm with same-origin ping if needed)
        const anyBlocked = results.some(Boolean);
        if (!anyBlocked) { resolve(false); return; }
        probeUrlBlocked(global.location.origin + "/sw.js?_adchk=" + Date.now(), 3000).then((originDown) => {
          resolve(!originDown);
        });
      });
    });
  }

  let _adblockModal = null;
  function showAdBlockerModal() {
    injectStyles();
    if (!_adblockModal) {
      const ov = document.createElement("div");
      ov.id = "bharat-adblock-modal";
      ov.className = "bof-modal-ov";
      ov.style.zIndex = "19000";
      ov.innerHTML = `
        <div class="bof-modal-card" style="border-color:rgba(248,113,113,.55);">
          <div style="width:52px;height:52px;margin:0 auto 10px;border-radius:50%;background:rgba(239,68,68,.16);border:1.5px solid rgba(248,113,113,.55);display:flex;align-items:center;justify-content:center;font-size:24px;">&#x1F6AB;</div>
          <div class="bof-badge" style="background:rgba(239,68,68,.2);color:#fca5a5;border-color:rgba(248,113,113,.45);">AD BLOCKER DETECTED</div>
          <h2 style="margin:6px 0 8px;font-size:18px;font-weight:900;color:#fff;">Please Turn Off Ad Blocker</h2>
          <p style="font-size:12px;line-height:1.55;color:#cbd5e1;margin:0 0 14px;">
            Ads help keep <strong>Bharat by Vishal Yadav</strong> free for everyone.<br/>
            Disable your Ad Blocker, Brave Shields, or Private DNS and tap below.
          </p>
          <div id="bab-status" style="min-height:16px;font-size:11px;color:#fca5a5;margin-bottom:10px;"></div>
          <button type="button" id="bab-retry" class="bof-btn-gold" style="width:100%;">I TURNED IT OFF &bull; RELOAD</button>
        </div>
      `;
      document.body.appendChild(ov);
      const retryBtn = ov.querySelector("#bab-retry");
      const statusEl = ov.querySelector("#bab-status");
      retryBtn.addEventListener("click", async () => {
        retryBtn.disabled = true;
        retryBtn.textContent = "CHECKING...";
        statusEl.textContent = "";
        const blocked = await checkAdBlocker();
        if (blocked) {
          retryBtn.disabled = false;
          retryBtn.textContent = "I TURNED IT OFF \u2022 RELOAD";
          statusEl.textContent = "Ad blocker is still active. Please disable it and try again.";
        } else {
          ov.classList.remove("is-open");
          global.location.reload();
        }
      });
      _adblockModal = ov;
    }
    _adblockModal.classList.add("is-open");
  }

  function init() {
    mountGarageOffer();
    syncEntitlement();
    setTimeout(() => {
      checkAdBlocker().then((blocked) => {
        if (blocked) showAdBlockerModal();
      });
    }, 1800);
  }

  if (global.document) {
    if (global.document.readyState === "loading") {
      global.document.addEventListener("DOMContentLoaded", init, { once: true });
    } else {
      init();
    }
  }

  ApexSim.UnlockOffer = {
    hasAllVehicles,
    isChecked: () => _checkedServer,
    syncEntitlement,
    openOffersMenuModal,
    openEarnGuideModal,
    openCoinsQrModal,
    openQrModal,
    openRedeemModal,
  };
})(window);
