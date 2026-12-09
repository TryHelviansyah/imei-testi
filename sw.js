const CACHE_NAME = "koneksivibe-static-v1";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./testi.html",
  "./style.css",
  "./styles/landing.css",
  "./manifest.webmanifest",
  "./img/logo.png",
  "./js/config/appConfig.js",
  "./js/data/landingContent.js",
  "./js/pages/landingApp.js",
  "./js/pages/testimonialsApp.js",
  "./js/pwa/registerSw.js",
  "./js/services/aiChatService.js",
  "./js/services/supabaseClient.js",
  "./js/services/testimonialService.js",
  "./js/utils/formatters.js",
  "./js/utils/imeiValidator.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Never cache dynamic Supabase API or external CDN calls aggressively
  if (url.origin !== self.location.origin) return;

  // Network-first for HTML navigation
  if (request.mode === "navigate" || url.pathname.endsWith(".html")) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Stale-while-revalidate for local static JS/CSS/Image assets
  event.respondWith(
    caches.match(request).then((cached) => {
      const fetchPromise = fetch(request).then((networkResponse) => {
        if (networkResponse && networkResponse.ok) {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return networkResponse;
      });
      return cached || fetchPromise;
    })
  );
});
