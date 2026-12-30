const CACHE_NAME = "playrug-pwa-v57-181-songs-marley-raffi-jack-gemini";
const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png"
];

function cleanResponse(resp) {
  if (!resp || !resp.redirected) return resp;
  return new Response(resp.body, {
    status: resp.status || 200,
    statusText: resp.statusText || "OK",
    headers: new Headers(resp.headers)
  });
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        SHELL_ASSETS.map((u) =>
          fetch(u, { redirect: "follow", credentials: "same-origin" })
            .then((r) => (r && r.ok ? cache.put(u, cleanResponse(r)) : null))
            .catch(() => null)
        )
      )
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.endsWith(".bin")) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return cleanResponse(hit);
        const res = cleanResponse(await fetch(req.url, { redirect: "follow", credentials: "same-origin" }));
        if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
        return res;
      })
    );
    return;
  }

  event.respondWith(
    fetch(req.url, { redirect: "follow", credentials: "same-origin" })
      .then((res) => {
        const clean = cleanResponse(res);
        if (clean && clean.ok) {
          const clone = clean.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
        }
        return clean;
      })
      .catch(async () => {
        const hit = (await caches.match(req)) || (await caches.match("./index.html"));
        return cleanResponse(hit) || Response.error();
      })
  );
});
