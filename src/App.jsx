import { useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Link } from 'react-router-dom';
import { Share2, Copy, Check, X, Sparkles, WifiOff } from 'lucide-react';
import Navbar from './components/Navbar';
import TopBar from './components/TopBar';
import LandingPage from './pages/LandingPage';
import ServerFullModal from './components/ServerFullModal';
import SearchOverlay from './components/SearchOverlay';
import TimelineOverlay from './pages/TimelineOverlay';
import Footer from './components/Footer';
import { useAuth } from './context/AuthContext';
import AnimatedBackground from './components/AnimatedBackground';

// Lazy loaded page components
const Home = lazy(() => import('./pages/Home'));
const Search = lazy(() => import('./pages/Search'));
const Watch = lazy(() => import('./pages/Watch'));
const Movies = lazy(() => import('./pages/Movies'));
const TVShows = lazy(() => import('./pages/TVShows'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const VIPPage = lazy(() => import('./pages/VIPPage'));
const AccountPage = lazy(() => import('./pages/AccountPage'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));
const ComingSoon = lazy(() => import('./pages/ComingSoon'));
const SupportPage = lazy(() => import('./pages/SupportPage'));
const AnimeContent = lazy(() => import('./pages/AnimeContent'));
const KDramaContent = lazy(() => import('./pages/KDramaContent'));
const ComicsContent = lazy(() => import('./pages/ComicsContent'));
const ComicsReader = lazy(() => import('./pages/ComicsReader'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const DMCAPage = lazy(() => import('./pages/DMCAPage'));
const OfflineWatch = lazy(() => import('./pages/OfflineWatch'));
const _d = s => s.replace(/./g, (c, i) => String.fromCharCode(c.charCodeAt(0) - (i % 3 ? (i % 3 === 1 ? 1 : 4) : 3)));


function AppContent({ serverFull, slotInfo, checkStatus, announcement }) {
  const { user, isVip, showDeletedPrompt, setShowDeletedPrompt } = useAuth();
  const bypassServerFull = isVip && isVip();
  const location = useLocation();
  const isLanding = location.pathname === '/';
  const isBypassRoute = ['/', '/login', '/vip', '/resetpassword', '/support', '/admin', '/dmca', '/offline'].includes(location.pathname);
  const [showSearch, setShowSearch] = useState(false);
  const [isOffline, setIsOffline] = useState(!window.navigator.onLine);

  // Global System Updates & Changelog popup state
  const [showChangelog, setShowChangelog] = useState(false);
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' ? window.innerWidth < 768 : false);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Listen for global openChangelog event dispatched from Home page button
  useEffect(() => {
    const openChangelogHandler = () => setShowChangelog(true);
    window.addEventListener('openChangelog', openChangelogHandler);
    return () => window.removeEventListener('openChangelog', openChangelogHandler);
  }, []);

  // Mobile detection for changelog layout
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Temporary test trigger for account deletion notice
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('test_deleted') === 'true' || location.pathname === '/test-deleted') {
      setShowDeletedPrompt(true);
    }
  }, [location.pathname, location.search, setShowDeletedPrompt]);

  // Scroll to top instantly on page route or tab (search) changes
  useEffect(() => {
    try {
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch (e) {
      window.scrollTo(0, 0);
    }
  }, [location.pathname, location.search]);

  // Track the originating catalog page for watch page back navigation
  useEffect(() => {
    const path = location.pathname;
    const isCatalog = ['/home', '/movies', '/tvshows', '/coming-soon', '/anime', '/kdrama', '/comics', '/live', '/search'].includes(path);
    if (isCatalog) {
      sessionStorage.setItem('lastCatalogPage', path);
    }
  }, [location.pathname]);

  // Global Share Modal popup state
  const [showShareModal, setShowShareModal] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [hasShownSharePopup, setHasShownSharePopup] = useState(false);

  // Synchronous TV device detection helper
  const checkIsTVDevice = () => {
    // Allow forcing TV mode via query param ?device=tv or ?tv=true
    const params = new URLSearchParams(window.location.search);
    if (params.get('device') === 'tv' || params.get('tv') === 'true') {
      localStorage.setItem('jflix_device', 'tv');
      return true;
    }
    if (localStorage.getItem('jflix_device') === 'tv') {
      return true;
    }

    const ua = window.navigator.userAgent.toLowerCase();
    const tvKeywords = [
      'smarttv', 'smart-tv', 'tizen', 'webos', 'appletv', 'apple-tv', 'hbbtv',
      'netcast', 'viera', 'nettv', 'rokutv', 'roku', 'firetv', 'fire-tv', 'playstation',
      'xbox', 'nintendo', 'ouya', 'googletv', 'google-tv', 'androidtv', 'android-tv',
      'chromecast', 'crkey', 'philipstv', 'panasonictv', 'sonytv', 'lgtv', 'samsungtv',
      'silk/', 'amazon', 'aft', 'bravia', 'mitv', 'hisense', 'toshiba', 'sharp', 'aquos',
      'shield', 'kodi', 'opera tv', 'operatv', 'megacast', 'vizio', 'skyworth', 'loewe',
      'tcl', 'lg-tv', 'lg tv', 'samsung-tv', 'samsung tv', 'element-tv', 'element tv',
      'netrange'
    ];
    if (tvKeywords.some(keyword => ua.includes(keyword))) {
      return true;
    }
    // Check for standalone "tv" or "television" word
    if (/\b(tv|television|smart)\b/i.test(ua)) {
      return true;
    }
    return false;
  };

  const [isTV, setIsTV] = useState(() => {
    const detected = checkIsTVDevice();
    if (document.body) {
      if (detected) {
        document.body.classList.add('tv-device');
      } else {
        document.body.classList.remove('tv-device');
      }
    }
    return detected;
  });

  useEffect(() => {
    const detected = checkIsTVDevice();
    setIsTV(detected);
    if (document.body) {
      if (detected) {
        document.body.classList.add('tv-device');
      } else {
        document.body.classList.remove('tv-device');
      }
    }
  }, [location.search]);

  // Trigger popup or changelog only on "/home"
  useEffect(() => {
    if (isTV) {
      setShowShareModal(false);
      setShowChangelog(false);
      return;
    }
    if (location.pathname === '/home') {
      const changelogSeen = localStorage.getItem('jfilms_changelog_v1');
      if (!changelogSeen) {
        const timer = setTimeout(() => {
          setShowChangelog(true);
          setHasShownSharePopup(true); // suppress share popup when changelog shows
        }, 1500);
        return () => clearTimeout(timer);
      } else if (!hasShownSharePopup) {
        const timer = setTimeout(() => {
          setShowShareModal(true);
          setHasShownSharePopup(true);
        }, 1500);
        return () => clearTimeout(timer);
      }
    } else {
      setShowShareModal(false);
      setShowChangelog(false);
    }
  }, [location.pathname, hasShownSharePopup, isTV]);

  // Passive Session Recording loop - completely disabled on TVs, mobile devices, and tablets to maximize performance and prevent WebKit rendering freezes
  useEffect(() => {
    if (isTV) return;

    // Disable recording on mobile and tablet devices (especially iOS Safari to avoid critical WebKit rendering/event thread lockups)
    const ua = window.navigator.userAgent.toLowerCase();
    const isMobileOrTablet = /mobi|android|iphone|ipad|ipod|windows phone/i.test(ua) || 
                             (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isMobileOrTablet) return;

    const path = location.pathname;
    // Don't record the admin panel itself to save resources and protect privacy
    if (path === '/admin') return;

    let sessionId = sessionStorage.getItem('jfilms_session_id');
    if (!sessionId) {
      sessionId = 'sess_' + Math.random().toString(36).substring(2) + Date.now().toString(36);
      sessionStorage.setItem('jfilms_session_id', sessionId);
    }

    let eventsBuffer = [];
    let stopFn = null;

    const flushEvents = () => {
      if (eventsBuffer.length === 0) return;
      const eventsToSend = [...eventsBuffer];
      eventsBuffer = [];

      const visitorId = localStorage.getItem('jfilms_visitor_uuid') || 'unknown';

      fetch('/api/session-replay/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          visitorId,
          currentPath: path,
          events: eventsToSend
        })
      }).catch(() => {
        // Restore events to buffer on network failure
        eventsBuffer.unshift(...eventsToSend);
      });
    };

    // Load rrweb dynamically only when needed (saves performance for all devices on initial paint)
    const startRecording = async () => {
      try {
        if (!window.rrwebRecord && !window.rrweb?.record) {
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/rrweb@2.0.0-alpha.11/dist/record/rrweb-record.min.js';
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
          });
        }
        const recordFn = window.rrwebRecord || window.rrweb?.record;
        if (recordFn) {
          stopFn = recordFn({
            emit(event) {
              eventsBuffer.push(event);
            },
          });
        }
      } catch (err) {
        console.error('rrweb dynamic load / initialization error:', err);
      }
    };

    // Delay initialization slightly to ensure initial DOM content is loaded
    const initTimer = setTimeout(startRecording, 1200);

    const flushInterval = setInterval(flushEvents, 10000);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushEvents();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearTimeout(initTimer);
      clearInterval(flushInterval);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (stopFn) stopFn();
      flushEvents();
    };
  }, [location.pathname, isTV]);

  // Heartbeat — tells the server this visitor is still on the site
  useEffect(() => {
    let visitorId = localStorage.getItem('jfilms_visitor_uuid');
    if (!visitorId) {
      visitorId = window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : Math.random().toString(36).substring(2) + Date.now().toString(36);
      localStorage.setItem('jfilms_visitor_uuid', visitorId);
    }

    let sessionStart = sessionStorage.getItem('jfilms_session_start');
    if (!sessionStart) {
      sessionStart = Date.now().toString();
      sessionStorage.setItem('jfilms_session_start', sessionStart);
    }

    const sendHeartbeat = () => {
      const path = window.location.pathname;
      const resolution = `${window.innerWidth}x${window.innerHeight}`;
      const connectionType = navigator.connection?.effectiveType || 'unknown';
      const email = user?.email || 'Guest';
      const watchTitle = document.title || '';

      fetch(_d("2btl0lhbvwcidu"), { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          path, 
          visitorId,
          email,
          resolution,
          connectionType,
          sessionStart: parseInt(sessionStart),
          watchTitle
        })
      }).catch(() => {});
    };
    sendHeartbeat();
    const hb = setInterval(sendHeartbeat, 15000);
    const onVisibility = () => { if (document.visibilityState === 'visible') sendHeartbeat(); };
    document.addEventListener('visibilitychange', onVisibility);

    // Watch for title tag mutations to immediately report title changes (e.g. async video titles loading)
    let titleObserver = null;
    const titleEl = document.querySelector('title');
    if (titleEl) {
      titleObserver = new MutationObserver(() => {
        sendHeartbeat();
      });
      titleObserver.observe(titleEl, { subtree: true, characterData: true, childList: true });
    }

    return () => {
      clearInterval(hb);
      document.removeEventListener('visibilitychange', onVisibility);
      if (titleObserver) {
        titleObserver.disconnect();
      }
    };
  }, [user, location.pathname]);

  const handleCopyLink = () => {
    const shareUrl = window.location.origin;
    navigator.clipboard.writeText(shareUrl)
      .then(() => {
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
      })
      .catch(err => console.error('Failed to copy link:', err));
  };

  const handleCloseShare = () => {
    setShowShareModal(false);
  };

  const handleCloseChangelog = () => {
    setShowChangelog(false);
    localStorage.setItem('jfilms_changelog_v1', 'true');
  };

  const showAnn = announcement?.active && announcement?.text;

  return (
    <div className="min-h-screen bg-transparent text-white selection:bg-white/10 flex flex-col">
      {/* Frosted Glass Background Layers */}
      <div className="glass-grain" />
      <AnimatedBackground isTV={isTV} />
      <div className="mirror-highlight" />
      <div className={`flex-grow ${!isLanding ? (showAnn || isOffline ? "pt-24" : "pt-16") : ""}`}>
        {isOffline && (
          <div className="bg-gradient-to-r from-orange-600 to-amber-500 text-white text-[10px] font-black text-center py-2.5 px-4 relative z-30 animate-in slide-in-from-top duration-300 uppercase tracking-widest flex items-center justify-center gap-1.5 shadow-lg border-b border-orange-500/10">
            <WifiOff size={12} className="animate-pulse" />
            <span>You are currently offline. Watch downloads in</span>
            <Link to="/offline" className="underline font-black text-white hover:text-white/80 transition-colors">Offline Cinema</Link>
          </div>
        )}
        {showAnn && (
          <div className="announcement-banner text-white text-[10px] font-black py-2.5 relative z-30 animate-in slide-in-from-top duration-300 uppercase tracking-widest overflow-hidden shadow-lg flex">
            <div className="flex whitespace-nowrap min-w-full">
              <div className="animate-marquee flex items-center justify-around min-w-full gap-4 shrink-0">
                <span className="flex items-center gap-1.5">
                  <Sparkles size={12} className="accent-text animate-pulse" />
                  {announcement.text}
                  <Sparkles size={12} className="accent-text animate-pulse" />
                </span>
              </div>
              <div className="animate-marquee flex items-center justify-around min-w-full gap-4 shrink-0" aria-hidden="true">
                <span className="flex items-center gap-1.5">
                  <Sparkles size={12} className="accent-text animate-pulse" />
                  {announcement.text}
                  <Sparkles size={12} className="accent-text animate-pulse" />
                </span>
              </div>
            </div>
          </div>
        )}
        {!isLanding && (
          <>
            <Navbar onSearchClick={() => setShowSearch(true)} />
            <TopBar />
          </>
        )}
        <div>
          {serverFull && !bypassServerFull && !isBypassRoute && <ServerFullModal freeSlots={slotInfo.free} totalSlots={slotInfo.total} onRetry={checkStatus} />}
          <SearchOverlay isOpen={showSearch} onClose={() => setShowSearch(false)} />

          <div key={location.pathname} className="page-transition">
            <Suspense fallback={<div className="min-h-screen bg-[#0a0a0a]" />}>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/home" element={<Home />} />
                <Route path="/search" element={<Search />} />
                <Route path="/movies" element={<Movies />} />
                <Route path="/tvshows" element={<TVShows />} />
                <Route path="/coming-soon" element={<ComingSoon />} />
                <Route path="/watch/movie/:id" element={<Watch type="movie" />} />
                <Route path="/watch/tv/:id" element={<Watch type="tv" />} />
                <Route path="/watch/tv/:id/:season/:episode" element={<Watch type="tv" />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/resetpassword" element={<ResetPassword />} />
                <Route path="/vip" element={<VIPPage />} />
                <Route path="/account" element={<AccountPage />} />
                <Route path="/admin" element={<AdminPanel />} />
                <Route path="/support" element={<SupportPage />} />
                <Route path="/dmca" element={<DMCAPage />} />
                <Route path="/timeline" element={<TimelineOverlay />} />
                <Route path="/anime" element={<AnimeContent />} />
                <Route path="/kdrama" element={<KDramaContent />} />
                <Route path="/comics" element={<ComicsContent />} />
                <Route path="/comics/read/:mangaId/:chapterId" element={<ComicsReader />} />
                <Route path="/offline" element={<OfflineWatch />} />
                <Route path="/test-deleted" element={<div className="min-h-screen bg-[#0a0a0a]" />} />
              </Routes>
            </Suspense>
          </div>
        </div>
      </div>

      {!isLanding && !location.pathname.startsWith('/comics/read') && <Footer />}

      {showShareModal && (
        <div className="fixed inset-x-4 top-[35%] mx-auto md:inset-auto md:bottom-6 md:right-6 md:top-auto md:left-auto md:mx-0 w-[320px] z-[9999] bg-[#121212]/95 border border-white/10 p-5 rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.6)] backdrop-blur-md animate-in slide-in-from-bottom-5 duration-500 text-left">
          {/* Close Button */}
          <button
            onClick={handleCloseShare}
            className="absolute top-3 right-3 text-gray-500 hover:text-white bg-white/5 hover:bg-white/10 p-1.5 rounded-full transition-all active:scale-95"
          >
            <X size={14} />
          </button>

          {/* Header */}
          <div className="flex items-center gap-2.5 mb-3">
            <div className="p-2 rounded-xl bg-white/5 border border-white/10 text-white shadow-md">
              <Share2 size={16} />
            </div>
            <div>
              <h4 className="text-sm font-black text-white tracking-tight uppercase">Share JFilms</h4>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Enjoying the site?</p>
            </div>
          </div>

          {/* Description */}
          <p className="text-gray-400 text-xs font-medium leading-relaxed mb-4">
            Help us grow by sharing the link with your friends!
          </p>

          {/* Copy Link Section */}
          <div className="flex items-center gap-2 p-1 bg-black/40 border border-white/5 rounded-xl pl-3 pr-1">
            <span className="text-gray-400 font-mono text-[11px] truncate flex-1 select-all">
              {window.location.origin}
            </span>
            <button
              onClick={handleCopyLink}
              className={`flex items-center gap-1 px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all duration-300 active:scale-95 ${
                isCopied
                  ? 'bg-green-500 text-white shadow-md shadow-green-500/20'
                  : 'bg-white text-black hover:bg-white/90 shadow-md'
              }`}
            >
              {isCopied ? (
                <>
                  <Check size={10} />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy size={10} />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
      {showChangelog && (
        <>
          {/* Backdrop Blur Overlay for mobile only to keep it clean */}
          <div 
            className="fixed inset-0 z-[9998] bg-black/60 backdrop-blur-sm transition-opacity duration-300 animate-in fade-in md:hidden"
            onClick={handleCloseChangelog}
          />
          
          {/* Wrapper to center on mobile and bottom-left on desktop */}
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 pointer-events-none md:justify-start md:items-end md:p-6">
            <div className="pointer-events-auto w-[90%] max-w-[420px] md:w-[380px] glass-panel p-6 rounded-[2rem] text-left border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.85)] animate-in zoom-in-95 duration-300 relative max-h-[85vh] flex flex-col">
              {/* Close Button */}
              <button
                onClick={handleCloseChangelog}
                className="absolute top-4 right-4 text-gray-500 hover:text-white glass-button p-1.5 rounded-full transition-all active:scale-95 z-30"
              >
                <X size={14} />
              </button>

              {/* Header */}
              <div className="flex items-center gap-3 mb-4 shrink-0">
                <div className="p-2.5 rounded-xl glass-button text-[#f5c518] shadow-md">
                  <Sparkles size={16} className="animate-pulse" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-white tracking-tight uppercase border-l-2 border-[#f5c518] pl-2 select-none">System Updates</h4>
                  <p className="text-[9px] text-[#f5c518] font-bold uppercase tracking-wider">Changelog v2.0</p>
                </div>
              </div>

              {/* Scrollable Content */}
              <div className="overflow-y-auto pr-1 scrollbar-hide flex-1 min-h-0">
                <div className="space-y-3 text-gray-300 text-[11px] leading-relaxed">
                  <div className="flex gap-2">
                    <span className="text-[#f5c518] shrink-0 text-sm">🚀</span>
                    <p>
                      <strong className="text-white font-bold">Triple JFilms VPS Network:</strong> Upgraded core architecture to a 3-server load-balanced VPS network. Database queries, catalog servers, and video nodes now operate on dedicated hardware to guarantee zero buffering and maximum availability.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-[#f5c518] shrink-0 text-sm">✨</span>
                    <p>
                      <strong className="text-white font-bold">Premium UI Visual Revamp:</strong> Redesigned the homepage catalog rows with sleek glass-morphism panels, glowing gold category borders, custom hover buttons, and subtle scroll-reveal fade-in transitions.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-[#f5c518] shrink-0 text-sm">📺</span>
                    <p>
                      <strong className="text-white font-bold">Smart TV Remote Optimization:</strong> Added dedicated remote controller compatibility, gold active focus state rings, and customized high-performance layout modes for Smart TVs.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-[#f5c518] shrink-0 text-sm">⚡</span>
                    <p>
                      <strong className="text-white font-bold">60FPS Scroll & Autoplay:</strong> Synchronized slideshow autoplay intervals and dot loading indicators, optimized touch interactions, and eliminated graphic filters overhead.
                    </p>
                  </div>
                </div>
              </div>

              {/* Share section embedded on mobile */}
              {isMobile && (
                <div className="mt-4 pt-3 border-t border-white/8 shrink-0">
                  <p className="text-gray-400 text-[10px] font-bold uppercase tracking-wider mb-2">Share JFilms</p>
                  <div className="flex items-center gap-2 p-1 bg-black/40 border border-white/5 rounded-xl pl-3 pr-1">
                    <span className="text-gray-400 font-mono text-[10px] truncate flex-1 select-all">
                      {window.location.origin}
                    </span>
                    <button
                      onClick={handleCopyLink}
                      className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all duration-300 active:scale-95 shrink-0 ${
                        isCopied
                          ? 'bg-green-500 text-white shadow-lg'
                          : 'bg-[#f5c518] text-black hover:bg-[#f5c518]/90 hover:shadow-[0_0_12px_rgba(245,197,24,0.4)] shadow-md'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check size={8} />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy size={8} />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Footer action button */}
              <button
                onClick={handleCloseChangelog}
                className="mt-5 w-full py-3 bg-[#f5c518]/10 hover:bg-[#f5c518] text-[#f5c518] hover:text-black border border-[#f5c518]/30 hover:border-[#f5c518] font-black uppercase tracking-wider rounded-xl text-[10px] active:scale-95 transition-all shadow-md shrink-0 text-center"
              >
                Okay, Let's Watch!
              </button>
            </div>
          </div>
        </>
      )}
      {showDeletedPrompt && (
        <div className="fixed inset-0 z-[11000] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="glass-panel p-6 rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.8)] max-w-md w-full relative text-center">
            {/* Header Icon */}
            <div className="w-12 h-12 rounded-full bg-white/5 border border-white/10 text-white flex items-center justify-center mx-auto mb-4">
              <Sparkles size={22} className="text-yellow-400 fill-yellow-400 animate-pulse" />
            </div>

            {/* Title */}
            <h3 className="text-white text-xl font-black uppercase tracking-tight mb-3">Account Deletion Notice</h3>

            {/* Message */}
            <div className="text-gray-400 text-sm leading-relaxed mb-6 space-y-3">
              <p>
                Sorry, we had to delete your account. To maintain a clean and highly optimized database, we are clearing all non-paid accounts.
              </p>
              <p className="font-bold text-white">
                You do NOT need an account to watch free movies & TV shows anymore!
              </p>
              <p>
                Simply browse the catalog and hit play. Accounts are now strictly reserved for VIP users to manage premium configurations and options.
              </p>
            </div>

            {/* Action Button */}
            <button
              onClick={() => {
                setShowDeletedPrompt(false);
                localStorage.setItem('jfilms_deleted_prompt_shown', 'true');
              }}
              className="w-full py-3 bg-white text-black font-black uppercase tracking-wider rounded-xl text-xs hover:bg-white/90 active:scale-95 transition-all shadow-md"
            >
              Okay, I understand
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function App() {
  const [serverFull, setServerFull] = useState(false);
  const [slotInfo, setSlotInfo] = useState({ free: 0, total: 50 });
  const [announcement, setAnnouncement] = useState({ active: false, text: '' });

  const checkStatus = async () => {
    try {
      const res = await fetch(_d("2btl0wwbxxt"));
      const d = await res.json();
      setSlotInfo({ free: d.freeSlots, total: d.totalSlots });
      setServerFull(d.serverFull);
      setAnnouncement({ active: d.announcementActive, text: d.announcementText });
      return d.serverFull;
    } catch { return false; }
  };

  useEffect(() => {
    const savedTheme = localStorage.getItem('jflix_theme') || 'obsidian';
    document.documentElement.className = `theme-${savedTheme}`;
  }, []);

  useEffect(() => {
    checkStatus();
    const interval = setInterval(checkStatus, 30000);
    return () => clearInterval(interval);
  }, []);



  return (
    <Router>
      <AppContent serverFull={serverFull} slotInfo={slotInfo} checkStatus={checkStatus} announcement={announcement} />
    </Router>
  );
}

export default App;
