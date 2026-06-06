import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search as SearchIcon, X, Film } from 'lucide-react';
import MovieCard from '../components/MovieCard';
import MovieModal from '../components/MovieModal';

const FILTERS = [
  { label: 'All', value: 'multi' },
  { label: 'Movies', value: 'movie' },
  { label: 'TV Shows', value: 'tv' },
];

function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') || '';
  const urlType = searchParams.get('type') || 'multi';

  const [searchQuery, setSearchQuery] = useState(urlQuery);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState(urlType);
  const [selectedMovie, setSelectedMovie] = useState(null);

  // Sync state if URL query changes (e.g. back button)
  useEffect(() => {
    setSearchQuery(urlQuery);
  }, [urlQuery]);

  // Debounced search trigger
  useEffect(() => {
    if (!searchQuery.trim()) {
      setResults([]);
      // Clear URL parameters if query is empty
      setSearchParams({});
      return;
    }

    const timer = setTimeout(() => {
      // Sync search query to URL query
      setSearchParams({ q: searchQuery.trim(), type: activeFilter });
      doSearch(searchQuery.trim(), activeFilter);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery, activeFilter]);

  const doSearch = async (q, type) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&type=${type}`);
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
  };

  return (
    <div className="min-h-screen pb-32 bg-transparent text-white">
      <div className="max-w-[1600px] mx-auto px-6 lg:px-12 py-10 lg:py-16">
        
        {/* Large Prominent Prompt Header & Search Input Box */}
        <div className="flex flex-col items-center justify-center max-w-3xl mx-auto text-center mb-12">
          {!searchQuery.trim() && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 flex flex-col items-center">
              <div className="w-16 h-16 bg-white/5 rounded-3xl flex items-center justify-center mb-6 border border-white/5 shadow-inner">
                <SearchIcon size={28} className="text-white/60 animate-pulse" />
              </div>
              <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tighter text-white mb-8">
                What would you like to watch?
              </h1>
            </div>
          )}

          {/* Dedicated Search Input Bar */}
          <div className="relative w-full group">
            <SearchIcon size={22} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-white transition-colors" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search movies, TV shows, genres..."
              className="w-full bg-[#111] border border-white/5 text-white pl-14 pr-12 py-4 lg:py-5 rounded-2xl text-base md:text-lg focus:outline-none focus:border-white/20 focus:ring-4 focus:ring-white/5 transition-all shadow-2xl font-medium placeholder-gray-600 select-text"
              autoFocus
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
            )}
          </div>
        </div>

        {/* Results Metadata & Categorization Filters */}
        {searchQuery.trim() && (
          <div className="animate-in fade-in duration-500 flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/5 pb-6 mb-8 gap-4">
            <div>
              <h2 className="text-xl font-black uppercase tracking-tight text-white mb-1">
                Search Results
              </h2>
              <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">
                Showing {results.length} matches for "{searchQuery}"
              </p>
            </div>

            {/* Premium Monochrome Categories Filters */}
            <div className="flex items-center gap-2 p-1 bg-[#111] border border-white/5 rounded-full overflow-x-auto scrollbar-hide max-w-full">
              {FILTERS.map(f => (
                <button
                  key={f.value}
                  onClick={() => setActiveFilter(f.value)}
                  className={`whitespace-nowrap px-5 lg:px-6 py-2 rounded-full text-xs lg:text-sm font-bold transition-all duration-300 ${
                    activeFilter === f.value
                      ? 'bg-white text-black shadow-lg shadow-white/5'
                      : 'text-gray-500 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Search Results Display Area */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6 lg:gap-8">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-[2/3] bg-[#111] rounded-2xl animate-pulse border border-white/5" />
                <div className="h-4 bg-[#111] rounded-full w-2/3 animate-pulse" />
                <div className="h-3 bg-[#111] rounded-full w-1/3 animate-pulse" />
              </div>
            ))}
          </div>
        ) : !searchQuery.trim() ? (
          // Elegant Clean Placeholder State
          <div className="flex flex-col items-center justify-center py-16 text-center animate-in fade-in duration-700">
            <Film size={48} className="text-white/10 mb-4" />
            <p className="text-gray-600 text-sm font-bold uppercase tracking-widest">
              Type above to discover JFilms
            </p>
          </div>
        ) : results.length === 0 ? (
          // No Results Found State
          <div className="flex flex-col items-center justify-center py-24 bg-[#111] rounded-3xl border border-white/5 max-w-4xl mx-auto text-center p-8 animate-in fade-in duration-500">
            <X size={36} className="text-gray-600 mb-4" />
            <h3 className="text-white font-black uppercase tracking-tight text-lg mb-1">No matches found</h3>
            <p className="text-gray-500 text-sm">We couldn't find any results for "{searchQuery}". Please verify spelling or try another title.</p>
          </div>
        ) : (
          // Results Grid list
          <div key={activeFilter} className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6 lg:gap-8 tab-transition">
            {results.map(item => (
              <MovieCard key={`${item.type}-${item.id}`} movie={item} onInfo={setSelectedMovie} />
            ))}
          </div>
        )}
      </div>

      {selectedMovie && <MovieModal movie={selectedMovie} onClose={() => setSelectedMovie(null)} />}
    </div>
  );
}

export default Search;
