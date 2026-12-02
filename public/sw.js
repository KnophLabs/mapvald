/* Mapvald service worker.
 *
 * Primary purpose: make the app installable. Chrome only offers "Install" when
 * a service worker with a fetch handler is active alongside the manifest.
 *
 * Strategy: cache-first for same-origin static assets (JS/CSS are content-
 * hashed, so this is safe and speeds up repeat loads). Navigations, cross-origin
 * requests, and non-GET requests are left untouched so SSR pages and API calls
 * always hit the network and stay fresh. Full offline app-shell caching is a
 * deliberate follow-up, not done here. */
const CACHE = "mapvald-static-v2";

const ASSET_RE = /\.(?:js|css|woff2?|png|jpe?g|svg|webp|gif|ico)$/i;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") return;
  if (!ASSET_RE.test(url.pathname)) return;

  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE);
          cache.put(request, response.clone());
        }
        return response;
      } catch {
        return cached ?? Response.error();
      }
    })(),
  );
});
