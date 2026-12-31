/*
 * Shas Radar — service worker.
 *
 * Two jobs:
 *
 *  1. Satisfy the browser's PWA installability check -- a registered worker
 *     with a fetch handler is still what some browsers gate the install prompt
 *     on.
 *  2. Keep a copy of the app shell, so tapping the installed icon paints the UI
 *     straight away rather than waiting on a round trip -- including while the
 *     API is still waking up (see static/config.js) or with no network at all.
 *
 * Network-first, cache only as a fallback. That ordering is the point: it
 * preserves the deploy-immediacy this app is otherwise careful about (the page
 * and its assets are served with Cache-Control: no-cache), because a reachable
 * network always wins and the cache answers only when the request fails
 * outright. A cached shell can therefore never outlive a deploy the way a
 * cache-first worker's would.
 *
 * The API is deliberately excluded: a search result is not the app, and a stale
 * one would be worse than an honest error.
 */
// How long a page or file may wait for the network before the saved copy is shown instead.
var NETWORK_WAIT_MS = 4000;
// After one wait ran out the network is taken as slow: for this long every page and file comes from the
// saved copy straight away, so a page does not wait its 4 seconds again for each file it asks for.
var SLOW_MODE_MS = 30000;
var slowUntil = 0;
var CACHE = "shas-radar-shell-v4";
// The tractates the visitor chose to save (static/offline-store.js): kept by the page, never
// cleared here.
var OFFLINE_CACHE = "shas-radar-offline-v1";
// The books saved for searching (static/saved-search.mjs).
var SEARCH_CACHE = "shas-radar-search-v1";

// Enough to render the page and have it ask for data. The font files and icons are
// not listed -- they get cached opportunistically below if and when they are used.
var SHELL = [
  "/",
  "/index.html",
  "/telemetry.js",
  "/config.js",
  "/router.js",
  "/learned-mishnayot.js",
  "/talmud-reviews.js",
  "/offline-store.js",
  "/saved-first.js",
  "/vendor/daf-renderer/daf-renderer.umd.js",
  "/bookmarks.js",
  "/reader-menu.js",
  "/guide.js",
  "/guide-lessons.js",
  "/install-offer.js",
  "/fresh-copy.js",
  "/saved-search.mjs",
  "/device-answer.mjs",
  "/device-search.mjs",
  "/i18n.js",
  "/drive-sync.js",
  "/app.js",
  "/styles.css",
  "/fonts/fonts.css",
  "/theme.js",
  "/manifest.json",
  "/calendar-bavli.json",
  "/calendar-mishnah.json",
  "/calendar-yerushalmi.json",
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches
      .open(CACHE)
      .then(function (cache) { return cache.addAll(SHELL); })
      // One asset failing to precache must not leave the worker uninstalled --
      // the fetch handler below re-caches whatever is actually used anyway.
      .catch(function () {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys.map(function (key) { return key === CACHE || key === OFFLINE_CACHE || key === SEARCH_CACHE ? null : caches.delete(key); })
        );
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var request = event.request;
  var url = new URL(request.url);

  // Left entirely alone: anything that isn't a plain same-origin GET, and the
  // API in particular. Note the API is same-origin when this page is served by
  // the app itself (Render, local uvicorn) and cross-origin when it is served
  // from Vercel -- this check has to catch the first case, the origin test
  // already covers the second.
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.pathname.indexOf("/api/") === 0
  ) {
    return;
  }

  // Every address of a page (/daf/..., /dafyomi, the home page) is the same document, so a
  // navigation is kept once, as /index.html, instead of once per page the visitor opened.
  var key = request.mode === "navigate" ? "/index.html" : request;

  var network = fetch(request).then(function (response) {
    if (response && response.ok) {
      var copy = response.clone();
      caches.open(CACHE).then(function (cache) { cache.put(key, copy); });
    }
    return response;
  });
  function fromCache() {
    // A navigation with nothing cached still deserves the app rather than the
    // browser's offline page.
    // The kept file is the same whoever asks: a host's `Vary: Origin` would hide it from a module's import.
    return caches.match(key, { ignoreVary: true }).then(function (hit) {
      return hit || Response.error();
    });
  }
  event.waitUntil(network.catch(function () { /* the copy shown stays */ }));
  // A weak connection can hang for a long time instead of failing, and the app would sit on its splash
  // screen. After a short wait the saved copy is shown; the request goes on and refreshes it.
  if (Date.now() < slowUntil) {
    event.respondWith(fromCache().then(function (hit) { return hit.type === "error" ? network : hit; }));
    return;
  }
  var answered = false; // the timer below also runs out after a network that answered long before
  network.then(function () { answered = true; }, function () { answered = true; });
  var slow = new Promise(function (resolve) { setTimeout(resolve, NETWORK_WAIT_MS); })
    .then(fromCache)
    .then(function (hit) {
      if (answered || hit.type === "error") return network;
      slowUntil = Date.now() + SLOW_MODE_MS;
      return hit;
    });
  // The host can refuse a file for a moment (Vercel's browser check answers a script with a page of its own),
  // and the app does not start without it: the saved copy stands in. A refused navigation is shown as it is,
  // since that page is how the visitor passes the check.
  var answer = network.then(function (response) {
    var refused = response.status === 403 || response.status === 429 || response.status >= 500;
    if (!refused || request.mode === "navigate") return response;
    return fromCache().then(function (hit) { return hit.type === "error" ? response : hit; });
  }, fromCache);
  event.respondWith(Promise.race([answer, slow]));
});

// A tap on the daily reminder brings the app forward, or opens it.
self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (windows) {
      if (windows.length) return windows[0].focus();
      return self.clients.openWindow("/");
    })
  );
});
