const CACHE_NAME = 'jfilms-v17';
const ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/logo.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // 1. Skip non-GET requests and external domains
  if (request.method !== 'GET' || !request.url.startsWith(self.location.origin)) {
    return;
  }

  // 2. Navigation requests: Serve index.html for SPA routing (Cache First with Stale-While-Revalidate)
  if (request.mode === 'navigate') {
    event.respondWith(
      caches.match('/index.html').then((cachedResponse) => {
        const networkFetch = fetch(request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then(cache => cache.put('/index.html', responseToCache));
          }
          return networkResponse;
        }).catch(() => {
          // Silent catch to handle network failure in background
        });

        if (cachedResponse) {
          return cachedResponse;
        }

        return networkFetch.then((netResp) => {
          if (netResp) return netResp;

          // Fallback offline landing page if static cache is not populated yet
          return caches.match('/').then((rootResponse) => {
            if (rootResponse) return rootResponse;

            return new Response(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Offline Cinema - JFilms</title>
  <style>
    body {
      background-color: #0a0a0a;
      color: #ffffff;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      margin: 0;
      padding: 24px;
      box-sizing: border-box;
      text-align: center;
    }
    .container {
      max-width: 450px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 24px;
      padding: 40px 24px;
      box-shadow: 0 12px 40px rgba(0,0,0,0.5);
    }
    .icon {
      font-size: 48px;
      margin-bottom: 16px;
    }
    h1 {
      font-size: 24px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: -0.025em;
      margin: 0 0 12px 0;
    }
    p {
      color: #a3a3a3;
      font-size: 14px;
      font-weight: 500;
      line-height: 1.6;
      margin: 0 0 28px 0;
    }
    .btn {
      display: inline-block;
      background: #ffffff;
      color: #000000;
      text-decoration: none;
      font-size: 13px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 14px 28px;
      border-radius: 9999px;
      box-shadow: 0 4px 15px rgba(255,255,255,0.1);
      transition: transform 0.2s;
    }
    .btn:active {
      transform: scale(0.95);
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">📡</div>
    <h1>You're Offline</h1>
    <p>It looks like you don't have an internet connection. But you can still watch your downloaded movies & TV shows offline!</p>
    <a href="/offline" class="btn">Open Offline Cinema</a>
  </div>
</body>
</html>`, {
              headers: { 'Content-Type': 'text/html; charset=utf-8' }
            });
          });
        });
      })
    );
    return;
  }

  // 3. Skip video files, API calls, and stream proxy to prevent playback issues
  if (url.pathname.includes('/api/') || 
      url.pathname.includes('/proxy-stream') || 
      url.pathname.endsWith('.m3u8') || 
      url.pathname.endsWith('.ts')) {
    return;
  }

  // 4. Cache First for static assets (JS, CSS, images) for faster loading
  if (url.pathname.includes('.js') || url.pathname.includes('.css') || url.pathname.includes('.png') || url.pathname.includes('.jpg') || url.pathname.includes('.jpeg') || url.pathname.includes('.webp')) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) {
          // Update cache in background
          fetch(request).then(response => {
            if (response && response.status === 200) {
              caches.open(CACHE_NAME).then(cache => cache.put(request, response));
            }
          });
          return cachedResponse;
        }
        
        return fetch(request).then(response => {
          if (response && response.status === 200) {
            const responseToCache = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, responseToCache));
          }
          return response;
        });
      })
    );
  } else {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) return cachedResponse;
        
        return fetch(request).then(response => {
          if (response && response.status === 200 && response.type === 'basic') {
            const responseToCache = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, responseToCache));
          }
          return response;
        }).catch(() => {
          return new Response('Network error', { status: 408 });
        });
      })
    );
  }
});
