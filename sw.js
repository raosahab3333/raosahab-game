// BharatDrive 3D — Service Worker (PWA install support)
const CACHE = "bharatdrive-v1";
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
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
// Network-first for GLB assets, cache-first for everything else
self.addEventListener("fetch", e => {
  if (e.request.url.includes(".glb")) {
    // Always network for large 3D models
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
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
