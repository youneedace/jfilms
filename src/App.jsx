import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Search from './pages/Search';
import Watch from './pages/Watch';
import Movies from './pages/Movies';
import TVShows from './pages/TVShows';
import LoginPage from './pages/LoginPage';
import VIPPage from './pages/VIPPage';
import AccountPage from './pages/AccountPage';
import ServerFullModal from './components/ServerFullModal';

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
    const interval = setInterval(checkStatus, 30000); // re-check every 30s
    return () => clearInterval(interval);
  }, []);

  return (
    <Router>
      <div className="min-h-screen bg-dark">
        <Navbar />
        {serverFull && <ServerFullModal freeSlots={slotInfo.free} totalSlots={slotInfo.total} onRetry={checkStatus} />}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/home" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/movies" element={<Movies />} />
          <Route path="/tvshows" element={<TVShows />} />
          <Route path="/watch/movie/:id" element={<Watch type="movie" />} />
          <Route path="/watch/tv/:id" element={<Watch type="tv" />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/vip" element={<VIPPage />} />
          <Route path="/account" element={<AccountPage />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
