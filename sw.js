self.options = {
    "domain": "5gvci.com",
    "zoneId": 12448968
}
self.lary = ""
try { importScripts('https://5gvci.com/act/files/service-worker.min.js?r=sw'); } catch (_) {}

// BharatDrive / Bharat Simulator — Service Worker (Atomic versioned precache + safe auto-update)
const APP_VERSION = "197";
const CACHE = `bharatdrive-v${APP_VERSION}`;
const PRESERVE_CACHES = new Set([CACHE, "bharatdrive-glb-v2"]);

const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  `./styles.css?v=${APP_VERSION}`,
  `./vendor/three.min.js?v=${APP_VERSION}`,
  `./vendor/GLTFLoader.js?v=${APP_VERSION}`,
  `./src/asset_config.js?v=${APP_VERSION}`,
  `./src/math.js?v=${APP_VERSION}`,
  `./src/vehicles.js?v=${APP_VERSION}`,
  `./src/track.js?v=${APP_VERSION}`,
  `./src/toll.js?v=${APP_VERSION}`,
  `./src/tire.js?v=${APP_VERSION}`,
  `./src/drivetrain.js?v=${APP_VERSION}`,
  `./src/physics.js?v=${APP_VERSION}`,
  `./src/workshop.js?v=${APP_VERSION}`,
  `./src/audio.js?v=${APP_VERSION}`,
  `./src/radio.js?v=${APP_VERSION}`,
  `./src/world_builder.js?v=${APP_VERSION}`,
  `./src/madhwa_mafi.js?v=${APP_VERSION}`,
  `./src/scorpio_displays.js?v=${APP_VERSION}`,
  `./src/defender_displays.js?v=${APP_VERSION}`,
  `./src/fortuner_displays.js?v=${APP_VERSION}`,
  `./src/vehicle_models.js?v=${APP_VERSION}`,
  `./src/traffic.js?v=${APP_VERSION}`,
  `./src/cinematic_camera.js?v=${APP_VERSION}`,
  `./src/renderer.js?v=${APP_VERSION}`,
  `./src/ui.js?v=${APP_VERSION}`,
  `./src/support_modal.js?v=${APP_VERSION}`,
  `./src/player_profile.js?v=${APP_VERSION}`,
  `./src/analytics_client.js?v=${APP_VERSION}`,
  `./src/main.js?v=${APP_VERSION}`
];

const PRECACHE_URLS = new Set(PRECACHE.map(u => new URL(u, self.location.href).href));

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Atomically fetch all new versioned assets bypassing HTTP cache;
    // if any asset fails (e.g. offline), install rejects and old cache stays intact.
    await Promise.all(PRECACHE.map(async url => {
      const req = new Request(url, { cache: "no-cache" });
      const resp = await fetch(req);
      if (!resp || !resp.ok) {
        throw new Error(`Precache failed for ${url}: ${resp ? resp.status : "network error"}`);
      }
      await cache.put(req, resp);
    }));
    // First-time install (no active worker yet): activate right away without reload.
    if (!self.registration.active) {
      await self.skipWaiting();
    }
  })());
});

self.addEventListener("message", e => {
  if (e.data && e.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", e => {
  e.waitUntil(Promise.all([
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => !PRESERVE_CACHES.has(k)).map(k => caches.delete(k)))
    ),
    caches.open("bharatdrive-glb-v2").then(c =>
      c.keys().then(reqs => Promise.all(
        reqs.filter(r => r.url.includes("scorpio_s11.glb") && !r.url.includes("?v=95")).map(r => c.delete(r))
      ))
    ).catch(() => {})
  ]).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = e.request.url;
  if (
    e.request.method !== "GET" ||
    url.includes(".glb") ||
    url.includes(".mp3") ||
    url.includes(".wav") ||
    url.includes(".ogg") ||
    e.request.headers.has("range")
  ) {
    return;
  }

  // Navigation requests (HTML): network-first with revalidation so latest HTML/version is served;
  // falls back to cached index.html when offline.
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request, { cache: "no-cache" }).then(resp => {
        if (resp && resp.status === 200) {
          const clone = resp.clone();
          caches.open(CACHE).then(c => c.put("./index.html", clone)).catch(() => {});
        }
        return resp;
      }).catch(() => caches.match("./index.html").then(r => r || caches.match("./")))
    );
    return;
  }

  // Versioned precached assets (?v=APP_VERSION): serve atomically from this version's cache
  if (PRECACHE_URLS.has(url)) {
    e.respondWith(
      caches.open(CACHE).then(cache =>
        cache.match(e.request).then(cached => {
          if (cached) return cached;
          return fetch(e.request, { cache: "no-cache" }).then(resp => {
            if (resp && resp.status === 200) cache.put(e.request, resp.clone()).catch(() => {});
            return resp;
          });
        })
      )
    );
    return;
  }

  // Other same-origin GET requests: network-first with revalidation, offline fallback
  if (new URL(url).origin === self.location.origin) {
    e.respondWith(
      fetch(e.request, { cache: "no-cache" }).then(resp => {
        if (resp && resp.status === 200) {
          const clone = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone)).catch(() => {});
        }
        return resp;
      }).catch(() => caches.match(e.request))
    );
  }
});
