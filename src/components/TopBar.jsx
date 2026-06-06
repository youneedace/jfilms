import { useState, useRef, useEffect } from 'react';
import { Search, User, Zap, Clock, X, History, Sparkles, LogOut, WifiOff } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function TopBar() {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchHistory, setSearchHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showVipMenu, setShowVipMenu] = useState(false);
  const [showVipMenuMobile, setShowVipMenuMobile] = useState(false);
  const searchRef = useRef(null);
  const vipMenuRef = useRef(null);
  const vipMenuMobileRef = useRef(null);
  const debounceRef = useRef(null);
  const navigate = useNavigate();
  const { user, isVip, logout } = useAuth();

  useEffect(() => {
    const history = JSON.parse(localStorage.getItem('jfilms_search_history') || '[]');
    setSearchHistory(history);

    const handleClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSuggestions(false);
        setShowHistory(false);
      }
      if (vipMenuRef.current && !vipMenuRef.current.contains(e.target)) {
        setShowVipMenu(false);
      }
      if (vipMenuMobileRef.current && !vipMenuMobileRef.current.contains(e.target)) {
        setShowVipMenuMobile(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const saveToHistory = (term) => {
    if (!term.trim()) return;
    const newHistory = [term, ...searchHistory.filter(h => h !== term)].slice(0, 5);
    setSearchHistory(newHistory);
    localStorage.setItem('jfilms_search_history', JSON.stringify(newHistory));
  };

  const removeFromHistory = (e, term) => {
    e.stopPropagation();
    const newHistory = searchHistory.filter(h => h !== term);
    setSearchHistory(newHistory);
    localStorage.setItem('jfilms_search_history', JSON.stringify(newHistory));
  };

  const clearHistory = (e) => {
    e.stopPropagation();
    setSearchHistory([]);
    localStorage.removeItem('jfilms_search_history');
    setShowHistory(false);
  };

  const handleQueryChange = (value) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    
    if (value.trim().length < 2) { 
      setSuggestions([]); 
      setShowSuggestions(false); 
      if (searchHistory.length > 0) setShowHistory(true);
      return; 
    }

    setShowHistory(false);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(value.trim())}`);
        const data = await res.json();
        setSuggestions((data.results || []).slice(0, 6));
        setShowSuggestions(data.results?.length > 0);
      } catch { setSuggestions([]); }
    }, 300);
  };

  const handleSuggestionClick = (item) => {
    saveToHistory(item.title);
    setShowSuggestions(false);
    setShowHistory(false);
    setSuggestions([]);
    setQuery('');
    navigate(`/watch/${item.type}/${item.id}`, { state: { title: item.title, poster: item.poster, year: item.year, isReleased: item.isReleased } });
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      saveToHistory(query.trim());
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
      setShowSuggestions(false);
      setShowHistory(false);
    }
  };

  return (
    <div className="topbar-glass fixed top-0 left-0 right-0 h-16 z-40 px-5 lg:px-10 flex items-center justify-between">
      {/* Left Actions */}
      <div className="flex items-center gap-2 z-10">
        {/* Offline Cinema Link */}
        <Link 
          to="/offline" 
          className="flex items-center justify-center text-white hover:text-white hover:border-orange-500/30 hover:bg-orange-500/10 rounded-xl border border-white/8 bg-white/5 active:scale-95 transition-all select-none p-2.5 md:px-4 md:py-2 gap-1.5 text-[10px] lg:text-xs font-black uppercase tracking-widest"
          title="Offline Cinema / Camping Mode"
        >
          <WifiOff size={14} className="text-orange-400" />
          <span className="hidden md:inline">Offline Cinema</span>
        </Link>

        {/* Mobile VIP Dropdown */}
        <div className="flex items-center sm:hidden relative" ref={vipMenuMobileRef}>
          <button 
            onClick={() => setShowVipMenuMobile(!showVipMenuMobile)}
            className="flex items-center gap-1.5 text-white text-[10px] font-black uppercase tracking-widest px-3 py-2.5 rounded-xl border border-white/8 bg-white/5 hover:bg-white/8 hover:border-white/12 active:scale-95 transition-all select-none"
          >
            <User size={12} className="text-yellow-400 fill-yellow-400/20" />
            <span>VIP</span>
          </button>

          {showVipMenuMobile && (
            <div className="vip-dropdown-glass absolute left-0 top-full mt-2 w-44 overflow-hidden py-1 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <Link 
                to="/login" 
                onClick={() => setShowVipMenuMobile(false)}
                className="flex items-center px-4 py-2.5 text-[10px] font-black uppercase tracking-widest text-gray-300 hover:text-yellow-400 hover:bg-white/5 transition"
              >
                VIP Login
              </Link>
              <Link 
                to="/resetpassword" 
                onClick={() => setShowVipMenuMobile(false)}
                className="flex items-center px-4 py-2.5 text-[10px] font-black uppercase tracking-widest text-gray-300 hover:text-yellow-400 hover:bg-white/5 transition"
              >
                Reset Password
              </Link>
              <div className="border-t border-white/8 my-1"></div>
              <Link 
                to="/vip" 
                onClick={() => setShowVipMenuMobile(false)}
                className="flex items-center px-4 py-2.5 text-[10px] font-black uppercase tracking-widest text-yellow-400 hover:text-yellow-300 hover:bg-white/5 transition"
              >
                Become a VIP User
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Centered Logo */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center z-10">
        <Link to="/home" className="flex items-center group hover:scale-105 transition-transform duration-300 logo-3d-container">
          <img src="/logo.png?v=8" alt="JFilms Logo" className="h-14 md:h-16 w-auto object-contain select-none" />
        </Link>
      </div>

      {/* User Actions */}
      <div className="flex items-center gap-2.5 z-10">
        {/* VIP Dropdown Menu (Desktop) */}
        <div className="hidden sm:block relative" ref={vipMenuRef}>
          <button 
            onClick={() => setShowVipMenu(!showVipMenu)}
            className="flex items-center gap-1.5 text-white text-[10px] lg:text-xs font-black uppercase tracking-widest px-3.5 lg:px-4 py-2 lg:py-2.5 rounded-xl border border-white/8 bg-white/5 hover:bg-white/8 hover:border-white/12 active:scale-95 transition-all select-none"
          >
            <User size={12} className="text-yellow-400 fill-yellow-400/20" />
            <span>VIP Menu</span>
          </button>

          {showVipMenu && (
            <div className="vip-dropdown-glass absolute right-0 top-full mt-2 w-48 overflow-hidden py-1 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <Link 
                to="/login" 
                onClick={() => setShowVipMenu(false)}
                className="flex items-center px-4 py-3 text-xs font-bold text-gray-300 hover:text-yellow-400 hover:bg-white/5 transition"
              >
                VIP Login
              </Link>
              <Link 
                to="/resetpassword" 
                onClick={() => setShowVipMenu(false)}
                className="flex items-center px-4 py-3 text-xs font-bold text-gray-300 hover:text-yellow-400 hover:bg-white/5 transition"
              >
                Reset Password
              </Link>
              <div className="border-t border-white/8 my-1"></div>
              <Link 
                to="/vip" 
                onClick={() => setShowVipMenu(false)}
                className="flex items-center px-4 py-3 text-xs font-bold text-yellow-400 hover:text-yellow-300 hover:bg-white/5 transition"
              >
                Become a VIP User
              </Link>
            </div>
          )}
        </div>

        {user && isVip() && (
          <Link to="/account" className="w-9 h-9 rounded-xl bg-white/5 border border-white/8 overflow-hidden flex items-center justify-center hover:scale-105 hover:bg-white/8 transition-all" title="My Account">
            <span className="text-white font-bold text-sm uppercase">{user.email[0]}</span>
          </Link>
        )}

        {user && (
          <button 
            onClick={() => { logout(); navigate('/home'); }} 
            className="w-9 h-9 rounded-xl bg-white/5 border border-white/8 flex items-center justify-center hover:bg-red-500/10 hover:border-red-500/30 text-gray-400 hover:text-red-400 transition-all active:scale-95" 
            title="Sign Out"
          >
            <LogOut size={16} />
          </button>
        )}
      </div>
    </div>
  );
}

export default TopBar;
