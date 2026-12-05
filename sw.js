// BharatDrive / Bharat Simulator — Service Worker (Network-first for code so all devices auto-refresh)
const CACHE = "bharatdrive-v126";
const PRECACHE = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(Promise.all([
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE && k !== "bharatdrive-glb-v2").map(k => caches.delete(k)))
    ),
    caches.open("bharatdrive-glb-v2").then(c =>
      c.keys().then(reqs => Promise.all(
        reqs.filter(r => r.url.includes("scorpio_s11.glb") && !r.url.includes("?v=95")).map(r => c.delete(r))
      ))
    ).catch(() => {})
  ]).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.url.includes(".glb") || e.request.headers.has("range")) {
    return;
  }
  if (e.request.method !== "GET") return;
  // Network-first with revalidation so every device immediately receives game updates when online
  e.respondWith(
    fetch(e.request, { cache: "no-cache" }).then(resp => {
      if (resp && resp.status === 200) {
        const clone = resp.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone)).catch(() => {});
      }
      return resp;
    }).catch(() => caches.match(e.request))
  );
});
