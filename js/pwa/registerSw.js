/**
 * Registers the PWA Service Worker safely when served over HTTP(S) or localhost.
 */
export function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  const isSecureContext =
    window.location.protocol === "https:" ||
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

  if (!isSecureContext) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.warn("Service Worker registration skipped:", err?.message || err);
    });
  });
}
