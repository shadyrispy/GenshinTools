/* eslint-env serviceworker */
/**
 * GGArtifact service worker — offline support without a build-time plugin.
 *
 * There is no precache manifest here on purpose. Generating one requires a
 * bundler plugin (Workbox / vite-plugin-pwa), and this app is served by a
 * Cloudflare Worker whose asset names are already content-hashed. Runtime
 * caching gets us the same offline behaviour with zero build coupling and
 * nothing to keep in sync.
 *
 * Strategies
 *   navigation  → network-first, fall back to the cached app shell.
 *                 Never cache-first: a stale index.html pins users to a dead
 *                 asset graph, which is the classic way to brick a SPA.
 *   /assets/*   → cache-first. Content-hashed, so a hit is always correct.
 *   media       → cache-first, capped. Character/weapon/artifact art is large,
 *                 immutable, and the bulk of the bytes on a cold load.
 *   everything  → straight to network, uncached (API, auth, analytics).
 *   else
 *
 * Bump CACHE_VERSION to invalidate every cache at once.
 */

const CACHE_VERSION = "v1";
const SHELL_CACHE = `ggartifact-shell-${CACHE_VERSION}`;
const ASSET_CACHE = `ggartifact-assets-${CACHE_VERSION}`;
const MEDIA_CACHE = `ggartifact-media-${CACHE_VERSION}`;

const KNOWN_CACHES = new Set([SHELL_CACHE, ASSET_CACHE, MEDIA_CACHE]);

/** Static art directories under `public/`. All immutable. */
const MEDIA_PREFIXES = [
  "/artifact/",
  "/character/",
  "/element/",
  "/enemy/",
  "/food/",
  "/weapon/",
  "/weapontype/",
];

/** Never intercept these — they are stateful or authenticated. */
const BYPASS_PREFIXES = ["/api/", "/cdn-cgi/", "/callback"];

/** Rough cap on cached media entries, trimmed oldest-first (FIFO by key order). */
const MEDIA_ENTRY_LIMIT = 400;

self.addEventListener("install", (event) => {
  // Warm the shell so the very first offline navigation has something to serve.
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.add(new Request("/", { cache: "reload" })))
      .catch(() => {
        // A failed warm-up must not block activation — the shell will be
        // populated by the first successful online navigation instead.
      })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith("ggartifact-"))
          .filter((name) => !KNOWN_CACHES.has(name))
          .map((name) => caches.delete(name))
      );
      await self.clients.claim();
    })()
  );
});

/**
 * Escape hatch: the page can tell a wedged worker to stand down. Paired with
 * the `unregisterServiceWorker()` helper on the client.
 */
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Only GET is cacheable, and only our own origin is ours to cache.
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (BYPASS_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) return;

  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(request));
    return;
  }

  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(cacheFirst(request, ASSET_CACHE));
    return;
  }

  if (MEDIA_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
    event.respondWith(cacheFirst(request, MEDIA_CACHE, MEDIA_ENTRY_LIMIT));
  }
});

/**
 * Network-first with a shell fallback. The cached copy is keyed on "/" rather
 * than the visited path, because this is a SPA — every route renders from the
 * same document.
 */
async function handleNavigation(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put("/", response.clone());
    return response;
  } catch {
    const cached = (await cache.match("/")) ?? (await cache.match(request));
    if (cached) return cached;
    return new Response(
      "<!doctype html><meta charset=utf-8><title>Offline</title><p>Offline — reconnect and reload.",
      { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }
}

async function cacheFirst(request, cacheName, entryLimit) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  // Opaque/error responses are not worth persisting, and caching a 404 would
  // make a transient deploy race permanent.
  if (response.ok && response.type === "basic") {
    await cache.put(request, response.clone());
    if (entryLimit) void trim(cache, entryLimit);
  }
  return response;
}

/** Keep a cache bounded. Approximate LRU: Cache Storage preserves insertion order. */
async function trim(cache, limit) {
  const keys = await cache.keys();
  const excess = keys.length - limit;
  if (excess <= 0) return;
  await Promise.all(keys.slice(0, excess).map((key) => cache.delete(key)));
}
