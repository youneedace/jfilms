import { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from 'lucide-react';
import MovieCard from '../components/MovieCard';
import MovieModal from '../components/MovieModal';

const SORTS = [
  { key: 'latest', label: 'Latest' },
  { key: 'rated',  label: 'Best Rated' },
  { key: 'name',   label: 'Name' },
];

const GENRES = ['All','Action','Adventure','Animation','Comedy','Crime','Documentary','Drama','Family','Fantasy','History','Horror','Music','Mystery','Romance','Science-Fiction','Thriller','War','Western'];
const RATINGS = ['all','5','6','7','8','9'];
const currentYear = new Date().getFullYear();
const YEARS = ['all', ...Array.from({ length: currentYear - 1899 }, (_, i) => String(currentYear - i))];

const SELECT_CLS = 'bg-[#121212] border border-white/5 text-gray-300 text-sm rounded-xl px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-white/20 cursor-pointer transition-all';

// Scroll-reveal hook
function useReveal(deps = []) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const cards = el.querySelectorAll('.reveal-card');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -40px 0px' }
    );
    cards.forEach((card, i) => {
      card.style.animationDelay = `${i * 0.035}s`;
      observer.observe(card);
    });
    return () => observer.disconnect();
  }, deps);
  return ref;
}

function Movies() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState('latest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [genre, setGenre] = useState('All');
  const [fromYear, setFromYear] = useState('all');
  const [toYear, setToYear] = useState('all');
  const [minRating, setMinRating] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  const gridRef = useReveal([items, loading]);
  const genreScrollRef = useRef(null);

  const hasFilters = genre !== 'All' || fromYear !== 'all' || toYear !== 'all' || minRating !== 'all';

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({ sort, page });
    if (genre !== 'All') qs.set('genre', genre);
    if (fromYear !== 'all') qs.set('from', fromYear);
    if (toYear !== 'all') qs.set('to', toYear);
    if (minRating !== 'all') qs.set('rating', minRating);
    fetch(`/api/movies?${qs}`)
      .then(r => r.json())
      .then(d => { if (d.success) { setItems(d.results); setTotalPages(d.totalPages); } })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [sort, page, genre, fromYear, toYear, minRating]);

  useEffect(() => {
    try { window.scrollTo({ top: 0, behavior: 'instant' }); } catch { window.scrollTo(0, 0); }
  }, [sort, page, genre, fromYear, toYear, minRating]);

  const handleSort = (s) => { setSort(s); setPage(1); };
  const clearFilters = () => { setGenre('All'); setFromYear('all'); setToYear('all'); setMinRating('all'); setPage(1); };

  return (
    <div className="min-h-screen pb-20">
      <div className="max-w-[1600px] mx-auto px-4 lg:px-12 py-6 lg:py-10">
        {/* Header */}
        <div className="flex flex-col gap-6 mb-6 lg:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h1 className="text-3xl lg:text-4xl font-black text-white tracking-tighter uppercase">Movies</h1>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 p-1 bg-[#121212] rounded-full border border-white/5">
                {SORTS.map(s => (
                  <button key={s.key} onClick={() => handleSort(s.key)}
                    className={`whitespace-nowrap px-4 lg:px-5 py-1.5 rounded-full text-xs font-bold transition-all duration-300 ${
                      sort === s.key ? 'bg-white text-black shadow-lg shadow-white/10' : 'text-gray-500 hover:text-white'
                    }`}>
                    {s.label}
                  </button>
                ))}
              </div>
              <button onClick={() => setShowFilters(v => !v)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all border border-white/10 ${showFilters || hasFilters ? 'bg-white text-black' : 'bg-[#121212] text-gray-400 hover:text-white'}`}>
                <SlidersHorizontal size={14} /> {hasFilters ? '•' : 'More'}
              </button>
            </div>
          </div>

          {/* Genre Chips — horizontal scroll */}
          <div ref={genreScrollRef} className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1 -mx-4 px-4 lg:-mx-12 lg:px-12">
            {GENRES.map(g => (
              <button
                key={g}
                onClick={() => { setGenre(g); setPage(1); }}
                className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest transition-all duration-200 border active:scale-95 ${
                  genre === g
                    ? 'bg-white text-black border-white shadow-lg shadow-white/10'
                    : 'bg-white/[0.04] text-gray-400 border-white/5 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {/* Extra Filters (year + rating dropdowns) */}
        {showFilters && (
          <div className="bg-[#121212] border border-white/10 rounded-2xl lg:rounded-3xl p-5 lg:p-8 mb-8 flex flex-wrap gap-4 items-end animate-in slide-in-from-top-4 duration-300">
            <div className="flex flex-col gap-2 flex-1 min-w-[140px]">
              <label className="text-gray-500 text-[10px] font-black uppercase tracking-widest pl-1">From Year</label>
              <select value={fromYear} onChange={e => { setFromYear(e.target.value); setPage(1); }} className={SELECT_CLS}>
                {YEARS.map(y => <option key={y} value={y}>{y === 'all' ? 'Any Year' : y}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-2 flex-1 min-w-[140px]">
              <label className="text-gray-500 text-[10px] font-black uppercase tracking-widest pl-1">To Year</label>
              <select value={toYear} onChange={e => { setToYear(e.target.value); setPage(1); }} className={SELECT_CLS}>
                {YEARS.map(y => <option key={y} value={y}>{y === 'all' ? 'Any Year' : y}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-2 flex-1 min-w-[140px]">
              <label className="text-gray-500 text-[10px] font-black uppercase tracking-widest pl-1">Min Rating</label>
              <select value={minRating} onChange={e => { setMinRating(e.target.value); setPage(1); }} className={SELECT_CLS}>
                {RATINGS.map(r => <option key={r} value={r}>{r === 'all' ? 'Any Rating' : `★ ${r}+`}</option>)}
              </select>
            </div>
            {hasFilters && (
              <button onClick={clearFilters} className="flex items-center gap-2 text-red-400 hover:text-red-300 font-bold text-sm transition px-4 py-2.5 rounded-xl hover:bg-red-400/5">
                <X size={14} /> Clear
              </button>
            )}
          </div>
        )}

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 lg:gap-6">
            {Array.from({ length: 18 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-[2/3] skeleton-shimmer rounded-2xl" />
                <div className="h-3.5 skeleton-shimmer rounded-full w-3/4" />
                <div className="h-3 skeleton-shimmer rounded-full w-1/2" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-40 bg-[#121212] rounded-[3rem] border border-white/5">
            <span className="text-gray-500 text-lg font-medium">No results found. Try adjusting your filters.</span>
          </div>
        ) : (
          <div
            ref={gridRef}
            key={`${sort}-${genre}-${fromYear}-${toYear}-${minRating}-${page}`}
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 lg:gap-6"
          >
            {items.map(m => (
              <div key={m.id} className="reveal-card">
                <MovieCard movie={m} onInfo={setSelectedMovie} />
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-6 mt-16">
            <button onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="w-12 h-12 rounded-full flex items-center justify-center bg-[#121212] border border-white/5 text-white disabled:opacity-20 hover:bg-white/5 transition-all">
              <ChevronLeft size={24} />
            </button>
            <div className="flex items-center gap-2">
              <span className="text-white font-black text-lg">{page}</span>
              <span className="text-gray-600 font-bold">/</span>
              <span className="text-gray-600 font-bold">{totalPages}</span>
            </div>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))}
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

export default Movies;
