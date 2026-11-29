// BharatDrive / Bharat Simulator — Service Worker (Network-first for code so all devices auto-refresh)
const CACHE = "bharatdrive-v3";
const PRECACHE = [
  "/raosahab-game/",
  "/raosahab-game/index.html",
  "/raosahab-game/styles.css",
  "/raosahab-game/manifest.json",
  "/raosahab-game/icons/icon-192.png",
  "/raosahab-game/icons/icon-512.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE && k !== "bharatdrive-glb-v1").map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.url.includes(".glb") || e.request.headers.has("range")) {
    return;
  }
  if (e.request.method !== "GET") return;
  // Network-first so every device immediately receives game updates when online
  e.respondWith(
    fetch(e.request).then(resp => {
      if (resp && resp.status === 200) {
        const clone = resp.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone)).catch(() => {});
      }
      return resp;
    }).catch(() => caches.match(e.request))
  );
});
