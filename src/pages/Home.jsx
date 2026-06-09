import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Play, ChevronLeft, ChevronRight, Clock, Info, Star, Brush, X, Pause, Volume2, VolumeX } from 'lucide-react';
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

// Scroll-reveal hook for lazy-loaded element entry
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

function TabSection({ title, tabs, activeTab, onTab, items, loading, onInfo, page, totalPages, onPageChange }) {
  const gridRef = useReveal([items, loading]);
  return (
    <section className="animate-in fade-in duration-700 content-visibility-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <h2 className="text-2xl font-black text-white tracking-tight uppercase border-l-4 border-[#f5c518] pl-3.5 flex items-center gap-2 select-none">{title}</h2>
        {tabs && (
          <div className="flex items-center gap-2 p-1 rounded-full overflow-x-auto scrollbar-hide max-w-full glass-panel">
            {tabs.map(t => (
              <button key={t.key} onClick={() => onTab(t.key)}
                className={`whitespace-nowrap px-4 lg:px-6 py-2 rounded-full text-xs lg:text-sm transition-all duration-300 ${
                  activeTab === t.key 
                    ? 'bg-[#f5c518] text-black font-black shadow-[0_2px_12px_rgba(245,197,24,0.3)]' 
                    : 'text-white/50 hover:text-white font-bold'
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
              <div className="aspect-[2/3] skeleton-shimmer rounded-2xl" />
              <div className="h-4 skeleton-shimmer rounded-full w-2/3" />
              <div className="h-3 skeleton-shimmer rounded-full w-1/3" />
            </div>
          ))}
        </div>
      ) : (
        <>
          <div ref={gridRef} key={activeTab} className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 lg:gap-6 tab-transition">
            {items.map(m => (
              <div key={m.id} className="reveal-card">
                <MovieCard movie={m} onInfo={onInfo} isUpcoming={m.isReleased === false} />
              </div>
            ))}
          </div>

          {totalPages > 1 && onPageChange && (
            <div className="flex items-center justify-center gap-6 mt-12 animate-in fade-in duration-300">
              <button onClick={() => onPageChange(page - 1)}
                disabled={page === 1}
                className="w-10 h-10 rounded-full flex items-center justify-center glass-button text-white disabled:opacity-20 hover:bg-white/5 transition-all active:scale-95 shadow-lg">
                <ChevronLeft size={20} />
              </button>
              <div className="flex items-center gap-2">
                <span className="text-white font-black text-sm">{page}</span>
                <span className="text-white/20 font-bold text-xs">/</span>
                <span className="text-white/30 font-bold text-xs">{totalPages}</span>
              </div>
              <button onClick={() => onPageChange(page + 1)}
                disabled={page === totalPages}
                className="w-10 h-10 rounded-full flex items-center justify-center glass-button text-white disabled:opacity-20 hover:bg-white/5 transition-all active:scale-95 shadow-lg">
                <ChevronRight size={20} />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function Home() {
  const [movies, setMovies] = useState([]);
  const [tv, setTv] = useState([]);
  const [comingSoon, setComingSoon] = useState([]);
  const [animeShows, setAnimeShows] = useState([]);
  const [movieTab, setMovieTab] = useState('new');
  const [tvTab, setTvTab] = useState('new');
  const [movieLoading, setMovieLoading] = useState(true);
  const [tvLoading, setTvLoading] = useState(true);
  const [comingSoonLoading, setComingSoonLoading] = useState(true);
  const [animeLoading, setAnimeLoading] = useState(true);
  const [heroIndex, setHeroIndex] = useState(0);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [continueWatching, setContinueWatching] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  
  // Pagination states
  const [moviePage, setMoviePage] = useState(1);
  const [movieTotalPages, setMovieTotalPages] = useState(500);
  const [tvPage, setTvPage] = useState(1);
  const [tvTotalPages, setTvTotalPages] = useState(500);

  const { user, getToken } = useAuth();
  const [heroTrailerKey, setHeroTrailerKey] = useState(null);
  const [showHeroVideo, setShowHeroVideo] = useState(false);
  const [isHeroVideoMuted, setIsHeroVideoMuted] = useState(true);
  const [isTrailerReady, setIsTrailerReady] = useState(false);

  const sliderRef = useRef(null);
  const animeSliderRef = useRef(null);
  const continueWatchingRef = useReveal([continueWatching]);
  const animeRevealRef = useReveal([animeShows, animeLoading]);
  const heroIframeRef = useRef(null);
  const heroRef = useRef(null);
  const [isHeroIntersecting, setIsHeroIntersecting] = useState(true);
  const [currentTime, setCurrentTime] = useState('');
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' ? window.innerWidth < 768 : false);

  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsHeroIntersecting(entry.isIntersecting);
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Load YouTube Iframe API script on mount
  useEffect(() => {
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
    }
  }, []);

  // Monitor YouTube Video state changes and trigger isTrailerReady on actual playback start
  useEffect(() => {
    if (!heroTrailerKey || !heroIframeRef.current) return;
    let player;
    let fadeTimeout;

    const initPlayer = () => {
      player = new window.YT.Player(heroIframeRef.current, {
        events: {
          onStateChange: (event) => {
            // event.data === 1 corresponds to playing state
            if (event.data === 1) {
              if (fadeTimeout) clearTimeout(fadeTimeout);
              // Wait 3.5 seconds of active playback in background before showing
              fadeTimeout = setTimeout(() => {
                setIsTrailerReady(true);
              }, 3500);
            } else {
              // If video pauses or buffers, clear timeout and reset ready state
              if (fadeTimeout) {
                clearTimeout(fadeTimeout);
                setIsTrailerReady(false);
              }
            }
          }
        }
      });
    };

    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (prevCallback) prevCallback();
        initPlayer();
      };
    }

    return () => {
      if (fadeTimeout) clearTimeout(fadeTimeout);
      if (player && player.destroy) {
        try {
          player.destroy();
        } catch (e) {}
      }
    };
  }, [heroTrailerKey]);

  const scrollAnimeLeft = () => {
    if (animeSliderRef.current) {
      animeSliderRef.current.scrollBy({ left: -500, behavior: 'smooth' });
    }
  };

  const scrollAnimeRight = () => {
    if (animeSliderRef.current) {
      animeSliderRef.current.scrollBy({ left: 500, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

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
      const localHistory = JSON.parse(localStorage.getItem('jflix_local_history') || '[]');
      const filtered = localHistory.filter(h => h.category && h.category !== 'general');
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
        body: JSON.stringify({ category: 'general' })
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
    setAnimeLoading(true);
    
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

    fetch('/api/asian?category=anime&sort=popularity')
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          setAnimeShows(d.results || []);
        }
      })
      .catch(console.error)
      .finally(() => setAnimeLoading(false));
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

    const isGeneral = (item) => !item.category || item.category === 'general';

    if (!token) {
      setContinueWatching(localHistory.filter(isGeneral));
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
            setContinueWatching(merged.filter(isGeneral).slice(0, 14));
          } else {
            setContinueWatching(localHistory.filter(isGeneral));
          }
        })
        .catch(() => {
          setContinueWatching(localHistory.filter(isGeneral));
        });
    }

    if (token) {
      fetch('/api/watchlist', { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.json()).then(d => setWatchlist(d.items || [])).catch(() => {});
    }
  }, [user, getToken]);

  const handleMovieTab = (tab) => {
    setMovieTab(tab);
    setMoviePage(1);
    setMovieLoading(true);
    fetch(`/api/movies?page=1&sort=${tab}`)
      .then(r => r.json())
      .then(d => { if (d.success) { setMovies(d.results || []); setMovieTotalPages(d.totalPages || 500); } })
      .catch(() => {})
      .finally(() => setMovieLoading(false));
  };

  const handleMoviePageChange = (newPage) => {
    setMoviePage(newPage);
    setMovieLoading(true);
    fetch(`/api/movies?page=${newPage}&sort=${movieTab}`)
      .then(r => r.json())
      .then(d => { if (d.success) { setMovies(d.results || []); setMovieTotalPages(d.totalPages || 500); } })
      .catch(() => {})
      .finally(() => setMovieLoading(false));
  };

  const handleTvTab = (tab) => {
    setTvTab(tab);
    setTvPage(1);
    setTvLoading(true);
    fetch(`/api/tv?page=1&sort=${tab}`)
      .then(r => r.json())
      .then(d => { if (d.success) { setTv(d.results || []); setTvTotalPages(d.totalPages || 500); } })
      .catch(() => {})
      .finally(() => setTvLoading(false));
  };

  const handleTvPageChange = (newPage) => {
    setTvPage(newPage);
    setTvLoading(true);
    fetch(`/api/tv?page=${newPage}&sort=${tvTab}`)
      .then(r => r.json())
      .then(d => { if (d.success) { setTv(d.results || []); setTvTotalPages(d.totalPages || 500); } })
      .catch(() => {})
      .finally(() => setTvLoading(false));
  };

  const featuredIds = new Set(FEATURED_MOVIES.map(m => m.id));
  const uniqueMovies = movies.filter(m => !featuredIds.has(m.id));
  const heroItems = [...FEATURED_MOVIES, ...uniqueMovies.slice(0, 5)].slice(0, 7);
  const hero = heroItems[heroIndex];

  // Autoplay hero slideshow - rotates every 15 seconds, freezes during active video trailers
  useEffect(() => {
    if (!heroItems || heroItems.length <= 1) return;
    if (showHeroVideo) return; // Freeze slideshow rotation completely while background video is active

    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroItems.length);
    }, isMobile ? 5000 : 15000);
    return () => clearInterval(timer);
  }, [heroIndex, heroItems.length, showHeroVideo, isMobile]);

  // Handle Hero background trailer lookups & transitions
  useEffect(() => {
    if (!hero) return;
    setShowHeroVideo(false);
    setIsTrailerReady(false);
    setHeroTrailerKey(null);

    const isTV = document.body.classList.contains('tv-device');
    if (isTV || isMobile) return; // Skip trailer on TV and mobile to keep slideshow running

    const videoDelay = setTimeout(() => {
      fetch(`/api/info/${hero.type}/${hero.id}`)
        .then(r => r.json())
        .then(d => {
          if (d.success && d.trailerKey) {
            setHeroTrailerKey(d.trailerKey);
            setShowHeroVideo(true);
          }
        })
        .catch(() => {});
    }, 2500);

    return () => clearTimeout(videoDelay);
  }, [heroIndex, hero?.id]);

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
      <section ref={heroRef} className="relative h-[70vh] lg:h-[80vh] -mx-4 lg:-mx-10 mb-10 lg:mb-16 overflow-hidden rounded-b-[2rem] lg:rounded-b-[3rem] group bg-[#0a0a0a]">
        {hero ? (
          <>
            {/* Backdrop image container with custom transition-key */}
            <div key={`backdrop-${hero.id}`} className="absolute inset-0 animate-in fade-in duration-1000 ease-in-out pointer-events-none select-none">
              {/* Cover image always rendered as base layer */}
              <img src={(hero.backdrop && !hero.backdrop.includes('placehold.co') ? hero.backdrop : hero.poster || '').replace(/\/w[0-9]+\//, '/w1280/')} alt={hero.title}
                className="hero-cover-image w-full h-full object-cover object-center scale-105 transition-transform duration-1000 group-hover:scale-100 pointer-events-none" />

              {/* YouTube video container fades in on top once ready */}
              {showHeroVideo && heroTrailerKey && !isMobile && isHeroIntersecting && (
                <div className={`hero-video-container absolute inset-0 w-full h-full overflow-hidden pointer-events-none transition-opacity duration-[3000ms] ease-in-out ${isTrailerReady ? 'opacity-100' : 'opacity-0'}`}>
                  <iframe
                    ref={heroIframeRef}
                    src={`https://www.youtube.com/embed/${heroTrailerKey}?autoplay=1&mute=1&controls=0&loop=1&playlist=${heroTrailerKey}&rel=0&modestbranding=1&iv_load_policy=3&enablejsapi=1&showinfo=0&playsinline=1&disablekb=1&fs=0`}
                    title="Hero background trailer"
                    className="w-full h-full pointer-events-none object-cover scale-[1.35]"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-black via-black/60 lg:via-black/40 to-transparent z-10 pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-transparent z-10 pointer-events-none" />
            </div>

            <div className="absolute inset-0 z-20">
              <div className="w-full max-w-[1600px] mx-auto px-6 lg:px-12 h-full relative">
                {/* Content container - top-anchored on mobile with line-clamping and tight gaps to guarantee perfect fit */}
                <div key={`content-${hero.id}`} className="absolute top-[12%] md:top-[18%] lg:top-[22%] lg:bottom-auto left-4 md:left-6 lg:left-12 max-w-lg lg:max-w-2xl p-5 md:p-6 lg:p-8 rounded-[1.5rem] lg:rounded-[2rem] glass-panel space-y-3 lg:space-y-6 animate-in fade-in slide-in-from-left-8 duration-700 z-20">
                  <div className="space-y-2 lg:space-y-4">
                    <h1 className="text-2xl md:text-5xl lg:text-7xl font-black text-white tracking-tighter uppercase leading-[0.85] line-clamp-2">{hero.title}</h1>
                    <div className="flex items-center gap-2 text-white/75 font-bold text-[10px] lg:text-sm tracking-wider uppercase">
                      <span>{hero.type === 'movie' ? 'Movie' : 'TV Show'}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-[#f5c518] font-black">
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
                      <Link to={`/watch/movie/${hero.id}`}
                        state={{ title: hero.title, year: hero.year, rating: hero.rating, poster: hero.poster, isReleased: true }}
                        className="flex items-center gap-2 bg-[#f5c518] hover:bg-[#f5c518]/95 text-black px-5 lg:px-8 py-2.5 lg:py-3.5 rounded-full font-black uppercase tracking-wider text-[10px] lg:text-sm transition-all transform hover:scale-[1.03] active:scale-95 shadow-[0_4px_20px_rgba(245,197,24,0.3)]">
                        <Play size={14} className="fill-black stroke-black" />
                        <span>Watch now</span>
                      </Link>
                    ) : (
                      <button 
                        onClick={() => setSelectedMovie(hero)}
                        className="flex items-center gap-2 bg-[#f5c518] hover:bg-[#f5c518]/95 text-black px-5 lg:px-8 py-2.5 lg:py-3.5 rounded-full font-black uppercase tracking-wider text-[10px] lg:text-sm transition-all transform hover:scale-[1.03] active:scale-95 shadow-[0_4px_20px_rgba(245,197,24,0.3)]">
                        <Play size={14} className="fill-black stroke-black animate-pulse" />
                        <span>Coming Soon</span>
                      </button>
                    )}
                    <button 
                      onClick={() => setSelectedMovie(hero)}
                      className="flex items-center gap-2 glass-button text-white hover:bg-white/10 hover:border-white/25 px-5 lg:px-8 py-2.5 lg:py-3.5 rounded-full font-black uppercase tracking-wider text-[10px] lg:text-sm transition-all transform hover:scale-[1.03] active:scale-95">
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
                          className="absolute top-0 left-0 h-full bg-[#f5c518] rounded-full shadow-[0_0_8px_rgba(245,197,24,0.9)] animate-out"
                          style={{
                            animation: showHeroVideo ? 'none' : `heroProgressBar ${isMobile ? '5' : '15'}s linear forwards`,
                            width: showHeroVideo ? '100%' : undefined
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
                          ? 'border-[#f5c518] scale-110 z-10 shadow-[0_0_20px_rgba(245,197,24,0.35)]' 
                          : 'border-white/10 opacity-40 hover:opacity-100 hover:scale-105 hover:border-white/30'
                      }`}
                    >
                      <img src={item.poster} className="w-full h-full object-cover object-center" alt="" loading="lazy" decoding="async" />
                      <div className={`absolute inset-0 transition-opacity duration-500 ${i === heroIndex ? 'bg-white/5' : 'bg-black/20'}`} />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button onClick={() => setHeroIndex((heroIndex - 1 + heroItems.length) % heroItems.length)}
              className="flex absolute left-3 lg:left-8 top-1/2 -translate-y-1/2 glass-button text-white/70 hover:text-white p-2.5 lg:p-4 rounded-full transition-all opacity-60 lg:opacity-0 group-hover:opacity-100 active:scale-95">
              <ChevronLeft size={20} className="lg:hidden" />
              <ChevronLeft size={28} className="hidden lg:block" />
            </button>
            <button onClick={() => setHeroIndex((heroIndex + 1) % heroItems.length)}
              className="flex absolute right-3 lg:right-8 top-1/2 -translate-y-1/2 glass-button text-white/70 hover:text-white p-2.5 lg:p-4 rounded-full transition-all opacity-60 lg:opacity-0 group-hover:opacity-100 active:scale-95">
              <ChevronRight size={20} className="lg:hidden" />
              <ChevronRight size={28} className="hidden lg:block" />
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
                ref={(el) => {
                  sliderRef.current = el;
                  continueWatchingRef.current = el;
                }}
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
                      key={`${item.content_type}-${item.content_id}`}
                      to={item.content_type === 'tv' ? `/watch/tv/${item.content_id}/${item.season || 1}/${item.episode || 1}` : `/watch/movie/${item.content_id}`}
                      state={{ title: item.title, poster: item.poster, year: item.year, backdrop: item.backdrop, resumeProgress: item.progress }}
                      className="reveal-card relative aspect-video w-[280px] sm:w-[320px] rounded-[1.5rem] overflow-hidden bg-[#121212] border border-white/5 flex-shrink-0 group hover:border-white/20 transition-all duration-300 shadow-lg"
                    >
                      {/* Backdrop image */}
                      <img 
                        src={item.backdrop || item.poster} 
                        alt={item.title} 
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-60" 
                        loading="lazy"
                        decoding="async"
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

        {/* Categories / Tabs Sections */}
        <TabSection 
          title="Movies" 
          tabs={MOVIE_TABS} 
          activeTab={movieTab} 
          onTab={handleMovieTab} 
          items={movies} 
          loading={movieLoading} 
          onInfo={setSelectedMovie} 
          page={moviePage}
          totalPages={movieTotalPages}
          onPageChange={handleMoviePageChange}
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
          page={tvPage}
          totalPages={tvTotalPages}
          onPageChange={handleTvPageChange}
        />

        {/* Anime Shows Slider Section */}
        <section className="animate-in fade-in duration-700">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <h2 className="text-2xl font-black text-white uppercase tracking-tighter border-l-4 border-[#f5c518] pl-3.5 flex items-center gap-2 select-none">
              Anime Shows
            </h2>
          </div>

          {animeLoading ? (
            <div className="flex gap-6 overflow-x-auto scrollbar-none pb-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="w-[160px] sm:w-[200px] md:w-[220px] flex-shrink-0 space-y-3">
                  <div className="aspect-[2/3] skeleton-shimmer rounded-2xl" />
                  <div className="h-4 skeleton-shimmer rounded-full w-2/3" />
                  <div className="h-3 skeleton-shimmer rounded-full w-1/3" />
                </div>
              ))}
            </div>
          ) : animeShows.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 bg-[#121212] rounded-[2rem] border border-white/5">
              <span className="text-gray-500 text-sm font-medium">No anime shows found.</span>
            </div>
          ) : (
            <div className="relative group/slider-anime">
              {/* Left Arrow Button */}
              <button 
                onClick={scrollAnimeLeft}
                className="hidden md:flex absolute -left-4 lg:-left-6 top-[40%] -translate-y-1/2 z-30 glass-button text-white hover:text-[#f5c518] hover:border-[#f5c518] p-3 rounded-full opacity-0 group-hover/slider-anime:opacity-100 transition-all duration-300 shadow-lg active:scale-95 items-center justify-center"
                title="Scroll Left"
              >
                <ChevronLeft size={20} />
              </button>

              {/* Right Arrow Button */}
              <button 
                onClick={scrollAnimeRight}
                className="hidden md:flex absolute -right-4 lg:-right-6 top-[40%] -translate-y-1/2 z-30 glass-button text-white hover:text-[#f5c518] hover:border-[#f5c518] p-3 rounded-full opacity-0 group-hover/slider-anime:opacity-100 transition-all duration-300 shadow-lg active:scale-95 items-center justify-center"
                title="Scroll Right"
              >
                <ChevronRight size={20} />
              </button>

              {/* Carousel Track */}
              <div 
                ref={(el) => {
                  animeSliderRef.current = el;
                  animeRevealRef.current = el;
                }}
                className="flex gap-6 overflow-x-auto scroll-smooth scrollbar-none pb-4"
              >
                {animeShows.map(item => (
                  <div key={item.id} className="w-[160px] sm:w-[200px] md:w-[220px] flex-shrink-0 reveal-card">
                    <MovieCard movie={item} onInfo={setSelectedMovie} isUpcoming={item.isReleased === false} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
        {/* Floating Changelog Spark Button */}
        <div className="flex justify-center mt-8 mb-4">
          <button
            onClick={() => window.dispatchEvent(new Event('openChangelog'))}
            className="group flex items-center gap-2 glass-button text-[#f5c518] hover:text-black hover:bg-[#f5c518] px-6 py-3 rounded-full font-black uppercase tracking-wider text-[10px] transition-all active:scale-95 shadow-md border border-[#f5c518]/30 hover:border-[#f5c518]"
          >
            <Star size={14} className="animate-pulse fill-[#f5c518] group-hover:fill-black" />
            <span>View Recent Updates & Changelog</span>
          </button>
        </div>
      </div>

      {selectedMovie && <MovieModal movie={selectedMovie} onClose={() => setSelectedMovie(null)} />}
    </div>
  );
}

export default Home;
