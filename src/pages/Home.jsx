import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Play, ChevronLeft, ChevronRight } from 'lucide-react';
import MovieCard from '../components/MovieCard';
import MovieModal from '../components/MovieModal';

const MOVIE_TABS = [
  { key: 'new',  label: 'Newly Added' },
  { key: 'p',   label: 'Popular' },
  { key: 'p7',  label: 'Popular 7 Days' },
  { key: 'd',   label: 'Daily Top' },
  { key: 'r',   label: 'Recently Added' },
];
const TV_TABS = [
  { key: 'new',  label: 'Newly Added' },
  { key: 'p',   label: 'Popular' },
  { key: 'p7',  label: 'Popular 7 Days' },
  { key: 'd',   label: 'Daily Top' },
  { key: 'r',   label: 'Recently Added' },
];

function TabSection({ title, tabs, activeTab, onTab, items, loading, onInfo }) {
  return (
    <section>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-5">
        <h2 className="text-xl font-bold text-white border-l-4 border-primary pl-3 flex-shrink-0">{title}</h2>
        <div className="flex gap-2 flex-wrap">
          {tabs.map(t => (
            <button key={t.key} onClick={() => onTab(t.key)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition ${activeTab === t.key ? 'bg-primary text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, i) => <div key={i} className="aspect-[2/3] bg-gray-800 rounded-lg animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {items.map(m => <MovieCard key={m.id} movie={m} onInfo={onInfo} />)}
        </div>
      )}
    </section>
  );
}

function Home() {
  const [movies, setMovies] = useState([]);
  const [tv, setTv] = useState([]);
  const [movieTab, setMovieTab] = useState('new');
  const [tvTab, setTvTab] = useState('new');
  const [movieLoading, setMovieLoading] = useState(true);
  const [tvLoading, setTvLoading] = useState(true);
  const [heroIndex, setHeroIndex] = useState(0);
  const [selectedMovie, setSelectedMovie] = useState(null);

  const fetchMovies = useCallback((tab) => {
    setMovieLoading(true);
    fetch(`/api/home?movieTab=${tab}&tvTab=skip`)
      .then(r => r.json())
      .then(d => { if (d.success) setMovies(d.movies); })
      .catch(console.error)
      .finally(() => setMovieLoading(false));
  }, []);

  const fetchTv = useCallback((tab) => {
    setTvLoading(true);
    fetch(`/api/home?movieTab=skip&tvTab=${tab}`)
      .then(r => r.json())
      .then(d => { if (d.success) setTv(d.tv); })
      .catch(console.error)
      .finally(() => setTvLoading(false));
  }, []);

  useEffect(() => {
    // Load both on mount
    setMovieLoading(true);
    setTvLoading(true);
    fetch('/api/home?movieTab=new&tvTab=new')
      .then(r => r.json())
      .then(d => { if (d.success) { setMovies(d.movies); setTv(d.tv); } })
      .catch(console.error)
      .finally(() => { setMovieLoading(false); setTvLoading(false); });
  }, []);

  const handleMovieTab = (tab) => { setMovieTab(tab); fetchMovies(tab); };
  const handleTvTab = (tab) => { setTvTab(tab); fetchTv(tab); };

  const heroItems = movies.slice(0, 6);
  const hero = heroItems[heroIndex];

  return (
    <div className="min-h-screen">
      {/* Trust bar */}
      <div className="bg-primary/10 border-b border-primary/20 text-center py-2 px-4">
        <span className="text-primary text-sm font-semibold tracking-wide">
          ✓ No Ads &nbsp;·&nbsp; ✓ No Virus &nbsp;·&nbsp; ✓ New Movies &amp; Shows Added Every Hour
        </span>
      </div>

      {/* Hero Banner */}
      <div className="relative h-[480px] md:h-[540px] overflow-hidden bg-gray-900">
        {hero ? (
          <>
            <img src={hero.poster} alt={hero.title}
              className="w-full h-full object-cover object-top blur-sm scale-105 opacity-40" />
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-dark via-transparent to-transparent" />
            <div className="absolute inset-0 flex items-center">
              <div className="max-w-7xl mx-auto px-6 w-full flex items-center gap-10">
                <img src={hero.poster} alt={hero.title}
                  className="hidden md:block w-40 rounded-xl shadow-2xl flex-shrink-0 border border-gray-700" />
                <div className="max-w-xl">
                  <span className="text-primary text-xs font-bold uppercase tracking-widest mb-2 block">Newly Added</span>
                  <h1 className="text-4xl md:text-5xl font-bold text-white mb-3 leading-tight">{hero.title}</h1>
                  <div className="flex items-center space-x-3 mb-5">
                    {hero.rating > 0 && <span className="text-yellow-400 text-sm font-semibold">★ {hero.rating}</span>}
                    {hero.year && <span className="text-gray-400 text-sm">{hero.year}</span>}
                  </div>
                  <Link to={`/watch/movie/${hero.id}`}
                    state={{ title: hero.title, year: hero.year, rating: hero.rating, poster: hero.poster }}
                    className="inline-flex items-center space-x-2 bg-primary hover:bg-teal-600 text-white px-7 py-3 rounded-lg font-semibold transition">
                    <Play size={18} className="fill-white" /><span>Watch Now</span>
                  </Link>
                </div>
              </div>
            </div>
            <button onClick={() => setHeroIndex((heroIndex - 1 + heroItems.length) % heroItems.length)}
              className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/70 text-white p-2 rounded-full transition">
              <ChevronLeft size={24} />
            </button>
            <button onClick={() => setHeroIndex((heroIndex + 1) % heroItems.length)}
              className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/70 text-white p-2 rounded-full transition">
              <ChevronRight size={24} />
            </button>
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
              {heroItems.map((_, i) => (
                <button key={i} onClick={() => setHeroIndex(i)}
                  className={`h-1.5 rounded-full transition-all ${i === heroIndex ? 'w-6 bg-primary' : 'w-1.5 bg-gray-600'}`} />
              ))}
            </div>
          </>
        ) : movieLoading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary" />
          </div>
        ) : null}
      </div>

      <div className="max-w-7xl mx-auto px-4 py-10 space-y-14">
        <TabSection title="Movies" tabs={MOVIE_TABS} activeTab={movieTab} onTab={handleMovieTab} items={movies} loading={movieLoading} onInfo={setSelectedMovie} />
        <TabSection title="TV Shows" tabs={TV_TABS} activeTab={tvTab} onTab={handleTvTab} items={tv} loading={tvLoading} onInfo={setSelectedMovie} />
      </div>
      {selectedMovie && <MovieModal movie={selectedMovie} onClose={() => setSelectedMovie(null)} />}
    </div>
  );
}

export default Home;
