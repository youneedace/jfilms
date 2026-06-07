import { useState, useEffect, useRef } from 'react';
import { Search as SearchIcon, X, Film, Loader2, Star } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import MovieCard from './MovieCard';
import MovieModal from './MovieModal';

function SearchOverlay({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [showFullGrid, setShowFullGrid] = useState(false);
  
  const debounceRef = useRef(null);
  const overlayRef = useRef(null);
  const inputRef = useRef(null);
  const resultsContainerRef = useRef(null);
  const location = useLocation();

  // Scroll the search results container to the top when results change
  useEffect(() => {
    if (resultsContainerRef.current) {
      resultsContainerRef.current.scrollTop = 0;
    }
  }, [results]);

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      document.body.style.overflow = 'hidden'; // Block background scroll
    } else {
      document.body.style.overflow = 'unset';
      setQuery('');
      setResults([]);
      setSelectedMovie(null);
      setShowFullGrid(false);
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  // Automatically close search overlay on route navigations (e.g. clicking a movie play button)
  useEffect(() => {
    onClose();
  }, [location.pathname]);

  // Handle overlay click to close
  const handleOverlayClick = (e) => {
    if (overlayRef.current === e.target) {
      onClose();
    }
  };

  // Keyboard accessibility (ESC key to close)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Real-time debounced search
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setShowFullGrid(false);
      return;
    }

    setShowFullGrid(false); // Reset to suggestions mode when typing new queries!
    setLoading(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
        const data = await res.json();
        if (data.success) {
          setResults(data.results || []);
        } else {
          setResults([]);
        }
      } catch (err) {
        console.error(err);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(debounceRef.current);
  }, [query]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && query.trim() && results.length > 0) {
      setShowFullGrid(true);
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      ref={overlayRef}
      onClick={handleOverlayClick}
      className="fixed inset-0 z-[10000] bg-[#050505]/85 backdrop-blur-3xl flex flex-col items-center pt-16 lg:pt-24 px-6 select-none animate-in fade-in duration-300 overflow-y-auto pb-24"
    >
      {/* Container expands dynamically from narrow max-w-xl (empty state) to wide max-w-7xl (movie cards grid state)! */}
      <div className={`w-full transition-all duration-500 ease-out flex flex-col items-center ${results.length > 0 && showFullGrid ? 'max-w-7xl' : 'max-w-xl'}`}>
        
        {/* Search Input Bar */}
        <div className="relative w-full group max-w-xl">
          <SearchIcon size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-white transition-colors" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search movies, TV & actors..."
            className="w-full bg-[#111111]/70 border border-white/5 text-white pl-14 pr-14 py-4 rounded-2xl text-base focus:outline-none focus:border-white/20 focus:ring-4 focus:ring-white/5 transition-all shadow-2xl font-medium placeholder-gray-600 select-text"
          />
          
          {loading && (
            <Loader2 size={18} className="absolute right-14 top-1/2 -translate-y-1/2 text-gray-500 animate-spin" />
          )}

          <button 
            onClick={onClose}
            className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors p-1 rounded-full hover:bg-white/5"
            title="Close Search"
          >
            <X size={18} />
          </button>

          {/* Floating Suggestion Preview Panel */}
          {query.trim() && !showFullGrid && results.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-[#121212]/95 border border-white/10 rounded-2xl p-2 shadow-2xl z-50 backdrop-blur-2xl animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex flex-col">
                <div className="text-[10px] font-black uppercase tracking-[0.15em] text-gray-500 px-3 py-2 border-b border-white/5">
                  Suggestions
                </div>
                {results.slice(0, 5).map((item) => (
                  <button
                    key={`${item.type}-${item.id}`}
                    onClick={() => setSelectedMovie(item)}
                    className="flex items-center gap-3 p-2 hover:bg-white/5 rounded-xl transition-all text-left group w-full"
                  >
                    <div className="w-9 h-12 rounded-lg overflow-hidden border border-white/5 flex-shrink-0">
                      <img src={item.poster || 'https://placehold.co/300x450/1a1a1a/666?text=No+Image'} alt={item.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-white text-sm font-bold truncate group-hover:text-white transition-colors">{item.title}</h4>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">{item.type === 'tv' ? 'TV Show' : 'Movie'}</span>
                        <span className="text-gray-700 text-[10px]">•</span>
                        <span className="text-[10px] font-semibold text-gray-500">{item.year || 'N/A'}</span>
                        {item.rating > 0 && (
                          <>
                            <span className="text-gray-700 text-[10px]">•</span>
                            <div className="flex items-center gap-0.5 text-yellow-500">
                              <Star className="fill-yellow-500 text-yellow-500" size={10} />
                              <span className="text-[10px] font-bold">{item.rating}</span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
                <button
                  onClick={() => setShowFullGrid(true)}
                  className="w-full flex items-center justify-between p-3 hover:bg-white/5 rounded-xl transition-all text-left text-xs font-bold text-gray-400 hover:text-white border-t border-white/5 mt-1"
                >
                  <span>Show all results for "{query}"</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-white/5 border border-white/10 text-gray-500">Enter</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Dropdown / Grid Container */}
        {!query.trim() ? (
          /* Empty State Dropdown (Matches Screenshot exact text & layout, with 'and people' removed) */
          <div className="bg-[#121212]/90 border border-white/5 rounded-3xl p-6 mt-4 w-full shadow-2xl animate-in fade-in slide-in-from-top-4 duration-300 max-w-xl">
            <span className="text-[10px] font-black uppercase tracking-[0.15em] text-gray-500 block mb-2.5">Search</span>
            <h4 className="text-white font-bold text-base uppercase tracking-tight">Movies, TV series.</h4>
            <p className="text-gray-500 text-xs font-bold uppercase tracking-wide mt-1.5">Results appear after you pause typing.</p>
            <div className="h-px bg-white/5 my-5 w-full" />
            <div className="flex items-center justify-between">
              <span className="text-gray-400 text-xs font-black uppercase tracking-widest text-[10px]">Search now with</span>
              <button 
                onClick={() => {
                  if (query.trim()) {
                    if (debounceRef.current) clearTimeout(debounceRef.current);
                    setLoading(true);
                    fetch(`/api/search?q=${encodeURIComponent(query.trim())}`)
                      .then(r => r.json())
                      .then(data => {
                        setResults(data.results || []);
                        setShowFullGrid(true);
                      })
                      .finally(() => setLoading(false));
                  }
                }}
                className="bg-white/5 hover:bg-white/10 border border-white/10 text-gray-400 hover:text-white text-[9px] font-black uppercase tracking-widest px-4 py-2 rounded-lg transition-all active:scale-95 cursor-pointer"
              >
                Return
              </button>
            </div>
          </div>
        ) : results.length === 0 && !loading ? (
          /* No Matches State */
          <div className="bg-[#121212]/90 border border-white/5 rounded-3xl p-8 mt-4 w-full text-center shadow-2xl animate-in fade-in slide-in-from-top-4 duration-300 flex flex-col items-center max-w-xl">
            <Film size={32} className="text-gray-600 mb-3" />
            <h4 className="text-white font-bold text-sm uppercase tracking-wider mb-1">No matches found</h4>
            <p className="text-gray-500 text-xs font-medium">We couldn't find any results for "{query}".</p>
          </div>
        ) : results.length > 0 && showFullGrid ? (
          /* Matches Big Grid Display Area (6 each row) */
          <div ref={resultsContainerRef} className="bg-[#121212]/90 border border-white/5 rounded-3xl p-6 lg:p-8 mt-4 w-full shadow-2xl animate-in fade-in slide-in-from-top-4 duration-300 max-h-[70vh] overflow-y-auto scrollbar-none">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
              {results.map(item => (
                <MovieCard 
                  key={`${item.type}-${item.id}`} 
                  movie={item} 
                  onInfo={setSelectedMovie} 
                />
              ))}
            </div>
          </div>
        ) : null}

      </div>
      
      {/* Movie Details Modal */}
      {selectedMovie && (
        <MovieModal movie={selectedMovie} onClose={() => setSelectedMovie(null)} />
      )}
    </div>
  );
}

export default SearchOverlay;
