/* Tò He Studio — Lightweight Offline Service Worker (ULIS Innovation 2026 Finals) */
const CACHE_NAME = 'tohe-studio-v16';
// The export step fills this list with this build's hashed assets.
const BUILD_ASSETS = [];
const STATIC_SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg', '/favicon.ico', ...BUILD_ASSETS];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_SHELL)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key.startsWith('tohe-studio-') && key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

function isCacheFirstAsset(pathname) {
  return (
    pathname.startsWith('/_next/static/') ||
    pathname.startsWith('/game-art/') ||
    pathname.startsWith('/audio/')
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;

  // Network-First for HTML / navigation requests so updates deploy cleanly.
  if (request.mode === 'navigate' || request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then(
            (cached) => cached || caches.match('/') || caches.match('/index.html'),
          ),
        ),
    );
    return;
  }

  // Next adds a revision query to icon URLs.
  if (['/icon.svg', '/favicon.ico', '/manifest.webmanifest'].includes(url.pathname)) {
    event.respondWith(caches.match(url.pathname).then((cached) => cached ?? fetch(request)));
    return;
  }

  // Cache-First for immutable chunks, 3D thumbnails, and audio packs.
  if (isCacheFirstAsset(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      }),
    );
  }
});
