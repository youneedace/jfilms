import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from 'lucide-react';
import MovieCard from '../components/MovieCard';
import MovieModal from '../components/MovieModal';

const SORTS = [
  { key: 'latest', label: 'Latest Release Dates' },
  { key: 'rated',  label: 'Best Rated' },
  { key: 'name',   label: 'Sorted By Name' },
];

const GENRES = ['all','Action','Adventure','Animation','Comedy','Crime','Documentary','Drama','Family','Fantasy','History','Horror','Music','Mystery','Romance','Science-Fiction','Thriller','TV-Movie','War','Western'];
const RATINGS = ['all','5','6','7','8','9'];
const currentYear = new Date().getFullYear();
const YEARS = ['all', ...Array.from({ length: currentYear - 1899 }, (_, i) => String(currentYear - i))];

const SELECT_CLS = 'bg-gray-800 border border-gray-700 text-gray-300 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-primary cursor-pointer';

function Movies() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState('latest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [genre, setGenre] = useState('all');
  const [fromYear, setFromYear] = useState('all');
  const [toYear, setToYear] = useState('all');
  const [minRating, setMinRating] = useState('all');
  const [showFilters, setShowFilters] = useState(false);

  const hasFilters = genre !== 'all' || fromYear !== 'all' || toYear !== 'all' || minRating !== 'all';

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({ sort, page });
    if (genre !== 'all') qs.set('genre', genre);
    if (fromYear !== 'all') qs.set('from', fromYear);
    if (toYear !== 'all') qs.set('to', toYear);
    if (minRating !== 'all') qs.set('rating', minRating);
    fetch(`/api/movies?${qs}`)
      .then(r => r.json())
      .then(d => { if (d.success) { setItems(d.results); setTotalPages(d.totalPages); } })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [sort, page, genre, fromYear, toYear, minRating]);

  const handleSort = (s) => { setSort(s); setPage(1); };
  const clearFilters = () => { setGenre('all'); setFromYear('all'); setToYear('all'); setMinRating('all'); setPage(1); };

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-white">Movies</h1>
          <button onClick={() => setShowFilters(v => !v)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition border ${showFilters || hasFilters ? 'bg-primary border-primary text-white' : 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700'}`}>
            <SlidersHorizontal size={15} /> Filters {hasFilters && '•'}
          </button>
        </div>

        {showFilters && (
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-4 mb-6 flex flex-wrap gap-4 items-end">
            <div className="flex flex-col gap-1">
              <label className="text-gray-500 text-xs uppercase tracking-wide">Genre</label>
              <select value={genre} onChange={e => { setGenre(e.target.value); setPage(1); }} className={SELECT_CLS}>
                {GENRES.map(g => <option key={g} value={g}>{g === 'all' ? 'All Genres' : g}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-gray-500 text-xs uppercase tracking-wide">From Year</label>
              <select value={fromYear} onChange={e => { setFromYear(e.target.value); setPage(1); }} className={SELECT_CLS}>
                {YEARS.map(y => <option key={y} value={y}>{y === 'all' ? 'Any' : y}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-gray-500 text-xs uppercase tracking-wide">To Year</label>
              <select value={toYear} onChange={e => { setToYear(e.target.value); setPage(1); }} className={SELECT_CLS}>
                {YEARS.map(y => <option key={y} value={y}>{y === 'all' ? 'Any' : y}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-gray-500 text-xs uppercase tracking-wide">Min Rating</label>
              <select value={minRating} onChange={e => { setMinRating(e.target.value); setPage(1); }} className={SELECT_CLS}>
                {RATINGS.map(r => <option key={r} value={r}>{r === 'all' ? 'Any' : `★ ${r}+`}</option>)}
              </select>
            </div>
            {hasFilters && (
              <button onClick={clearFilters} className="flex items-center gap-1 text-gray-400 hover:text-white text-sm transition px-3 py-2 rounded-lg hover:bg-gray-800">
                <X size={14} /> Clear
              </button>
            )}
          </div>
        )}

        <div className="flex gap-2 mb-6 flex-wrap">
          {SORTS.map(s => (
            <button key={s.key} onClick={() => handleSort(s.key)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${sort === s.key ? 'bg-primary text-white' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'}`}>
              {s.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {Array.from({ length: 24 }).map((_, i) => <div key={i} className="aspect-[2/3] bg-gray-800 rounded-lg animate-pulse" />)}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-20 text-gray-500">No results found. Try adjusting your filters.</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {items.map(m => <MovieCard key={m.id} movie={m} onInfo={setSelectedMovie} />)}
          </div>
        )}

        <div className="flex items-center justify-center gap-3 mt-10">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
            className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-white disabled:opacity-40 transition">
            <ChevronLeft size={20} />
          </button>
          <span className="text-gray-400 text-sm">Page {page} of {totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
            className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-white disabled:opacity-40 transition">
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
      {selectedMovie && <MovieModal movie={selectedMovie} onClose={() => setSelectedMovie(null)} />}
    </div>
  );
}

export default Movies;
