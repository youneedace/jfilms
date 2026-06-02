import { useState, useRef, useEffect } from 'react';
import { Search, User, Zap, Clock, X, History, Sparkles } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function TopBar() {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchHistory, setSearchHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const searchRef = useRef(null);
  const debounceRef = useRef(null);
  const navigate = useNavigate();
  const { user, isVip } = useAuth();

  useEffect(() => {
    const history = JSON.parse(localStorage.getItem('jfilms_search_history') || '[]');
    setSearchHistory(history);

    const handleClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSuggestions(false);
        setShowHistory(false);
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
    navigate(`/watch/${item.type}/${item.id}`, { state: { title: item.title, poster: item.poster, year: item.year } });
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
    <div className="fixed top-0 left-0 right-0 h-20 bg-[#0a0a0a]/80 backdrop-blur-md z-40 px-6 lg:px-12 flex items-center justify-between border-b border-white/5">
      {/* Logo brand - Visible on all devices */}
      <Link to="/home" className="flex items-baseline group mr-8">
        <span className="text-white text-4xl font-extrabold italic select-none" style={{ fontFamily: 'Georgia, serif' }}>J</span>
        <span className="text-white text-2xl font-bold tracking-tight select-none font-sans ml-[1px]">Films</span>
      </Link>

      {/* Navigation Links - Hidden on Mobile */}
      <div className="hidden lg:flex items-center space-x-8">
        <button className="text-white text-xs font-black uppercase tracking-widest bg-white/5 px-8 py-3 rounded-full border border-white/10 hover:border-white/40 hover:shadow-[0_0_20px_rgba(255,255,255,0.1)] transition-all duration-300">Watch now</button>
        <Link to="/vip" className="text-gray-400 hover:text-white text-sm font-medium transition-colors">Pricing</Link>
      </div>

      <div className="flex-1" />

      {/* User Actions */}
      <div className="flex items-center space-x-3">
        {/* Buy VIP Button */}
        <Link to="/vip" className="flex items-center space-x-1.5 bg-white text-black text-[10px] lg:text-xs font-black uppercase tracking-widest px-3.5 lg:px-4 py-2 lg:py-2.5 rounded-full hover:bg-white/95 shadow-[0_0_15px_rgba(255,255,255,0.15)] transition-all transform active:scale-95 select-none">
          <Sparkles size={12} className="fill-black stroke-black text-black" />
          <span>Buy VIP</span>
        </Link>

        <Link to="/account" className="w-10 h-10 rounded-full bg-white/5 border border-white/10 overflow-hidden flex items-center justify-center hover:scale-105 transition-transform">
          {user ? (
            <span className="text-white font-bold text-sm uppercase">{user.email[0]}</span>
          ) : (
            <User size={20} className="text-gray-400" />
          )}
        </Link>
      </div>
    </div>
  );
}

export default TopBar;
