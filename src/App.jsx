import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import TopBar from './components/TopBar';
import Home from './pages/Home';
import Search from './pages/Search';
import Watch from './pages/Watch';
import Movies from './pages/Movies';
import TVShows from './pages/TVShows';
import LoginPage from './pages/LoginPage';
import VIPPage from './pages/VIPPage';
import AccountPage from './pages/AccountPage';
import ServerFullModal from './components/ServerFullModal';
import AdminPanel from './pages/AdminPanel';
import LandingPage from './pages/LandingPage';
import ComingSoon from './pages/ComingSoon';
import TimelineOverlay from './pages/TimelineOverlay';

function AppContent({ serverFull, slotInfo, checkStatus }) {
  const location = useLocation();
  const isLanding = location.pathname === '/';

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white selection:bg-white/10">
      {!isLanding && (
        <>
          <Navbar />
          <TopBar />
        </>
      )}
      <div className={!isLanding ? "pt-20 pb-24" : ""}>
        {serverFull && <ServerFullModal freeSlots={slotInfo.free} totalSlots={slotInfo.total} onRetry={checkStatus} />}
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
          <Route path="/vip" element={<VIPPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/admin" element={<AdminPanel />} />
          <Route path="/timeline" element={<TimelineOverlay />} />
        </Routes>
      </div>
    </div>
  );
}

function App() {
  const [serverFull, setServerFull] = useState(false);
  const [slotInfo, setSlotInfo] = useState({ free: 0, total: 50 });

  const checkStatus = async () => {
    try {
      const res = await fetch('/api/status');
      const d = await res.json();
      setSlotInfo({ free: d.freeSlots, total: d.totalSlots });
      setServerFull(d.serverFull);
      return d.serverFull;
    } catch { return false; }
  };

  useEffect(() => {
    checkStatus();
    const interval = setInterval(checkStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  // Heartbeat — tells the server this visitor is still on the site
  useEffect(() => {
    const sendHeartbeat = () => {
      const path = window.location.pathname;
      fetch('/api/heartbeat', { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path })
      }).catch(() => {});
    };
    sendHeartbeat();
    const hb = setInterval(sendHeartbeat, 15000);
    const onVisibility = () => { if (document.visibilityState === 'visible') sendHeartbeat(); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => { clearInterval(hb); document.removeEventListener('visibilitychange', onVisibility); };
  }, []);

  return (
    <Router>
      <AppContent serverFull={serverFull} slotInfo={slotInfo} checkStatus={checkStatus} />
    </Router>
  );
}

export default App;
