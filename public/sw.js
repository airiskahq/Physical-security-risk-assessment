// Offline support: keep the app shell and its files so the app opens with no signal.
// Assessment data lives in IndexedDB on the device, not in this cache.
const CACHE = "psra-v1"; // keep the name: renaming would drop cached built files and break the next offline start
// Only the app's own files are kept: the page, its built files, icons, the manifest and the user guide.
const SHELL = ["/", "/manifest.webmanifest", "/icon.svg", "/icon-192.png", "/icon-512.png", "/apple-touch-icon.png", "/user-guide.pdf"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/", "/manifest.webmanifest", "/icon.svg"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      // Drop anything an earlier version stored that isn't an app file.
      .then(() => caches.open(CACHE)).then((c) => c.keys().then((reqs) => Promise.all(reqs.map((r) => {
        const u = new URL(r.url);
        return u.pathname.startsWith("/_next/static/") || (SHELL.includes(u.pathname) && !u.search) ? null : c.delete(r);
      }))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  const url = new URL(req.url);
  // Built files never change at a given URL: cache first.
  if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })));
    return;
  }
  // Everything else: network first. Pages are stored as "/" and the shell files by path; nothing else is stored.
  const key = req.mode === "navigate" ? "/" : SHELL.includes(url.pathname) && !url.search ? url.pathname : null;
  e.respondWith(
    fetch(req)
      .then((res) => { if (res.ok && key) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(key, copy)); } return res; })
      .catch(() => caches.match(key ?? req).then((hit) => hit || (req.mode === "navigate" ? caches.match("/") : Response.error()))),
  );
});
