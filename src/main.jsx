import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'


createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
)

// Register service worker with force-update on new versions
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js')
      .then((reg) => {
        console.log('[JFilms SW] Registered:', reg.scope);
        
        // Check for updates immediately and every 60s
        reg.update();
        setInterval(() => reg.update(), 60000);
        
        // When a new SW is found, force it to activate immediately
        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'activated') {
                // New SW activated — clear all old caches and reload
                caches.keys().then(keys => {
                  Promise.all(keys.map(key => caches.delete(key))).then(() => {
                    console.log('[JFilms SW] Caches cleared, reloading...');
                    window.location.reload();
                  });
                });
              }
            });
          }
        });
      })
      .catch((err) => {
        console.error('[JFilms SW] Registration failed:', err);
      });
  });
  
  // Listen for the new SW taking control
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    console.log('[JFilms SW] New controller active');
  });
}

