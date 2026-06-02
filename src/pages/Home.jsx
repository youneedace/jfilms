import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Play, ChevronLeft, ChevronRight, Clock, Info, Star, Brush, X } from 'lucide-react';
import MovieCard from '../components/MovieCard';
import MovieModal from '../components/MovieModal';
import { useAuth } from '../context/AuthContext';

const formatTime = (secs) => {
  if (!secs) return '0:00';
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = Math.floor(secs % 60);
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m}:${s.toString().padStart(2, '0')}`;
};

const MOVIE_TABS = [
  { key: 'new',  label: 'Movies' },
  { key: 'p',   label: 'Popular' },
  { key: 'p7',  label: 'Popular 7 Days' },
];
const TV_TABS = [
  { key: 'new',  label: 'TV shows' },
  { key: 'p',   label: 'Popular' },
  { key: 'p7',  label: 'Popular 7 Days' },
];

const FEATURED_MOVIES = [
  {
    id: '1116201',
    title: 'Iron Lung',
    poster: 'https://image.tmdb.org/t/p/w1280/gqGQ0zADV5FIcgMWtWX8FcGQjFp.jpg',
    year: '2026',
    rating: '7.2',
    type: 'movie',
    isReleased: true,
    overview: 'In a post-apocalyptic future where an event known as "The Quiet Rapture" caused all known stars and habitable planets in the universe to disappear, a convict is sent to search an ocean of blood discovered on a desolate moon, using a small submarine nicknamed the "Iron Lung".'
  },
  {
    id: '1083381',
    title: 'Backrooms',
    poster: 'https://image.tmdb.org/t/p/w1280/rhGx6E3qRNMgj3i5su2oukNHwIQ.jpg',
    year: '2026',
    rating: '6.8',
    type: 'movie',
    isReleased: true,
    overview: 'A young filmmaker\'s lost footage from the Backrooms is uncovered, revealing the terrifying entity and shifting geometry of the liminal space.'
  },
  {
    id: '1339713',
    title: 'Obsession',
    poster: 'https://image.tmdb.org/t/p/w1280/6X4qFYBsG3bpWDG2XIKqr04kFJa.jpg',
    year: '2026',
    rating: '8.0',
    type: 'movie',
    isReleased: true,
    overview: 'A thrilling romantic drama where passion turns dangerous, uncovering dark secrets that threaten to consume everyone involved.'
  }
];

function TabSection({ title, tabs, activeTab, onTab, items, loading, onInfo }) {
  return (
    <section className="animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <h2 className="text-2xl font-bold text-white tracking-tight">{title}</h2>
        {tabs && (
          <div className="flex items-center gap-2 p-1 bg-[#1a1a1a] rounded-full overflow-x-auto scrollbar-hide max-w-full">
            {tabs.map(t => (
              <button key={t.key} onClick={() => onTab(t.key)}
                className={`whitespace-nowrap px-4 lg:px-6 py-2 rounded-full text-xs lg:text-sm font-bold transition-all duration-300 ${
                  activeTab === t.key 
                    ? 'bg-white text-black shadow-lg shadow-white/5' 
                    : 'text-gray-500 hover:text-white'
                }`}>
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>
      
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 lg:gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <div className="aspect-[2/3] bg-[#1a1a1a] rounded-2xl animate-pulse" />
              <div className="h-4 bg-[#1a1a1a] rounded-full w-2/3 animate-pulse" />
              <div className="h-3 bg-[#1a1a1a] rounded-full w-1/3 animate-pulse" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 lg:gap-6">
          {items.map(m => <MovieCard key={m.id} movie={m} onInfo={onInfo} isUpcoming={m.isReleased === false} />)}
        </div>
      )}
    </section>
  );
}

function Home() {
  const [movies, setMovies] = useState([]);
  const [tv, setTv] = useState([]);
  const [comingSoon, setComingSoon] = useState([]);
  const [movieTab, setMovieTab] = useState('new');
  const [tvTab, setTvTab] = useState('new');
  const [movieLoading, setMovieLoading] = useState(true);
  const [tvLoading, setTvLoading] = useState(true);
  const [comingSoonLoading, setComingSoonLoading] = useState(true);
  const [heroIndex, setHeroIndex] = useState(0);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [continueWatching, setContinueWatching] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const { user, getToken } = useAuth();

  const sliderRef = useRef(null);
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }));
    };
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  const scrollLeft = () => {
    if (sliderRef.current) {
      sliderRef.current.scrollBy({ left: -340, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (sliderRef.current) {
      sliderRef.current.scrollBy({ left: 340, behavior: 'smooth' });
    }
  };

  const handleClearHistory = async () => {
    const token = getToken();
    try {
      localStorage.removeItem('jflix_local_history');
      setContinueWatching([]);
    } catch (e) {
      console.error(e);
    }
    if (!token) return;
    try {
      await fetch('/api/history/clear', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteHistoryItem = async (historyId) => {
    // Delete from state immediately
    setContinueWatching(prev => prev.filter(h => h.id !== historyId));

    // Delete from LocalStorage
    try {
      const localHistory = JSON.parse(localStorage.getItem('jflix_local_history') || '[]');
      const filtered = localHistory.filter(h => h.id !== historyId);
      localStorage.setItem('jflix_local_history', JSON.stringify(filtered));
    } catch (e) {
      console.error(e);
    }

    // Delete from DB if logged in
    const token = getToken();
    if (!token) return;
    try {
      if (typeof historyId === 'number' || !String(historyId).startsWith('local-')) {
        await fetch('/api/history/delete', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: historyId })
        });
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    setMovieLoading(true);
    setTvLoading(true);
    setComingSoonLoading(true);
    fetch('/api/home')
      .then(r => r.json())
      .then(d => { 
        if (d.success) { 
          setMovies(d.movies || []); 
          setTv(d.tv || []); 
          setComingSoon(d.comingSoon || []);
        } 
      })
      .catch(console.error)
      .finally(() => { 
        setMovieLoading(false); 
        setTvLoading(false); 
        setComingSoonLoading(false);
      });
  }, []);

  useEffect(() => {
    const token = getToken();
    
    // Always load local storage history first as real-time/offline cache
    let localHistory = [];
    try {
      localHistory = JSON.parse(localStorage.getItem('jflix_local_history') || '[]');
    } catch (e) {
      console.error(e);
    }

    if (!token) {
      setContinueWatching(localHistory);
    } else {
      // Fetch DB and merge or prefer DB
      fetch('/api/history/continue', { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.json())
        .then(d => {
          if (d.success && d.items) {
            const dbItems = d.items || [];
            // Merge DB and localHistory, preferring DB entries but including local items that might be newer
            const merged = [...dbItems];
            localHistory.forEach(localItem => {
              const exists = merged.some(dbItem => 
                String(dbItem.content_id) === String(localItem.content_id) && 
                dbItem.content_type === localItem.content_type && 
                dbItem.season === localItem.season && 
                dbItem.episode === localItem.episode
              );
              if (!exists) {
                merged.push({
                  ...localItem,
                  id: localItem.id,
                });
              }
            });
            // Sort by timestamp desc
            merged.sort((a, b) => b.timestamp - a.timestamp);
            setContinueWatching(merged.slice(0, 14));
          } else {
            setContinueWatching(localHistory);
          }
        })
        .catch(() => {
          setContinueWatching(localHistory);
        });
    }

    if (token) {
      fetch('/api/watchlist', { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.json()).then(d => setWatchlist(d.items || [])).catch(() => {});
    }
  }, [user, getToken]);

  const handleMovieTab = (tab) => {
    setMovieTab(tab);
    setMovieLoading(true);
    fetch(`/api/movies?page=1&sort=${tab}`)
      .then(r => r.json())
      .then(d => { if (d.success) setMovies(d.results); })
      .finally(() => setMovieLoading(false));
  };

  const handleTvTab = (tab) => {
    setTvTab(tab);
    setTvLoading(true);
    fetch(`/api/tv?page=1&sort=${tab}`)
      .then(r => r.json())
      .then(d => { if (d.success) setTv(d.results); })
      .finally(() => setTvLoading(false));
  };

  const featuredIds = new Set(FEATURED_MOVIES.map(m => m.id));
  const uniqueMovies = movies.filter(m => !featuredIds.has(m.id));
  const heroItems = [...FEATURED_MOVIES, ...uniqueMovies.slice(0, 5)].slice(0, 7);
  const hero = heroItems[heroIndex];

  // Autoplay hero slideshow - rotates every 5 seconds
  useEffect(() => {
    if (!heroItems || heroItems.length <= 1) return;
    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroItems.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [heroIndex, heroItems.length]);

  return (
    <div className="min-h-screen pb-20 px-4 lg:px-10">
      <style>{`
        @keyframes heroProgressBar {
          from { width: 0%; }
          to { width: 100%; }
        }
        .scrollbar-none::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-none {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      {/* Hero Banner Section */}
      <section className="relative h-[70vh] lg:h-[80vh] -mx-4 lg:-mx-10 mb-10 lg:mb-16 overflow-hidden rounded-b-[2rem] lg:rounded-b-[3rem] group bg-[#0a0a0a]">
        {hero ? (
          <>
            {/* Backdrop image container with custom transition-key */}
            <div key={`backdrop-${hero.id}`} className="absolute inset-0 animate-in fade-in duration-1000 ease-in-out">
              <img src={hero.poster} alt={hero.title}
                className="w-full h-full object-cover object-center scale-105 transition-transform duration-1000 group-hover:scale-100" />
              <div className="absolute inset-0 bg-gradient-to-r from-black via-black/60 lg:via-black/40 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-transparent" />
            </div>

            <div className="absolute inset-0">
              <div className="w-full max-w-[1600px] mx-auto px-6 lg:px-12 h-full relative">
                {/* Content container - top-anchored on mobile with line-clamping and tight gaps to guarantee perfect fit */}
                <div key={`content-${hero.id}`} className="absolute top-[12%] md:top-[18%] lg:top-[22%] lg:bottom-auto left-6 lg:left-12 max-w-2xl space-y-3.5 lg:space-y-6 animate-in fade-in slide-in-from-left-8 duration-700">
                  <div className="space-y-2 lg:space-y-4">
                    <h1 className="text-3xl md:text-5xl lg:text-7xl font-black text-white tracking-tighter uppercase leading-[0.85] line-clamp-2">{hero.title}</h1>
                    <div className="flex items-center gap-2 text-white/75 font-bold text-[10px] lg:text-sm tracking-wider uppercase">
                      <span>{hero.type === 'movie' ? 'Movie' : 'TV Show'}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-white">
                        ★ {hero.rating}
                      </span>
                      <span>•</span>
                      <span>{hero.year}</span>
                    </div>
                  </div>
                  
                  <p className="text-white/60 text-xs md:text-sm lg:text-base leading-relaxed font-normal max-w-xl max-h-[85px] lg:max-h-none overflow-y-auto scrollbar-none pr-1 select-text">
                    {hero.overview || "Experience the latest entertainment on JFilms. Stream high-quality movies and TV shows for free, anytime, anywhere."}
                  </p>

                  <div className="flex items-center gap-3 lg:space-x-6">
                    <Link to={`/watch/movie/${hero.id}`}
                      state={{ title: hero.title, year: hero.year, rating: hero.rating, poster: hero.poster }}
                      className="flex items-center gap-2 bg-white hover:bg-white/95 text-black px-5 lg:px-8 py-2.5 lg:py-3.5 rounded-full font-black uppercase tracking-wider text-[10px] lg:text-sm transition-all transform hover:scale-[1.03] active:scale-95 shadow-[0_4px_20px_rgba(255,255,255,0.15)]">
                      <Play size={14} className="fill-black stroke-black" />
                      <span>Watch now</span>
                    </Link>
                    <button 
                      onClick={() => setSelectedMovie(hero)}
                      className="flex items-center gap-2 bg-white/[0.08] hover:bg-white/[0.12] text-white px-5 lg:px-8 py-2.5 lg:py-3.5 rounded-full font-black uppercase tracking-wider text-[10px] lg:text-sm transition-all transform hover:scale-[1.03] active:scale-95 border border-white/10 backdrop-blur-md">
                      <Info size={14} className="text-white" />
                      <span>Details</span>
                    </button>
                  </div>
                </div>

                {/* Progress Dots with active loading bar - bottom left */}
                <div className="absolute bottom-6 left-6 lg:bottom-12 lg:left-12 flex items-center space-x-2 z-20">
                  {heroItems.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setHeroIndex(i)}
                      className="relative h-1 rounded-full overflow-hidden transition-all duration-300 bg-white/20"
                      style={{ width: i === heroIndex ? '32px' : '6px' }}
                      aria-label={`Go to slide ${i + 1}`}
                    >
                      {i === heroIndex && (
                        <div 
                          className="absolute top-0 left-0 h-full bg-white rounded-full shadow-[0_0_8px_rgba(255,255,255,0.9)] animate-out"
                          style={{
                            animation: 'heroProgressBar 5s linear forwards'
                          }}
                        />
                      )}
                    </button>
                  ))}
                </div>

                {/* Desktop Thumbnails - bottom right */}
                <div className="hidden lg:flex items-end gap-4 absolute bottom-12 right-12 h-24 z-20">
                  {heroItems.map((item, i) => (
                    <button 
                      key={item.id}
                      onClick={() => setHeroIndex(i)}
                      className={`relative w-16 h-24 rounded-xl overflow-hidden flex-shrink-0 transition-all duration-500 border ${
                        i === heroIndex 
                          ? 'border-white scale-110 z-10 shadow-[0_0_20px_rgba(255,255,255,0.4)]' 
                          : 'border-white/10 opacity-40 hover:opacity-100 hover:scale-105 hover:border-white/30'
                      }`}
                    >
                      <img src={item.poster} className="w-full h-full object-cover object-center" alt="" />
                      <div className={`absolute inset-0 transition-opacity duration-500 ${i === heroIndex ? 'bg-white/5' : 'bg-black/20'}`} />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button onClick={() => setHeroIndex((heroIndex - 1 + heroItems.length) % heroItems.length)}
              className="hidden lg:flex absolute left-8 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white/70 hover:text-white p-4 rounded-full transition-all border border-white/5 opacity-0 group-hover:opacity-100 backdrop-blur-md">
              <ChevronLeft size={28} />
            </button>
            <button onClick={() => setHeroIndex((heroIndex + 1) % heroItems.length)}
              className="hidden lg:flex absolute right-8 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white/70 hover:text-white p-4 rounded-full transition-all border border-white/5 opacity-0 group-hover:opacity-100 backdrop-blur-md">
              <ChevronRight size={28} />
            </button>
          </>
        ) : movieLoading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white" />
          </div>
        ) : null}
      </section>

      <div className="max-w-[1600px] mx-auto space-y-16 lg:space-y-24">
        {/* Continue Watching Section */}
        {continueWatching.length > 0 && (
          <section className="animate-in slide-in-from-bottom-8 duration-700">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <h2 className="text-2xl font-black text-white uppercase tracking-tighter flex items-center gap-3">
                <Clock className="text-white" size={24} /> Continue Watching
              </h2>
              <div className="flex items-center gap-4 text-xs font-bold text-gray-500">
                <button 
                  onClick={handleClearHistory}
                  className="flex items-center gap-2 bg-[#1a1a1a] hover:bg-[#242424] text-white border border-white/10 px-5 py-2.5 rounded-full transition-all duration-300 active:scale-95 shadow-md font-bold uppercase tracking-wider text-xs"
                >
                  <Brush size={14} className="text-white" /> Clear All History
                </button>
                <span>Local: {currentTime}</span>
              </div>
            </div>

            <div className="relative group/slider">
              {/* Left Arrow Button */}
              <button 
                onClick={scrollLeft}
                className="absolute -left-4 lg:-left-6 top-1/2 -translate-y-1/2 z-30 bg-black/60 hover:bg-black/80 text-white p-3 rounded-full border border-white/10 backdrop-blur-md opacity-0 group-hover/slider:opacity-100 transition-all duration-300 shadow-lg active:scale-95 flex items-center justify-center"
                title="Scroll Left"
              >
                <ChevronLeft size={20} />
              </button>

              {/* Right Arrow Button */}
              <button 
                onClick={scrollRight}
                className="absolute -right-4 lg:-right-6 top-1/2 -translate-y-1/2 z-30 bg-black/60 hover:bg-black/80 text-white p-3 rounded-full border border-white/10 backdrop-blur-md opacity-0 group-hover/slider:opacity-100 transition-all duration-300 shadow-lg active:scale-95 flex items-center justify-center"
                title="Scroll Right"
              >
                <ChevronRight size={20} />
              </button>

              {/* Carousel Track */}
              <div 
                ref={sliderRef}
                className="flex gap-6 overflow-x-auto scroll-smooth scrollbar-none pb-4"
              >
                {continueWatching.map(item => {
                  const percent = item.duration > 0 ? Math.min((item.progress / item.duration) * 100, 100) : 0;
                  const minsWatched = Math.round(item.progress / 60);
                  return (
                    <Link 
                      key={`${item.content_type}-${item.content_id}`}
                      to={item.content_type === 'tv' ? `/watch/tv/${item.content_id}/${item.season || 1}/${item.episode || 1}` : `/watch/movie/${item.content_id}`}
                      state={{ title: item.title, poster: item.poster, year: item.year, backdrop: item.backdrop }}
                      className="relative aspect-video w-[280px] sm:w-[320px] rounded-[1.5rem] overflow-hidden bg-[#121212] border border-white/5 flex-shrink-0 group hover:border-white/20 transition-all duration-300 shadow-lg"
                    >
                      {/* Backdrop image */}
                      <img 
                        src={item.backdrop || item.poster} 
                        alt={item.title} 
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-60" 
                      />
                      {/* Gradient Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />

                      {/* Top-Left Badge */}
                      <div className="absolute top-4 left-4 bg-white/10 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/10">
                        <span className="text-white text-[10px] font-black uppercase tracking-widest">
                          {item.content_type === 'movie' ? 'Movie' : `S${item.season} E${item.episode}`}
                        </span>
                      </div>

                      {/* Top-Right Remove/Delete Button */}
                      <button 
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleDeleteHistoryItem(item.id);
                        }}
                        className="absolute top-4 right-4 bg-white/10 hover:bg-white/25 backdrop-blur-md text-white p-2 rounded-full border border-white/10 transition-all duration-300 active:scale-95 z-20 flex items-center justify-center"
                        title="Remove from history"
                      >
                        <X size={14} />
                      </button>

                      {/* Right play button */}
                      <div className="absolute bottom-12 right-6 bg-white/20 backdrop-blur-md hover:bg-white/30 text-white p-3.5 rounded-full border border-white/20 transition-all duration-300 group-hover:scale-110 shadow-lg flex items-center justify-center">
                        <Play size={16} className="fill-white text-white translate-x-[1px]" />
                      </div>

                      {/* Info details above progress bar */}
                      <div className="absolute bottom-14 left-6 right-16">
                        <h3 className="text-white text-base sm:text-lg font-black leading-tight truncate uppercase tracking-tight group-hover:text-white/85 transition-colors">{item.title}</h3>
                        <p className="text-gray-400 text-[11px] sm:text-xs font-bold truncate mt-0.5 tracking-tight">
                          {item.content_type === 'movie' ? 'Continue from where you left off' : `S${item.season} E${item.episode} • Continue watching`}
                        </p>
                      </div>

                      {/* Progress Bar */}
                      <div className="absolute bottom-10 left-6 right-6">
                        <div className="h-1 bg-white/20 rounded-full overflow-hidden">
                          <div className="h-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.6)]" style={{ width: `${percent}%` }} />
                        </div>
                      </div>

                      {/* Lower Statistics */}
                      <div className="absolute bottom-4 left-6 right-6 flex items-center justify-between text-[11px] text-gray-400 font-bold tracking-tight">
                        <span>{Math.round(percent)}% completed</span>
                        <span>{minsWatched} min watched</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Categories / Tabs Sections */}
        <TabSection 
          title="Movies" 
          tabs={MOVIE_TABS} 
          activeTab={movieTab} 
          onTab={handleMovieTab} 
          items={movies} 
          loading={movieLoading} 
          onInfo={setSelectedMovie} 
        />

        {comingSoon.length > 0 && (
          <TabSection 
            title="Coming Soon" 
            items={comingSoon} 
            loading={comingSoonLoading} 
            onInfo={setSelectedMovie} 
          />
        )}
        
        <TabSection 
          title="TV Shows" 
          tabs={TV_TABS} 
          activeTab={tvTab} 
          onTab={handleTvTab} 
          items={tv} 
          loading={tvLoading} 
          onInfo={setSelectedMovie} 
        />
      </div>

      {selectedMovie && <MovieModal movie={selectedMovie} onClose={() => setSelectedMovie(null)} />}
    </div>
  );
}

export default Home;
