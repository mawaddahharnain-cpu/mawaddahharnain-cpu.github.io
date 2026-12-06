const CACHE = "planner-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  const sameSite = u.origin === self.location.origin;
  const sdk = u.hostname === "www.gstatic.com" && u.pathname.startsWith("/firebasejs/");
  if (!sameSite && !sdk) return; // Google sign-in and the database talk straight to the internet

  if (sdk) {
    // Firebase code files never change for a given version, so keep them
    e.respondWith(caches.match(r).then((hit) => hit || fetch(r).then((res) => {
      if (res.ok) { const c = res.clone(); caches.open(CACHE).then((ch) => ch.put(r, c)); }
      return res;
    })));
    return;
  }
  // Our own files: always try the internet first so updates show up, use the saved copy when offline
  e.respondWith(fetch(r).then((res) => {
    if (res.ok) { const c = res.clone(); caches.open(CACHE).then((ch) => ch.put(r, c)); }
    return res;
  }).catch(() => caches.match(r).then((hit) => hit || caches.match("./"))));
});
