/**
 * Service worker registration.
 *
 * Deliberately production-only: in dev the Vite server hands out unhashed
 * module URLs and relies on HMR, and a worker sitting in front of that turns
 * every edit into a cache-invalidation puzzle.
 */

const SW_URL = "/sw.js";

/**
 * Register the offline worker. Fire-and-forget — a failure here must never
 * affect the app, offline support is an enhancement.
 */
export function registerServiceWorker(): void {
  if (typeof navigator === "undefined") return;
  if (!("serviceWorker" in navigator)) return;

  // Registering during load contends with the app's own boot requests, which
  // is exactly the wrong trade on a slow mobile connection.
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register(SW_URL).catch(() => {
      // Blocked by policy, served over http://, or the file 404'd. Nothing the
      // user can act on, so stay quiet.
    });
  });
}

/**
 * Tear down every worker and cache this origin owns.
 *
 * The escape hatch for a bad deploy: a service worker that serves a broken
 * shell can otherwise survive reloads indefinitely. Exposed so it can be
 * called from the console or wired to a support action.
 */
export async function unregisterServiceWorker(): Promise<void> {
  if (typeof navigator === "undefined") return;
  if (!("serviceWorker" in navigator)) return;

  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.all(registrations.map((r) => r.unregister()));

  if (typeof caches !== "undefined") {
    const names = await caches.keys();
    await Promise.all(
      names
        .filter((name) => name.startsWith("ggartifact-"))
        .map((name) => caches.delete(name))
    );
  }
}
