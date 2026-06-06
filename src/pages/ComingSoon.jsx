import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from 'lucide-react';
import MovieCard from '../components/MovieCard';
import MovieModal from '../components/MovieModal';

const SORTS = [
  { key: 'latest', label: 'Latest' },
  { key: 'rated',  label: 'Best Rated' },
  { key: 'name',   label: 'Name' },
];

const GENRES = ['all','Action','Adventure','Animation','Comedy','Crime','Documentary','Drama','Family','Fantasy','History','Horror','Music','Mystery','Romance','Science-Fiction','Thriller','TV-Movie','War','Western'];
const RATINGS = ['all','5','6','7','8','9'];
const currentYear = new Date().getFullYear();
const YEARS = ['all', ...Array.from({ length: currentYear - 1899 }, (_, i) => String(currentYear - i))];

const SELECT_CLS = 'bg-[#121212] border border-white/5 text-gray-300 text-sm rounded-xl px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-white/20 cursor-pointer transition-all';

function ComingSoon() {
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
    fetch(`/api/movies/upcoming?${qs}`)
      .then(r => r.json())
      .then(d => { if (d.success) { setItems(d.results); setTotalPages(d.totalPages); } })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [sort, page, genre, fromYear, toYear, minRating]);

  const handleSort = (s) => { setSort(s); setPage(1); };
  const clearFilters = () => { setGenre('all'); setFromYear('all'); setToYear('all'); setMinRating('all'); setPage(1); };

  return (
    <div className="min-h-screen pb-20">
      <div className="max-w-[1600px] mx-auto px-6 lg:px-12 py-6 lg:py-10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-8 lg:mb-10 gap-6">
          <h1 className="text-3xl lg:text-4xl font-black text-white tracking-tighter uppercase">Coming Soon</h1>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
             <div className="flex items-center gap-2 p-1 bg-[#121212] rounded-full overflow-x-auto scrollbar-hide max-w-full border border-white/5">
              {SORTS.map(s => (
                <button key={s.key} onClick={() => handleSort(s.key)}
                  className={`whitespace-nowrap px-5 lg:px-6 py-2 rounded-full text-xs lg:text-sm font-bold transition-all duration-300 ${
                    sort === s.key 
                      ? 'bg-white text-black shadow-lg shadow-white/10' 
                      : 'text-gray-500 hover:text-white'
                  }`}>
                  {s.label}
                </button>
              ))}
            </div>
            <button onClick={() => setShowFilters(v => !v)}
              className={`flex items-center gap-2 px-6 py-2 rounded-full text-sm font-bold transition-all border border-white/10 ${showFilters || hasFilters ? 'bg-white text-black shadow-lg shadow-white/20' : 'bg-[#121212] text-gray-400 hover:text-white'}`}>
              <SlidersHorizontal size={16} /> Filters {hasFilters && '•'}
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="bg-[#121212] border border-white/10 rounded-2xl lg:rounded-3xl p-6 lg:p-8 mb-10 flex flex-wrap gap-4 lg:gap-6 items-end animate-in slide-in-from-top-4 duration-500">
            <div className="flex flex-col gap-2 flex-1 min-w-[140px] lg:min-w-[200px]">
              <label className="text-gray-500 text-[10px] font-black uppercase tracking-widest pl-2">Genre</label>
              <select value={genre} onChange={e => { setGenre(e.target.value); setPage(1); }} className={SELECT_CLS}>
                {GENRES.map(g => <option key={g} value={g}>{g === 'all' ? 'All Genres' : g}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-2 flex-1 min-w-[200px]">
              <label className="text-gray-500 text-[10px] font-black uppercase tracking-widest pl-2">From Year</label>
              <select value={fromYear} onChange={e => { setFromYear(e.target.value); setPage(1); }} className={SELECT_CLS}>
                {YEARS.map(y => <option key={y} value={y}>{y === 'all' ? 'Any Year' : y}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-2 flex-1 min-w-[200px]">
              <label className="text-gray-500 text-[10px] font-black uppercase tracking-widest pl-2">To Year</label>
              <select value={toYear} onChange={e => { setToYear(e.target.value); setPage(1); }} className={SELECT_CLS}>
                {YEARS.map(y => <option key={y} value={y}>{y === 'all' ? 'Any Year' : y}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-2 flex-1 min-w-[200px]">
              <label className="text-gray-500 text-[10px] font-black uppercase tracking-widest pl-2">Min Rating</label>
              <select value={minRating} onChange={e => { setMinRating(e.target.value); setPage(1); }} className={SELECT_CLS}>
                {RATINGS.map(r => <option key={r} value={r}>{r === 'all' ? 'Any Rating' : `★ ${r}+`}</option>)}
              </select>
            </div>
            {hasFilters && (
              <button onClick={clearFilters} className="flex items-center gap-2 text-red-400 hover:text-red-300 font-bold text-sm transition px-6 py-2.5 rounded-xl hover:bg-red-400/5">
                <X size={16} /> Clear Filters
              </button>
            )}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
            {Array.from({ length: 18 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-[2/3] bg-[#121212] rounded-2xl animate-pulse" />
                <div className="h-4 bg-[#121212] rounded-full w-2/3 animate-pulse" />
                <div className="h-3 bg-[#121212] rounded-full w-1/3 animate-pulse" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-40 bg-[#121212] rounded-[3rem] border border-white/5">
            <span className="text-gray-500 text-lg font-medium">No results found. Try adjusting your filters.</span>
          </div>
        ) : (
          <div key={`${sort}-${genre}-${fromYear}-${toYear}-${minRating}`} className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6 tab-transition">
            {items.map(m => <MovieCard key={m.id} movie={m} onInfo={setSelectedMovie} isUpcoming={true} />)}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-6 mt-16">
            <button onClick={() => { setPage(p => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }} 
              disabled={page === 1}
              className="w-12 h-12 rounded-full flex items-center justify-center bg-[#121212] border border-white/5 text-white disabled:opacity-20 hover:bg-white/5 transition-all">
              <ChevronLeft size={24} />
            </button>
            <div className="flex items-center gap-2">
              <span className="text-white font-black text-lg">{page}</span>
              <span className="text-gray-600 font-bold">/</span>
              <span className="text-gray-600 font-bold">{totalPages}</span>
            </div>
            <button onClick={() => { setPage(p => Math.min(totalPages, p + 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }} 
              disabled={page === totalPages}
              className="w-12 h-12 rounded-full flex items-center justify-center bg-[#121212] border border-white/5 text-white disabled:opacity-20 hover:bg-white/5 transition-all">
              <ChevronRight size={24} />
            </button>
          </div>
        )}
      </div>
      {selectedMovie && <MovieModal movie={selectedMovie} onClose={() => setSelectedMovie(null)} />}
    </div>
  );
}

export default ComingSoon;
