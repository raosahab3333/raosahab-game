// BharatDrive / Bharat Simulator — Service Worker (Atomic versioned precache + safe auto-update)
const APP_VERSION = "522-seltos-local";
const CACHE = `bharatdrive-v${APP_VERSION}`;
const PRESERVE_CACHES = new Set([CACHE, "bharatdrive-glb-v2"]);

const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-192-maskable.png",
  "./icons/icon-512-maskable.png",
  "./icons/apple-touch-icon.png",
  `./assets/ui/launch_lineup.jpg?v=${APP_VERSION}`,
  `./styles.css?v=${APP_VERSION}`,
  `./vendor/three.min.js?v=${APP_VERSION}`,
  `./vendor/GLTFLoader.js?v=${APP_VERSION}`,
  `./src/asset_config.js?v=${APP_VERSION}`,
  `./src/math.js?v=${APP_VERSION}`,
  `./src/vehicles.js?v=${APP_VERSION}`,
  `./src/calibration.js?v=${APP_VERSION}`,
  `./src/track.js?v=${APP_VERSION}`,
  `./src/toll.js?v=${APP_VERSION}`,
  `./src/tire.js?v=${APP_VERSION}`,
  `./src/drivetrain.js?v=${APP_VERSION}`,
  `./src/physics.js?v=${APP_VERSION}`,
  `./src/workshop.js?v=${APP_VERSION}`,
  `./src/audio.js?v=${APP_VERSION}`,
  `./src/radio.js?v=${APP_VERSION}`,
  `./src/bgm.js?v=${APP_VERSION}`,
  `./src/roadside_nature.js?v=${APP_VERSION}`,
  `./src/world_builder.js?v=${APP_VERSION}`,
  `./src/madhwa_mafi.js?v=${APP_VERSION}`,
  `./src/farmhouse.js?v=${APP_VERSION}`,
  `./src/scorpio_displays.js?v=${APP_VERSION}`,
  `./src/defender_displays.js?v=${APP_VERSION}`,
  `./src/fortuner_displays.js?v=${APP_VERSION}`,
  `./src/vehicle_models.js?v=${APP_VERSION}`,
  `./src/traffic.js?v=${APP_VERSION}`,
  `./src/cinematic_camera.js?v=${APP_VERSION}`,
  `./src/renderer.js?v=${APP_VERSION}`,
  `./src/ui.js?v=${APP_VERSION}`,
  `./src/support_modal.js?v=${APP_VERSION}`,
  `./src/device_identity.js?v=${APP_VERSION}`,
  `./src/player_profile.js?v=${APP_VERSION}`,
  `./src/vehicle_shop.js?v=${APP_VERSION}`,
  `./src/unlock_offer.js?v=${APP_VERSION}`,
  `./src/analytics_client.js?v=${APP_VERSION}`,
  `./src/main.js?v=${APP_VERSION}`
];

const PRECACHE_URLS = new Set(PRECACHE.map(u => new URL(u, self.location.href).href));

self.addEventListener("install", e => {
  e.waitUntil(self.skipWaiting());
  // Batched non-blocking background precache (6 at a time) so slow mobile networks
  // never saturate bandwidth competing with the active vehicle GLB download.
  caches.open(CACHE).then(async cache => {
    const BATCH = 6;
    for (let i = 0; i < PRECACHE.length; i += BATCH) {
      await Promise.allSettled(
        PRECACHE.slice(i, i + BATCH).map(url =>
          fetch(new Request(url, { cache: "no-store" }))
            .then(resp => (resp && resp.ok ? cache.put(url, resp) : null))
            .catch(() => {})
        )
      );
    }
  }).catch(() => {});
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
    url.includes("sw.js") ||
    url.includes("version.json") ||
    url.includes(".glb") ||
    url.includes(".mp3") ||
    url.includes(".wav") ||
    url.includes(".ogg") ||
    url.includes(".opus") ||
    e.request.headers.has("range")
  ) {
    return;
  }

  // Navigation requests (HTML): network-first with no-store so latest HTML/version is always served immediately;
  // falls back to cached index.html when offline.
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request, { cache: "no-store" }).then(resp => {
        if (resp && resp.status === 200) {
          const clone = resp.clone();
          caches.open(CACHE).then(c => c.put("./index.html", clone)).catch(() => {});
        }
        return resp;
      }).catch(() => caches.match("./index.html").then(r => r || caches.match("./")).then(r => r || new Response("<!doctype html><html><body style='background:#06090f;color:#f8fafc;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;text-align:center'><div><h2>Bharat by Vishal Yadav</h2><p>You are offline. Reconnect to load missing assets.</p></div></body></html>", { headers: { "Content-Type": "text/html" } })))
    );
    return;
  }

  // Versioned precached assets (?v=APP_VERSION): serve atomically from this version's cache
  if (PRECACHE_URLS.has(url)) {
    e.respondWith(
      caches.open(CACHE).then(cache =>
        cache.match(e.request).then(cached => {
          if (cached) return cached;
          return fetch(e.request, { cache: "no-store" }).then(resp => {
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
