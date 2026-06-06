// Self-unregistering Service Worker to clean up old caches and registration
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(keys.map((key) => caches.delete(key)));
    }).then(() => {
      return self.registration.unregister();
    }).then(() => {
      return self.clients.matchAll();
    }).then((clients) => {
      clients.forEach((client) => {
        if (client.navigate && client.url) {
          client.navigate(client.url).catch(() => {});
        }
      });
    })
  );
});

// Pass-through fetch listener while service worker is active/terminating
self.addEventListener('fetch', (event) => {
  // Let the browser handle the request directly from the network
});
