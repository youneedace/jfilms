import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Play, ChevronLeft, ChevronRight, Info, Star, Pause, Volume2, VolumeX, Clock, Brush, X } from 'lucide-react';
import MovieCard from '../components/MovieCard';
import MovieModal from '../components/MovieModal';
import { useAuth } from '../context/AuthContext';

const CATEGORY_TABS = [
  { key: 'popularity', label: 'Popular' },
  { key: 'latest',     label: 'Latest' },
  { key: 'rated',      label: 'Best Rated' },
];

function TabSection({ title, tabs, activeTab, onTab, items, loading, onInfo, page, totalPages, onPageChange }) {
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
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 lg:gap-6 animate-pulse">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <div className="aspect-[2/3] bg-[#1a1a1a] rounded-2xl" />
              <div className="h-4 bg-[#1a1a1a] rounded-full w-2/3" />
              <div className="h-3 bg-[#1a1a1a] rounded-full w-1/3" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-[#121212] rounded-[2rem] border border-white/5">
          <span className="text-gray-500 text-sm font-medium">No results found for this category.</span>
        </div>
      ) : (
        <>
          <div key={activeTab} className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 lg:gap-6 tab-transition">
            {items.map(m => <MovieCard key={m.id} movie={m} onInfo={onInfo} isUpcoming={m.isReleased === false} />)}
          </div>

          {totalPages > 1 && onPageChange && (
            <div className="flex items-center justify-center gap-6 mt-12 animate-in fade-in duration-300">
              <button onClick={() => onPageChange(page - 1)}
                disabled={page === 1}
                className="w-10 h-10 rounded-full flex items-center justify-center bg-[#121212]/80 border border-white/5 text-white disabled:opacity-20 hover:bg-white/5 transition-all active:scale-95">
                <ChevronLeft size={20} />
              </button>
              <div className="flex items-center gap-2">
                <span className="text-white font-black text-sm">{page}</span>
                <span className="text-gray-600 font-bold text-xs">/</span>
                <span className="text-gray-600 font-bold text-xs">{totalPages}</span>
              </div>
              <button onClick={() => onPageChange(page + 1)}
                disabled={page === totalPages}
                className="w-10 h-10 rounded-full flex items-center justify-center bg-[#121212]/80 border border-white/5 text-white disabled:opacity-20 hover:bg-white/5 transition-all active:scale-95">
                <ChevronRight size={20} />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function AnimeContent() {
  const [anime, setAnime] = useState([]);
  const [donghua, setDonghua] = useState([]);

  // Pagination states
  const [animePage, setAnimePage] = useState(1);
  const [animeTotalPages, setAnimeTotalPages] = useState(500);
  const [donghuaPage, setDonghuaPage] = useState(1);
  const [donghuaTotalPages, setDonghuaTotalPages] = useState(500);

  const [animeTab, setAnimeTab] = useState('popularity');
  const [donghuaTab, setDonghuaTab] = useState('popularity');

  const [initialLoading, setInitialLoading] = useState(true);
  const [animeLoading, setAnimeLoading] = useState(false);
  const [donghuaLoading, setDonghuaLoading] = useState(false);

  const [heroItems, setHeroItems] = useState([]);
  const [heroIndex, setHeroIndex] = useState(0);
  const [selectedMovie, setSelectedMovie] = useState(null);

  // Continue Watching state and handlers
  const [continueWatching, setContinueWatching] = useState([]);
  const sliderRef = useRef(null);
  const { user, getToken } = useAuth();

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
      const localHistory = JSON.parse(localStorage.getItem('jflix_local_history') || '[]');
      const filtered = localHistory.filter(h => h.category !== 'anime');
      localStorage.setItem('jflix_local_history', JSON.stringify(filtered));
      setContinueWatching([]);
    } catch (e) {
      console.error(e);
    }
    if (!token) return;
    try {
      await fetch('/api/history/clear', {
        method: 'POST',
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ category: 'anime' })
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteHistoryItem = async (historyId) => {
    setContinueWatching(prev => prev.filter(h => h.id !== historyId));
    try {
      const localHistory = JSON.parse(localStorage.getItem('jflix_local_history') || '[]');
      const filtered = localHistory.filter(h => h.id !== historyId);
      localStorage.setItem('jflix_local_history', JSON.stringify(filtered));
    } catch (e) {
      console.error(e);
    }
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
    const token = getToken();
    let localHistory = [];
    try {
      localHistory = JSON.parse(localStorage.getItem('jflix_local_history') || '[]');
    } catch (e) {
      console.error(e);
    }

    const isAnime = (item) => item.category === 'anime';

    if (!token) {
      setContinueWatching(localHistory.filter(isAnime));
    } else {
      fetch('/api/history/continue', { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.json())
        .then(d => {
          if (d.success && d.items) {
            const dbItems = d.items || [];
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
            merged.sort((a, b) => b.timestamp - a.timestamp);
            setContinueWatching(merged.filter(isAnime).slice(0, 14));
          } else {
            setContinueWatching(localHistory.filter(isAnime));
          }
        })
        .catch(() => {
          setContinueWatching(localHistory.filter(isAnime));
        });
    }
  }, [user, getToken]);

  const [heroTrailerKey, setHeroTrailerKey] = useState(null);
  const [showHeroVideo, setShowHeroVideo] = useState(false);
  const [isHeroVideoMuted, setIsHeroVideoMuted] = useState(true);

  const heroIframeRef = useRef(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Fetch all categories in parallel on mount
  useEffect(() => {
    setInitialLoading(true);
    Promise.all([
      fetch('/api/asian?category=anime&sort=popularity&page=1').then(r => r.json()),
      fetch('/api/asian?category=donghua&sort=popularity&page=1').then(r => r.json())
    ])
    .then(([animeData, donghuaData]) => {
      const animeItems = animeData.success ? animeData.results : [];
      const donghuaItems = donghuaData.success ? donghuaData.results : [];
      
      setAnime(animeItems);
      setDonghua(donghuaItems);
      setAnimeTotalPages(animeData.totalPages || 500);
      setDonghuaTotalPages(donghuaData.totalPages || 500);
      
      // Interleave items from both categories to create a representative billboard/slideshow
      const merged = [];
      const maxLength = Math.max(animeItems.length, donghuaItems.length);
      for (let i = 0; i < maxLength; i++) {
        if (animeItems[i]) merged.push(animeItems[i]);
        if (donghuaItems[i]) merged.push(donghuaItems[i]);
        if (merged.length >= 7) break;
      }
      setHeroItems(merged.slice(0, 7));
    })
    .catch(console.error)
    .finally(() => setInitialLoading(false));
  }, []);

  const handleAnimeTab = (tab) => {
    setAnimeTab(tab);
    setAnimePage(1);
    setAnimeLoading(true);
    fetch(`/api/asian?category=anime&sort=${tab}&page=1`)
      .then(r => r.json())
      .then(d => { if (d.success) { setAnime(d.results || []); setAnimeTotalPages(d.totalPages || 500); } })
      .finally(() => setAnimeLoading(false));
  };

  const handleAnimePageChange = (newPage) => {
    setAnimePage(newPage);
    setAnimeLoading(true);
    fetch(`/api/asian?category=anime&sort=${animeTab}&page=${newPage}`)
      .then(r => r.json())
      .then(d => { if (d.success) { setAnime(d.results || []); setAnimeTotalPages(d.totalPages || 500); } })
      .finally(() => setAnimeLoading(false));
  };

  const handleDonghuaTab = (tab) => {
    setDonghuaTab(tab);
    setDonghuaPage(1);
    setDonghuaLoading(true);
    fetch(`/api/asian?category=donghua&sort=${tab}&page=1`)
      .then(r => r.json())
      .then(d => { if (d.success) { setDonghua(d.results || []); setDonghuaTotalPages(d.totalPages || 500); } })
      .finally(() => setDonghuaLoading(false));
  };

  const handleDonghuaPageChange = (newPage) => {
    setDonghuaPage(newPage);
    setDonghuaLoading(true);
    fetch(`/api/asian?category=donghua&sort=${donghuaTab}&page=${newPage}`)
      .then(r => r.json())
      .then(d => { if (d.success) { setDonghua(d.results || []); setDonghuaTotalPages(d.totalPages || 500); } })
      .finally(() => setDonghuaLoading(false));
  };

  const hero = heroItems[heroIndex];

  // Auto-rotate hero slideshow every 5 seconds (5000ms). Freeze when video trailer is active.
  useEffect(() => {
    if (!heroItems || heroItems.length <= 1) return;
    if (showHeroVideo) return;

    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroItems.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [heroIndex, heroItems.length, showHeroVideo]);

  // Handle hero background trailer search & playback delay
  useEffect(() => {
    if (!hero) return;
    setShowHeroVideo(false);
    setHeroTrailerKey(null);

    const isTV = document.body.classList.contains('tv-device');
    if (isTV) return;

    const videoDelay = setTimeout(() => {
      fetch(`/api/info/${hero.type}/${hero.id}`)
        .then(r => r.json())
        .then(d => {
          if (d.success && d.trailerKey) {
            setHeroTrailerKey(d.trailerKey);
            setShowHeroVideo(true);
          }
        })
        .catch(console.error);
    }, 2500);

    return () => clearTimeout(videoDelay);
  }, [heroIndex, hero?.id]);

  const watchLink = hero ? (hero.type === 'tv' ? `/watch/tv/${hero.id}/1/1` : `/watch/movie/${hero.id}`) : '';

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

      {/* Hero Slideshow Banner */}
      <section className="relative h-[70vh] lg:h-[80vh] -mx-4 lg:-mx-10 mb-10 lg:mb-16 overflow-hidden rounded-b-[2rem] lg:rounded-b-[3rem] group bg-[#0a0a0a]">
        {hero ? (
          <>
            {/* Backdrop image container */}
            <div key={`backdrop-${hero.id}`} className="absolute inset-0 animate-in fade-in duration-1000 ease-in-out pointer-events-none select-none">
              {showHeroVideo && heroTrailerKey && !isMobile ? (
                <div className="absolute inset-0 w-full h-full overflow-hidden animate-in fade-in duration-1000 pointer-events-none">
                  <iframe
                    ref={heroIframeRef}
                    src={`https://www.youtube.com/embed/${heroTrailerKey}?autoplay=1&mute=1&controls=0&loop=1&playlist=${heroTrailerKey}&rel=0&modestbranding=1&iv_load_policy=3&enablejsapi=1&showinfo=0&playsinline=1&disablekb=1&fs=0`}
                    title="Hero background trailer"
                    className="w-full h-full pointer-events-none object-cover scale-[1.35]"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  />
                </div>
              ) : (
                <img src={(hero.backdrop && !hero.backdrop.includes('placehold.co') ? hero.backdrop : hero.poster || '').replace(/\/w[0-9]+\//, '/w1280/')} alt={hero.title}
                  className="w-full h-full object-cover object-center scale-105 transition-transform duration-1000 group-hover:scale-100 pointer-events-none" />
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-black via-black/60 lg:via-black/40 to-transparent z-10 pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-transparent z-10 pointer-events-none" />
            </div>

            <div className="absolute inset-0 z-20">
              <div className="w-full max-w-[1600px] mx-auto px-6 lg:px-12 h-full relative">
                {/* Content text metadata container */}
                <div key={`content-${hero.id}`} className="absolute top-[12%] md:top-[18%] lg:top-[22%] lg:bottom-auto left-6 lg:left-12 max-w-2xl space-y-3.5 lg:space-y-6 animate-in fade-in slide-in-from-left-8 duration-700 z-20">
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
                    {hero.isReleased !== false ? (
                      <Link to={watchLink}
                        state={{ title: hero.title, year: hero.year, rating: hero.rating, poster: hero.poster, isReleased: true }}
                        className="flex items-center gap-2 bg-white hover:bg-white/95 text-black px-5 lg:px-8 py-2.5 lg:py-3.5 rounded-full font-black uppercase tracking-wider text-[10px] lg:text-sm transition-all transform hover:scale-[1.03] active:scale-95 shadow-[0_4px_20px_rgba(255,255,255,0.15)]">
                        <Play size={14} className="fill-black stroke-black" />
                        <span>Watch now</span>
                      </Link>
                    ) : (
                      <button 
                        onClick={() => setSelectedMovie(hero)}
                        className="flex items-center gap-2 bg-white hover:bg-white/95 text-black px-5 lg:px-8 py-2.5 lg:py-3.5 rounded-full font-black uppercase tracking-wider text-[10px] lg:text-sm transition-all transform hover:scale-[1.03] active:scale-95 shadow-[0_4px_20px_rgba(255,255,255,0.15)]">
                        <Play size={14} className="fill-black stroke-black animate-pulse" />
                        <span>Coming Soon</span>
                      </button>
                    )}
                    <button 
                      onClick={() => setSelectedMovie(hero)}
                      className="flex items-center gap-2 bg-white/[0.08] hover:bg-white/[0.12] text-white px-5 lg:px-8 py-2.5 lg:py-3.5 rounded-full font-black uppercase tracking-wider text-[10px] lg:text-sm transition-all transform hover:scale-[1.03] active:scale-95 border border-white/10 backdrop-blur-md">
                      <Info size={14} className="text-white" />
                      <span>Details</span>
                    </button>
                  </div>
                </div>

                {/* Sound and play controls */}
                {heroTrailerKey && !isMobile && (
                  <div className="absolute bottom-16 left-6 lg:bottom-28 lg:left-12 z-30 flex items-center gap-2">
                    <button 
                      onClick={() => {
                        const newMuted = !isHeroVideoMuted;
                        setIsHeroVideoMuted(newMuted);
                        if (heroIframeRef.current) {
                          try {
                            heroIframeRef.current.contentWindow.postMessage(
                              JSON.stringify({ event: 'command', func: newMuted ? 'mute' : 'unMute', args: [] }),
                              '*'
                            );
                          } catch {}
                        }
                      }}
                      className="w-9 h-9 flex items-center justify-center bg-black/50 hover:bg-black/70 text-white rounded-full border border-white/10 backdrop-blur-md transition-all active:scale-95 shadow-md"
                      title={isHeroVideoMuted ? "Unmute Trailer" : "Mute Trailer"}
                    >
                      {isHeroVideoMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                    </button>
                    <button 
                      onClick={() => setShowHeroVideo(!showHeroVideo)}
                      className="w-9 h-9 flex items-center justify-center bg-black/50 hover:bg-black/70 text-white rounded-full border border-white/10 backdrop-blur-md transition-all active:scale-95 shadow-md"
                      title={showHeroVideo ? "Pause Trailer" : "Play Trailer"}
                    >
                      {showHeroVideo ? <Pause size={14} /> : <Play size={14} className="fill-white" />}
                    </button>
                  </div>
                )}

                {/* Progress Indicators */}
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
                          className="absolute top-0 left-0 h-full bg-white rounded-full shadow-[0_0_8px_rgba(255,255,255,0.9)]"
                          style={{
                            animation: showHeroVideo ? 'none' : 'heroProgressBar 5s linear forwards',
                            width: showHeroVideo ? '100%' : undefined
                          }}
                        />
                      )}
                    </button>
                  ))}
                </div>

                {/* Desktop Thumbnails */}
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
              className="hidden lg:flex absolute left-8 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white/70 hover:text-white p-4 rounded-full transition-all border border-white/5 opacity-0 group-hover:opacity-100 backdrop-blur-md z-30">
              <ChevronLeft size={28} />
            </button>
            <button onClick={() => setHeroIndex((heroIndex + 1) % heroItems.length)}
              className="hidden lg:flex absolute right-8 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white/70 hover:text-white p-4 rounded-full transition-all border border-white/5 opacity-0 group-hover:opacity-100 backdrop-blur-md z-30">
              <ChevronRight size={28} />
            </button>
          </>
        ) : initialLoading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white" />
          </div>
        ) : null}
      </section>

      {/* Grid rows by Category */}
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
                  const minsWatched = item.progress > 0 ? Math.max(1, Math.round(item.progress / 60)) : 0;
                  const timeLabel = minsWatched > 0
                    ? `${minsWatched} min watched`
                    : 'Just started';
                  return (
                    <Link 
                      key={item.id}
                      to={item.content_type === 'tv' ? `/watch/tv/${item.content_id}/${item.season || 1}/${item.episode || 1}` : `/watch/movie/${item.content_id}`}
                      state={{ title: item.title, poster: item.poster, year: item.year, backdrop: item.backdrop, resumeProgress: item.progress }}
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
                      <div className="absolute top-4 left-4 bg-white/20 px-3.5 py-1.5 rounded-full border border-white/10">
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
                        className="absolute top-4 right-4 bg-black/60 hover:bg-black/85 text-white p-2 rounded-full border border-white/10 transition-all duration-300 active:scale-95 z-20 flex items-center justify-center"
                        title="Remove from history"
                      >
                        <X size={14} />
                      </button>

                      {/* Right play button */}
                      <div className="absolute bottom-6 right-6 bg-white/30 hover:bg-white/40 text-white p-3.5 rounded-full border border-white/20 transition-all duration-300 group-hover:scale-110 shadow-lg flex items-center justify-center">
                        <Play size={16} className="fill-white text-white translate-x-[1px]" />
                      </div>

                      {/* Info details */}
                      <div className="absolute bottom-6 left-6 right-16 z-10">
                        <h3 className="text-white text-base sm:text-lg font-black leading-tight truncate uppercase tracking-tight group-hover:text-white/85 transition-colors">{item.title}</h3>
                        <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest mt-1">
                          {item.content_type === 'tv' ? `S${item.season} E${item.episode} • ${timeLabel}` : timeLabel}
                        </p>
                      </div>

                      {/* Dynamic completion progress bar */}
                      {percent > 0 && (
                        <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-white/10 overflow-hidden z-10">
                          <div 
                            className="h-full rounded-r-full transition-all duration-1000 shadow-[0_0_10px_rgba(250,204,21,0.5)] bg-yellow-400" 
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>
        )}
        <TabSection 
          title="Japanese Anime" 
          tabs={CATEGORY_TABS} 
          activeTab={animeTab} 
          onTab={handleAnimeTab} 
          items={anime} 
          loading={initialLoading || animeLoading} 
          onInfo={setSelectedMovie} 
          page={animePage}
          totalPages={animeTotalPages}
          onPageChange={handleAnimePageChange}
        />

        <TabSection 
          title="Chinese Donghua" 
          tabs={CATEGORY_TABS} 
          activeTab={donghuaTab} 
          onTab={handleDonghuaTab} 
          items={donghua} 
          loading={initialLoading || donghuaLoading} 
          onInfo={setSelectedMovie} 
          page={donghuaPage}
          totalPages={donghuaTotalPages}
          onPageChange={handleDonghuaPageChange}
        />
      </div>

      {selectedMovie && <MovieModal movie={selectedMovie} onClose={() => setSelectedMovie(null)} />}
    </div>
  );
}

export default AnimeContent;
