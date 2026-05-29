import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import MovieCard from '../components/MovieCard';
import MovieModal from '../components/MovieModal';

const FILTERS = [
  { label: 'All', value: 'multi' },
  { label: 'Movies', value: 'movie' },
  { label: 'TV Shows', value: 'tv' },
];

function Search() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const typeParam = searchParams.get('type') || 'multi';

  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState(typeParam);
  const [total, setTotal] = useState(0);
  const [selectedMovie, setSelectedMovie] = useState(null);

  useEffect(() => {
    if (!query) {
      fetchTrending();
    } else {
      doSearch(query, activeFilter);
    }
  }, [query, activeFilter]);

  const fetchTrending = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/trending');
      const data = await res.json();
      if (data.success) {
        const combined = activeFilter === 'movie'
          ? data.movies
          : activeFilter === 'tv'
          ? data.tv
          : [...data.movies, ...data.tv];
        setResults(combined);
        setTotal(combined.length);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const doSearch = async (q, type) => {
    if (!q) { fetchTrending(); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&type=${type}`);
      const data = await res.json();
      if (data.success) {
        setResults(data.results);
        setTotal(data.total);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pb-20">
      <div className="max-w-[1600px] mx-auto px-6 lg:px-12 py-6 lg:py-10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-8 lg:mb-10 gap-6">
          <div>
             <h1 className="text-3xl lg:text-4xl font-black text-white tracking-tighter uppercase mb-2 line-clamp-1">
              {query ? 'Search Results' : 'Trending Now'}
            </h1>
            {query && (
               <p className="text-gray-500 font-medium tracking-wide text-sm lg:text-base line-clamp-1">Showing results for "{query}"</p>
            )}
          </div>
          
          <div className="flex items-center gap-4">
             <div className="flex items-center gap-2 p-1 bg-[#1a1a1a] rounded-full border border-white/5 overflow-x-auto scrollbar-hide max-w-full">
              {FILTERS.map(f => (
                <button
                  key={f.value}
                  onClick={() => setActiveFilter(f.value)}
                  className={`whitespace-nowrap px-5 lg:px-6 py-2 rounded-full text-xs lg:text-sm font-bold transition-all duration-300 ${
                    activeFilter === f.value
                      ? 'bg-white text-black shadow-lg'
                      : 'text-gray-500 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            {total > 0 && (
              <div className="hidden sm:block bg-primary/10 border border-primary/20 px-4 py-2 rounded-full flex-shrink-0">
                <span className="text-primary text-[10px] font-black uppercase">{total} Results</span>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-[2/3] bg-[#1a1a1a] rounded-2xl animate-pulse" />
                <div className="h-4 bg-[#1a1a1a] rounded-full w-2/3 animate-pulse" />
                <div className="h-3 bg-[#1a1a1a] rounded-full w-1/3 animate-pulse" />
              </div>
            ))}
          </div>
        ) : results.length === 0 && query ? (
          <div className="flex flex-col items-center justify-center py-40 bg-[#1a1a1a] rounded-[3rem] border border-white/5">
            <span className="text-gray-500 text-lg font-medium">No results found for "{query}"</span>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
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
