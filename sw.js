// Money Nest: lets the Home Screen app open without internet after the first visit.
// It always tries the internet first, so changes show up as soon as you're online.
// Only the locked page and its icons are saved; the passcode is still needed to open it.
const CACHE = "money-nest-v1";
const FILES = ["./", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png",
               "icons/icon-512.png", "icons/icon-maskable-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("money-nest-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = req.mode === "navigate" ? "./" : req;
    const net = fetch(req).then(res => {
      if (res.ok && res.type === "basic") cache.put(key, res.clone());
      return res;
    });
    const saved = await cache.match(key, { ignoreSearch: true });
    if (!saved) return net;
    // Online: the fresh copy. Offline, or a very slow connection: the saved copy.
    return Promise.race([net.catch(() => saved), new Promise(r => setTimeout(() => r(saved), 6000))]);
  })());
});
