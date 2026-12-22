// Persistent Browser-Installation Device Identity for Bharat by Vishal Yadav
// Note: Identifies a browser installation (not physical hardware). Stored in both
// localStorage and IndexedDB for recovery if one store is cleared.
(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const LS_KEY = "bharat_device_id_v1";
  const LS_META_KEY = "bharat_device_id_meta_v1";
  const IDB_NAME = "bharat_device_db";
  const IDB_STORE = "identity";
  const IDB_KEY = "device_id";
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  let _cachedId = null;
  let _cachedCreatedAt = 0;
  let _readyPromise = null;

  function isValidUuid(v) {
    return typeof v === "string" && UUID_RE.test(v.trim());
  }

  function generateUuidV4() {
    if (global.crypto && typeof global.crypto.randomUUID === "function") {
      try {
        const id = global.crypto.randomUUID().toLowerCase();
        if (isValidUuid(id)) return id;
      } catch (_) {}
    }
    const bytes = new Uint8Array(16);
    if (global.crypto && typeof global.crypto.getRandomValues === "function") {
      global.crypto.getRandomValues(bytes);
    } else {
      // Last-resort fallback only when Web Crypto is completely unavailable
      const seed = `${Date.now()}-${Math.random()}`;
      for (let i = 0; i < 16; i++) {
        bytes[i] = (seed.charCodeAt(i % seed.length) * 31 + Math.floor(Math.random() * 256)) & 0xff;
      }
    }
    bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
    bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant 10
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  function formatDisplayCode(uuid) {
    if (!isValidUuid(uuid)) return "BHARAT-DEV-0000-0000-0000";
    const clean = uuid.replace(/-/g, "").toUpperCase();
    return `BHARAT-DEV-${clean.slice(0, 4)}-${clean.slice(8, 12)}-${clean.slice(20, 24)}`;
  }

  function readLocalStorage() {
    try {
      const id = global.localStorage.getItem(LS_KEY);
      if (!isValidUuid(id)) return null;
      let createdAt = 0;
      try {
        const meta = JSON.parse(global.localStorage.getItem(LS_META_KEY) || "null");
        if (meta && Number.isFinite(meta.createdAt) && meta.createdAt > 0) createdAt = meta.createdAt;
      } catch (_) {}
      return { id: id.trim().toLowerCase(), createdAt };
    } catch (_) {
      return null;
    }
  }

  function writeLocalStorage(id, createdAt) {
    try {
      global.localStorage.setItem(LS_KEY, id);
      if (createdAt > 0) {
        global.localStorage.setItem(LS_META_KEY, JSON.stringify({ createdAt }));
      }
    } catch (_) {}
  }

  function openIdb() {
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

  function readIdb() {
    return openIdb().then((db) => {
      if (!db) return null;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, "readonly");
          const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
          req.onsuccess = () => {
            const val = req.result;
            db.close();
            if (val && typeof val === "object" && isValidUuid(val.id)) {
              resolve({ id: val.id.trim().toLowerCase(), createdAt: Number(val.createdAt) || 0 });
            } else if (isValidUuid(val)) {
              resolve({ id: val.trim().toLowerCase(), createdAt: 0 });
            } else {
              resolve(null);
            }
          };
          req.onerror = () => { db.close(); resolve(null); };
        } catch (_) {
          try { db.close(); } catch (__) {}
          resolve(null);
        }
      });
    });
  }

  function writeIdb(id, createdAt) {
    return openIdb().then((db) => {
      if (!db) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, "readwrite");
          tx.objectStore(IDB_STORE).put({ id, createdAt: createdAt || Date.now() }, IDB_KEY);
          tx.oncomplete = () => { db.close(); resolve(true); };
          tx.onerror = () => { db.close(); resolve(false); };
        } catch (_) {
          try { db.close(); } catch (__) {}
          resolve(false);
        }
      });
    });
  }

  function resolveConflict(a, b) {
    // Prefer the older record when timestamps are present; otherwise deterministic lexicographic order
    if (a.createdAt > 0 && b.createdAt > 0 && a.createdAt !== b.createdAt) {
      return a.createdAt < b.createdAt ? a : b;
    }
    return a.id <= b.id ? a : b;
  }

  function ensureReady() {
    if (_readyPromise) return _readyPromise;
    const lsRec = readLocalStorage();
    if (lsRec) {
      _cachedId = lsRec.id;
      _cachedCreatedAt = lsRec.createdAt;
    }
    _readyPromise = readIdb().then((idbRec) => {
      let chosen = null;
      if (lsRec && idbRec) {
        if (lsRec.id === idbRec.id) {
          chosen = { id: lsRec.id, createdAt: Math.min(lsRec.createdAt || idbRec.createdAt || Date.now(), idbRec.createdAt || lsRec.createdAt || Date.now()) };
        } else {
          chosen = resolveConflict(lsRec, idbRec);
          writeLocalStorage(chosen.id, chosen.createdAt);
          writeIdb(chosen.id, chosen.createdAt);
        }
      } else if (lsRec) {
        chosen = { id: lsRec.id, createdAt: lsRec.createdAt || Date.now() };
        writeIdb(chosen.id, chosen.createdAt);
      } else if (idbRec) {
        chosen = { id: idbRec.id, createdAt: idbRec.createdAt || Date.now() };
        writeLocalStorage(chosen.id, chosen.createdAt);
      } else {
        chosen = { id: generateUuidV4(), createdAt: Date.now() };
        writeLocalStorage(chosen.id, chosen.createdAt);
        writeIdb(chosen.id, chosen.createdAt);
      }
      _cachedId = chosen.id;
      _cachedCreatedAt = chosen.createdAt;
      syncUi();
      return _cachedId;
    }).catch(() => {
      if (!_cachedId) {
        _cachedId = generateUuidV4();
        _cachedCreatedAt = Date.now();
        writeLocalStorage(_cachedId, _cachedCreatedAt);
      }
      syncUi();
      return _cachedId;
    });
    return _readyPromise;
  }

  function getId() {
    if (!_cachedId) {
      const lsRec = readLocalStorage();
      if (lsRec) {
        _cachedId = lsRec.id;
        _cachedCreatedAt = lsRec.createdAt;
      } else {
        _cachedId = generateUuidV4();
        _cachedCreatedAt = Date.now();
        writeLocalStorage(_cachedId, _cachedCreatedAt);
      }
      ensureReady();
    }
    return _cachedId;
  }

  function getDisplayCode() {
    return formatDisplayCode(getId());
  }

  function fallbackCopyText(text) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.left = "-9999px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand && document.execCommand("copy");
      document.body.removeChild(ta);
      return !!ok;
    } catch (_) {
      return false;
    }
  }

  async function copyId() {
    const id = getId();
    if (global.navigator && global.navigator.clipboard && typeof global.navigator.clipboard.writeText === "function") {
      try {
        await global.navigator.clipboard.writeText(id);
        return true;
      } catch (_) {}
    }
    return fallbackCopyText(id);
  }

  function syncUi() {
    const codeEl = document.getElementById("bharat-device-id-code");
    if (codeEl && _cachedId) {
      codeEl.textContent = formatDisplayCode(_cachedId);
      codeEl.title = _cachedId;
    }
  }

  function bindUi() {
    syncUi();
    const btn = document.getElementById("btn-copy-device-id");
    if (!btn || btn.dataset.bound === "1") return;
    btn.dataset.bound = "1";
    btn.addEventListener("click", async () => {
      const ok = await copyId();
      const orig = btn.dataset.origLabel || btn.textContent || "COPY ID";
      btn.dataset.origLabel = orig;
      btn.textContent = ok ? "COPIED" : "COPY FAILED";
      btn.classList.toggle("is-copied", ok);
      setTimeout(() => {
        btn.textContent = orig;
        btn.classList.remove("is-copied");
      }, 2000);
    });
  }

  ensureReady();
  if (global.document) {
    if (global.document.readyState === "loading") {
      global.document.addEventListener("DOMContentLoaded", bindUi, { once: true });
    } else {
      bindUi();
    }
  }

  ApexSim.DeviceIdentity = {
    STORAGE_KEY: LS_KEY,
    ensureReady,
    getId,
    getDisplayCode,
    copyId,
  };
})(window);
