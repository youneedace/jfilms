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
    <div className="max-w-7xl mx-auto px-4 py-8">
      {query && (
        <div className="mb-6">
          <div className="inline-block bg-primary text-white text-sm font-semibold px-5 py-2 rounded">
            Search results for &quot;{query}&quot;
          </div>
        </div>
      )}

      {!query && (
        <h1 className="text-2xl font-bold text-white mb-6">
          {activeFilter === 'movie' ? 'Trending Movies' : activeFilter === 'tv' ? 'Popular TV Shows' : 'Trending Now'}
        </h1>
      )}

      <div className="flex items-center space-x-3 mb-6">
        {FILTERS.map(f => (
          <button
            key={f.value}
            onClick={() => setActiveFilter(f.value)}
            className={`px-4 py-1.5 rounded text-sm font-semibold transition border ${
              activeFilter === f.value
                ? 'bg-primary border-primary text-white'
                : 'border-gray-600 text-gray-300 hover:border-primary hover:text-white'
            }`}
          >
            {f.label}
          </button>
        ))}
        {total > 0 && (
          <span className="text-gray-500 text-xs ml-2">{total} results</span>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-primary"></div>
        </div>
      ) : results.length === 0 && query ? (
        <div className="text-center py-20 text-gray-500">
          <p className="text-lg">No results found for &quot;{query}&quot;</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {results.map(item => (
            <MovieCard key={`${item.type}-${item.id}`} movie={item} onInfo={setSelectedMovie} />
          ))}
        </div>
      )}
      {selectedMovie && <MovieModal movie={selectedMovie} onClose={() => setSelectedMovie(null)} />}
    </div>
  );
}

export default Search;
