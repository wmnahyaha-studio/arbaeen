// Offline: keep the site's own files so reading and practice work without a connection (voice still needs one).
// Answers from the cache at once and refreshes it in the background, so a new version arrives on the next visit.
const V = "arbaeen-v2";
const FILES = ["./", "index.html", "style.css", "app.js", "logic.js", "data.js", "config.js", "manifest.webmanifest",
  "assets/paper.jpg", "assets/icon-ink.png", "assets/lockup-ink.png", "assets/lockup-bone.png", "assets/icon-192.png",
  "assets/fonts/IBMPlexSansArabic-Regular.ttf", "assets/fonts/IBMPlexSansArabic-Medium.ttf", "assets/fonts/IBMPlexSansArabic-SemiBold.ttf", "assets/fonts/IBMPlexSansArabic-Bold.ttf"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys()
  .then((keys) => Promise.all(keys.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async (c) => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
