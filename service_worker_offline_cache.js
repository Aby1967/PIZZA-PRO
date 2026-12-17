// Service Worker per Calcolatore Universale Pizza Pro v43_4
// Salva in cache l'app e le risorse esterne (Tailwind / Google Fonts) per l'uso 100% offline.

const CACHE_NAME = 'pizza-pro-v43-4-offline-v1';
const CORE_ASSETS = [
  './',
  './index.html'
];

// Installazione: salva subito i file principali in cache
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(CORE_ASSETS).catch(() => {
        // Non blocca l'installazione se qualche risorsa non è immediatamente raggiungibile
      });
    })
  );
  self.skipWaiting();
});

// Attivazione: ripulisce eventuali vecchie cache obsolete
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Intercetta le richieste: prima rete (con aggiornamento cache), fallback offline su cache
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = event.request.url;
  const isHttp = url.startsWith('http://') || url.startsWith('https://');
  if (!isHttp) return;

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        // Salva in cache risposte valide (inclusi font e script CDN opachi/CORS)
        if (networkResponse && (networkResponse.status === 200 || networkResponse.type === 'opaque')) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone).catch(() => {});
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // Nessuna connessione: risponde dalla cache locale
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('', { status: 503, statusText: 'Offline' });
        });
      })
  );
});