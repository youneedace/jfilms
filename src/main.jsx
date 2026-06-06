import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import disableDevtool from 'disable-devtool'

// Safe DevTools and Inspect Protection for Desktop
(function() {
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  const isSafari = /Safari/i.test(navigator.userAgent) && !/Chrome/i.test(navigator.userAgent) && !/CriOS/i.test(navigator.userAgent) && !/EdgiOS/i.test(navigator.userAgent);
  
  if (!isMobile && !isSafari) {
    // Disable right click
    document.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });

    // Admin bypass controls
    if (window.location.search.includes('debug=off')) {
      localStorage.removeItem('jflix_debug_allowed');
    }
    const debugAllowed = window.location.search.includes('debug=pass') || localStorage.getItem('jflix_debug_allowed') === 'true';
    if (debugAllowed) {
      if (window.location.search.includes('debug=pass')) {
        localStorage.setItem('jflix_debug_allowed', 'true');
      }
      console.log('[JFilms Admin] DevTools protection bypassed successfully.');
    } else {
      const lockOverlayId = 'jflix-devtools-lock';
      let lockActive = false;
      let freezeInterval = null;

      const showLock = () => {
        if (lockActive) return;
        lockActive = true;

        // Overwrite document.body to completely destroy React app, video player, and all network streams
        document.body.innerHTML = `
          <div id="${lockOverlayId}" style="
            position: fixed;
            top: 0;
            left: 0;
            width: 100vw;
            height: 100vh;
            background: radial-gradient(circle at center, rgba(20, 20, 25, 0.98) 0%, rgba(9, 9, 11, 0.99) 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 99999999;
            user-select: none;
            font-family: 'Inter', system-ui, -apple-system, sans-serif;
          ">
            <div style="
              position: relative;
              max-width: 440px;
              width: 90%;
              padding: 40px 30px;
              background: rgba(18, 18, 22, 0.75);
              backdrop-filter: blur(20px);
              -webkit-backdrop-filter: blur(20px);
              border: 1px solid rgba(239, 68, 68, 0.2);
              border-radius: 24px;
              box-shadow: 0 30px 60px rgba(0, 0, 0, 0.8), 0 0 50px rgba(239, 68, 68, 0.05);
              text-align: center;
              overflow: hidden;
            ">
              <!-- Glowing background accents inside card -->
              <div style="
                position: absolute;
                top: -100px;
                left: -100px;
                width: 200px;
                height: 200px;
                background: radial-gradient(circle, rgba(239, 68, 68, 0.15) 0%, rgba(239, 68, 68, 0) 70%);
                filter: blur(30px);
                pointer-events: none;
              "></div>
              
              <!-- Shield / Warning Icon with gradient background -->
              <div style="
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 80px;
                height: 80px;
                border-radius: 50%;
                background: linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(249, 115, 22, 0.1) 100%);
                border: 1px solid rgba(239, 68, 68, 0.3);
                box-shadow: 0 8px 32px rgba(239, 68, 68, 0.15);
                margin-bottom: 24px;
              ">
                <svg style="width: 38px; height: 38px; color: #ef4444;" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m0-10.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.75c0 5.592 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.57-.598-3.75h-.152c-3.196 0-6.1-1.249-8.25-3.286zm0 13.036h.008v.008H12v-.008z"></path>
                </svg>
              </div>

              <!-- Title -->
              <h2 style="
                font-size: 26px;
                font-weight: 800;
                background: linear-gradient(135deg, #ffffff 0%, #a1a1aa 100%);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
                margin: 0 0 12px 0;
                letter-spacing: -0.5px;
                text-transform: uppercase;
              ">DevTools Restrained</h2>
              
              <!-- Divider -->
              <div style="
                height: 1px;
                width: 60px;
                background: linear-gradient(90deg, transparent, rgba(239, 68, 68, 0.5), transparent);
                margin: 16px auto;
              "></div>

              <!-- Description -->
              <p style="
                color: #a1a1aa;
                font-size: 15px;
                line-height: 1.6;
                margin: 0 0 24px 0;
                font-weight: 400;
              ">
                Developer tools are restricted on JFilms. Please close the panel to resume video playback.
              </p>

              <!-- Subtext -->
              <div style="
                font-size: 12px;
                color: rgba(239, 68, 68, 0.6);
                text-transform: uppercase;
                letter-spacing: 1.5px;
                font-weight: 600;
              ">
                Security Policy Active
              </div>
            </div>
          </div>
        `;
      };

      const startFreezeLoop = () => {
        if (freezeInterval) return;
        
        // Aggressive debugger loop using dynamic function construction
        // This generates a brand new VM context for every debugger call,
        // making it impossible to use "Never pause here" in Chrome/Safari.
        freezeInterval = setInterval(() => {
          try {
            Function("debugger")();
          } catch (e) {}
        }, 20);
      };

      const stopFreezeLoop = () => {
        if (freezeInterval) {
          clearInterval(freezeInterval);
          freezeInterval = null;
        }
      };

      // Initialize the industry-standard disable-devtool library
      disableDevtool({
        disableMenu: true,
        disableSelect: false,
        disableCopy: false,
        clearLog: true,
        interval: 200,
        ondevtoolopen(type) {
          showLock();
          startFreezeLoop();
        },
        ondevtoolclose() {
          stopFreezeLoop();
          window.location.reload();
        }
      });
    }
  }
})();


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

