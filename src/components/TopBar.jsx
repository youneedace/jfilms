import { useState, useRef, useEffect } from 'react';
import { Search, User, Zap, Clock, X, History } from 'lucide-react';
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
    <div className="fixed top-0 left-0 lg:left-64 right-0 h-20 bg-black/60 backdrop-blur-md z-40 px-4 lg:px-8 flex items-center justify-between border-b border-white/5">
      {/* Navigation Links - Hidden on Mobile */}
      <div className="hidden lg:flex items-center space-x-8">
        <button className="text-white text-sm font-bold bg-white/10 px-6 py-2 rounded-full border border-white/10 hover:bg-white/20 transition-all">Watch now</button>
        <Link to="/vip" className="text-gray-400 hover:text-white text-sm font-medium transition-colors">Pricing</Link>
      </div>

      {/* Search Bar - Adjusted for Mobile Toggle */}
      <div className="flex-1 max-w-xl ml-14 lg:mx-12 relative" ref={searchRef}>
        <form onSubmit={handleSearch} className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-primary transition-colors" size={18} />
          <input
            type="text"
            placeholder="Search..."
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            onFocus={() => {
              if (query.trim().length < 2) setShowHistory(true);
              else if (suggestions.length > 0) setShowSuggestions(true);
            }}
            className="w-full bg-[#1a1a1a] border-none text-white pl-12 pr-4 py-2.5 rounded-full text-sm focus:ring-2 focus:ring-primary/20 placeholder-gray-500 transition-all"
          />
        </form>

        {/* Search History Dropdown */}
        {showHistory && searchHistory.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-[#1a1a1a] border border-white/5 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 z-50">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/5 bg-white/[0.02]">
              <div className="flex items-center gap-2 text-gray-500">
                <History size={12} />
                <span className="text-[10px] font-black uppercase tracking-widest">Recent Searches</span>
              </div>
              <button onClick={clearHistory} className="text-[10px] font-black text-primary uppercase tracking-widest hover:text-teal-400 transition-colors">Clear All</button>
            </div>
            <div className="py-2">
              {searchHistory.map((term, i) => (
                <div 
                  key={i}
                  className="flex items-center justify-between group px-5 py-2.5 hover:bg-white/5 transition-colors cursor-pointer"
                  onClick={() => {
                    setQuery(term);
                    navigate(`/search?q=${encodeURIComponent(term)}`);
                    setShowHistory(false);
                  }}
                >
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <Clock size={14} className="text-gray-600 group-hover:text-primary transition-colors flex-shrink-0" />
                    <span className="text-gray-300 text-sm font-bold group-hover:text-white transition-colors truncate">{term}</span>
                  </div>
                  <button 
                    onClick={(e) => removeFromHistory(e, term)}
                    className="p-1.5 text-gray-700 hover:text-red-400 hover:bg-red-400/10 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Suggestions Dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-[#1a1a1a] border border-white/5 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2">
            {suggestions.map((item) => (
              <button
                key={`${item.type}-${item.id}`}
                onClick={() => handleSuggestionClick(item)}
                className="flex items-center gap-4 w-full px-4 py-3 hover:bg-white/5 transition-colors text-left"
              >
                {item.poster ? (
                  <img src={item.poster} alt="" className="w-10 h-14 object-cover rounded-lg shadow-lg" />
                ) : (
                  <div className="w-10 h-14 bg-gray-800 rounded-lg flex items-center justify-center text-gray-500 text-[10px]">?</div>
                )}
                <div>
                  <p className="text-white text-sm font-bold truncate">{item.title}</p>
                  <p className="text-gray-500 text-xs mt-1 uppercase tracking-wider">{item.year} · {item.type}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* User Actions */}
      <div className="flex items-center space-x-4">
        <Link to="/account" className="w-10 h-10 rounded-full bg-primary/20 border border-primary/20 overflow-hidden flex items-center justify-center hover:scale-105 transition-transform">
          {user ? (
            <span className="text-primary font-bold text-sm uppercase">{user.email[0]}</span>
          ) : (
            <User size={20} className="text-primary" />
          )}
        </Link>
      </div>
    </div>
  );
}

export default TopBar;
