/**
 * Caching strategy.
 *
 * The build fingerprints its assets (index-<hash>.js), and each deploy replaces
 * the whole site, so the previous build's files stop existing. That makes the
 * HTML and the assets fundamentally different kinds of resource:
 *
 * - The HTML is a *pointer* to a specific build. Serving a stale copy is not
 *   "one version behind" — it names files the server has deleted, so the page
 *   fails to load at all. It must come from the network whenever we are online.
 * - The hashed assets are immutable. A given URL's content never changes, so
 *   they can be cached indefinitely and served cache-first.
 *
 * This file used to serve everything cache-first, which produced exactly that
 * failure after a deploy: 404s for the previous build's JS and CSS.
 */

// Bumping this purges caches written by the old strategy.
const CACHE_NAME = 'growday-v2';

// Get base path from service worker location
// For GitHub Pages: if sw.js is at /GrowDay/sw.js, basePath is '/GrowDay/'
const getBasePath = () => {
  // Get path from service worker script location
  const swPath = self.location.pathname;
  // Remove '/sw.js' from the end to get base path
  const basePath = swPath.replace(/\/sw\.js$/, '');
  // Ensure it ends with '/'
  return basePath.endsWith('/') ? basePath : basePath + '/';
};

const BASE_PATH = getBasePath();
const OFFLINE_FALLBACK = BASE_PATH + 'index.html';

// Only the shell is precached; assets arrive as they are used.
const STATIC_ASSETS = [BASE_PATH, OFFLINE_FALLBACK, BASE_PATH + 'manifest.json'];

// Install event - cache the shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  // Activate immediately
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      )
    )
  );
  // Take control of all pages immediately
  self.clients.claim();
});

/** Immutable build output: the hash in the filename is the cache key. */
const isHashedAsset = (url) => url.pathname.startsWith(BASE_PATH + 'assets/');

/** Navigations ask for a document; anything else is a subresource. */
const isNavigation = (request) =>
  request.mode === 'navigate' ||
  (request.headers.get('accept') || '').includes('text/html');

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Skip non-GET requests
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Skip WebSocket upgrade requests (Vite HMR)
  if (url.protocol === 'ws:' || url.protocol === 'wss:') return;

  // Skip Vite HMR endpoints
  if (url.pathname.includes('/?token=') || url.searchParams.has('token')) return;

  // Skip cross-origin requests (CDN resources, Firebase, fonts)
  if (url.origin !== self.location.origin) return;

  // HTML: network first, so a deploy is picked up on the next load and the page
  // can never name a build that no longer exists. The cached copy is kept
  // purely as an offline fallback.
  if (isNavigation(request)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            event.waitUntil(
              caches.open(CACHE_NAME).then((cache) => cache.put(OFFLINE_FALLBACK, copy))
            );
          }
          return response;
        })
        .catch(() =>
          caches
            .match(request)
            .then((cached) => cached || caches.match(OFFLINE_FALLBACK))
            .then((cached) => cached || new Response('Offline', { status: 503 }))
        )
    );
    return;
  }

  // Fingerprinted assets never change under the same URL: cache first, with
  // nothing to revalidate.
  if (isHashedAsset(url)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              event.waitUntil(
                caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
              );
            }
            return response;
          })
      )
    );
    return;
  }

  // Everything else (icons, manifest, images): serve from cache if present and
  // refresh it in the background.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) {
        event.waitUntil(
          fetch(request)
            .then((response) => {
              if (response.ok) {
                return caches
                  .open(CACHE_NAME)
                  .then((cache) => cache.put(request, response));
              }
            })
            .catch(() => {
              /* Ignore fetch errors */
            })
        );
        return cached;
      }

      return fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            event.waitUntil(
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
            );
          }
          return response;
        })
        .catch(() => new Response('Offline', { status: 503 }));
    })
  );
});

// Handle messages from the app
self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') {
    self.skipWaiting();
  }
});
