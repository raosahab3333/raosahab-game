// BharatDrive 3D — Service Worker (PWA install support)
const CACHE = "bharatdrive-v2";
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
// Let browser stream large GLB / Range requests directly without SW buffering
self.addEventListener("fetch", e => {
  if (e.request.url.includes(".glb") || e.request.headers.has("range")) {
    return;
  }
  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request).then(resp => {
      if (resp && resp.status === 200 && e.request.method === "GET") {
        const clone = resp.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
      }
      return resp;
    }))
  );
});
