import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { 
  Play, 
  BookOpen, 
  ChevronLeft, 
  ChevronRight, 
  Info, 
  Star, 
  Clock, 
  Brush, 
  X, 
  Search, 
  Calendar 
} from 'lucide-react';

const COMIC_TABS = [
  { key: 'all',    label: 'All Comics' },
  { key: 'manga',  label: 'Manga (Japanese)' },
  { key: 'manhwa', label: 'Manhwa (Korean)' },
  { key: 'manhua', label: 'Manhua (Chinese)' }
];

const SORT_OPTIONS = [
  { key: 'popularity', label: 'Popular' },
  { key: 'latest',     label: 'Latest' }
];

function ComicCard({ comic, onInfo }) {
  const [isFlipped, setIsFlipped] = useState(false);
  const navigate = useNavigate();

  // Find progress for this comic
  const localHistory = JSON.parse(localStorage.getItem('jfilms_comics_history') || '[]');
  const history = localHistory.find(h => h.id === comic.id);
  const progressPercent = history ? history.progressPercentage || 0 : 0;

  const handleRead = (e) => {
    e.stopPropagation();
    if (history && history.chapterId) {
      navigate(`/comics/read/${comic.id}/${history.chapterId}`);
    } else {
      onInfo(comic);
    }
  };

  const handleInfo = () => {
    onInfo(comic);
  };

  return (
    <div
      className="group relative transition-transform duration-300 hover:scale-[1.03] z-10 hover:z-30 cursor-default select-none"
      onClick={() => setIsFlipped(!isFlipped)}
      onMouseLeave={() => setIsFlipped(false)}
    >
      <div className={`relative aspect-[2/3] w-full flip-card ${isFlipped ? 'is-flipped' : ''}`}>
        <div className="flip-card-inner">
          {/* Front Side */}
          <div className="flip-card-front overflow-hidden bg-[#1a1a1a] border border-white/5 group-hover:border-white/20 transition-all duration-300 shadow-md group-hover:shadow-[0_12px_24px_rgba(0,0,0,0.5)]">
            <img
              src={comic.poster}
              alt={comic.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/10 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out pointer-events-none z-0" />
            
            {parseFloat(comic.rating) > 0 && (
              <div className="absolute top-3 right-3 bg-black/85 px-2 py-1 rounded-lg flex items-center gap-1 border border-white/10">
                <Star className="text-yellow-400 fill-yellow-400" size={10} />
                <span className="text-white text-[10px] font-bold">{comic.rating}</span>
              </div>
            )}

            <div className="absolute top-3 left-3 bg-black/85 px-2 py-1 rounded-lg text-[10px] font-bold text-white border border-white/10 shadow-lg">
              {comic.originalLanguage === 'ja' ? 'Manga' : comic.originalLanguage === 'ko' ? 'Manhwa' : 'Manhua'}
            </div>

            {progressPercent > 0 && (
              <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-black/70">
                <div 
                  className="h-full bg-yellow-400 shadow-[0_0_10px_rgba(250,204,21,0.6)] transition-all duration-1000" 
                  style={{ width: `${progressPercent}%` }} 
                />
              </div>
            )}
          </div>

          {/* Back Side */}
          <div className="flip-card-back overflow-hidden bg-gradient-to-b from-[#141416] to-[#0c0c0e] border border-white/10 p-3 flex flex-col justify-between shadow-md group-hover:shadow-[0_12px_24px_rgba(0,0,0,0.5)] select-none cursor-default">
            <div className="flex flex-col gap-1.5">
              <h4 className="text-white font-bold text-xs uppercase tracking-wide line-clamp-2 leading-snug">
                {comic.title}
              </h4>
              <div className="flex flex-wrap gap-1 items-center">
                <span className="text-[9px] font-semibold bg-white/10 border border-white/5 px-1.5 py-0.5 rounded text-white uppercase tracking-wider">
                  {comic.originalLanguage === 'ja' ? 'Manga' : comic.originalLanguage === 'ko' ? 'Manhwa' : 'Manhua'}
                </span>
                <span className="text-[9px] font-semibold bg-white/10 border border-white/5 px-1.5 py-0.5 rounded text-white">
                  {comic.year}
                </span>
                <span className="text-[9px] font-bold bg-white/10 border border-white/5 px-1.5 py-0.5 rounded text-yellow-400 flex items-center gap-0.5">
                  <Star className="text-yellow-400 fill-yellow-400" size={8} />
                  {comic.rating}
                </span>
              </div>
            </div>

            <p className="text-[10px] text-gray-400 leading-relaxed line-clamp-4 overflow-hidden my-2 flex-grow select-text">
              {comic.description || "No description available for this title."}
            </p>

            <div className="flex flex-col gap-1.5 mt-auto">
              <button
                onClick={handleRead}
                className="w-full py-1.5 bg-white hover:bg-white/90 active:scale-[0.98] text-black font-bold text-[10px] rounded-lg flex items-center justify-center gap-1 transition-all duration-200"
              >
                <BookOpen size={10} />
                {history ? 'Resume' : 'Read Now'}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleInfo();
                }}
                className="w-full py-1.5 bg-white/10 hover:bg-white/15 active:scale-[0.98] border border-white/10 text-white font-medium text-[9px] rounded-lg flex items-center justify-center gap-1 transition-all duration-200"
              >
                <Info size={10} />
                More Info
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3">
        <h3 className="text-white font-bold text-sm truncate group-hover:text-white/80 transition-colors">{comic.title}</h3>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-gray-500 text-xs">
            {comic.originalLanguage === 'ja' ? 'Manga' : comic.originalLanguage === 'ko' ? 'Manhwa' : 'Manhua'}
          </span>
          <div className="w-1 h-1 rounded-full bg-gray-700" />
          <span className="text-gray-500 text-xs line-clamp-1">{comic.year}</span>
        </div>
      </div>
    </div>
  );
}

function ComicDetailsModal({ comic, onClose }) {
  const navigate = useNavigate();
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [chapterFilter, setChapterFilter] = useState('');

  useEffect(() => {
    if (!comic) return;
    setLoading(true);
    setError(null);
    fetch(`/api/comics/manga/${comic.id}/chapters`)
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          setChapters(d.chapters || []);
        } else {
          setError(d.error || 'Failed to load chapters.');
        }
      })
      .catch(err => {
        console.error(err);
        setError('Error connecting to Server.');
      })
      .finally(() => setLoading(false));
  }, [comic]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  if (!comic) return null;

  const filteredChapters = chapters.filter(ch => 
    ch.chapter.toLowerCase().includes(chapterFilter.toLowerCase()) ||
    ch.title.toLowerCase().includes(chapterFilter.toLowerCase())
  );

  const startReading = (ch) => {
    navigate(`/comics/read/${comic.id}/${ch.id}`, {
      state: {
        mangaTitle: comic.title,
        chaptersList: chapters
      }
    });
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[11000] flex items-center justify-center p-4 md:p-8 animate-in fade-in duration-300" onClick={onClose}>
      <div className="absolute inset-0 bg-black/90 backdrop-blur-md" />
      <div
        className="relative bg-[#0a0a0a] rounded-[2.5rem] overflow-hidden max-w-4xl w-full shadow-2xl border border-white/5 h-[85vh] max-h-[620px] flex flex-col md:flex-row animate-in zoom-in-95 duration-300"
        onClick={e => e.stopPropagation()}
      >
        {/* Glow backdrop */}
        <div className="absolute inset-0 -z-10 opacity-[0.22] blur-[110px] saturate-[2.2] pointer-events-none scale-110 select-none animate-pulse">
          <img src={comic.poster} className="w-full h-full object-cover" alt="" />
        </div>

        <button onClick={onClose}
          className="absolute top-6 right-6 z-20 bg-white/5 hover:bg-white/10 text-white p-2.5 rounded-full transition-all border border-white/10 backdrop-blur-md">
          <X size={20} />
        </button>

        {/* Cover Art Left Column */}
        <div className="w-full md:w-80 flex-shrink-0 relative hidden md:block h-full">
          <img src={comic.posterFull} alt={comic.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#0a0a0a]" />
        </div>

        {/* Details Content Right Column */}
        <div className="flex-1 p-8 md:p-12 overflow-y-auto flex flex-col h-full">
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <span className="bg-white/5 text-white/80 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border border-white/10">
                  {comic.originalLanguage === 'ja' ? 'Manga' : comic.originalLanguage === 'ko' ? 'Manhwa' : 'Manhua'}
                </span>
                <span className="bg-white/5 text-white/80 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border border-white/10 capitalize">
                  {comic.status || 'Ongoing'}
                </span>
              </div>
              <h2 className="text-3xl md:text-4xl font-black text-white leading-none tracking-tighter uppercase mb-4 select-text">{comic.title}</h2>
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2 text-gray-400 font-bold">
                  <Calendar size={16} />
                  <span>{comic.year}</span>
                </div>
                <div className="flex items-center gap-2 text-yellow-400 font-bold bg-yellow-400/5 px-3 py-1 rounded-full border border-yellow-400/10">
                  <Star size={16} className="fill-yellow-400" />
                  <span>{comic.rating}</span>
                </div>
              </div>
            </div>

            <div className="h-px bg-white/5 w-full" />

            {/* Synopsis */}
            <div>
              <h3 className="text-gray-500 text-[10px] font-black uppercase tracking-widest mb-2">Synopsis</h3>
              <p className="text-gray-300 text-sm leading-relaxed max-h-36 overflow-y-auto pr-1 select-text">
                {comic.description || "No synopsis available for this title."}
              </p>
            </div>

            <div className="h-px bg-white/5 w-full" />

            {/* Chapters Feed Container */}
            <div className="flex-grow flex flex-col">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <h3 className="text-gray-500 text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                  <BookOpen size={12} /> Chapters ({chapters.length})
                </h3>
                {chapters.length > 5 && (
                  <div className="relative flex-1 max-w-[200px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={12} />
                    <input 
                      type="text"
                      placeholder="Filter chapter..."
                      value={chapterFilter}
                      onChange={e => setChapterFilter(e.target.value)}
                      className="w-full bg-[#121212] border border-white/5 hover:border-white/10 focus:border-white/20 text-xs text-white rounded-full py-1.5 pl-8 pr-4 transition-all outline-none"
                    />
                  </div>
                )}
              </div>

              {loading ? (
                <div className="space-y-2 py-4">
                  <div className="h-10 bg-white/5 rounded-xl w-full animate-pulse" />
                  <div className="h-10 bg-white/5 rounded-xl w-5/6 animate-pulse" />
                  <div className="h-10 bg-white/5 rounded-xl w-4/6 animate-pulse" />
                </div>
              ) : error ? (
                <div className="py-6 text-center text-xs font-bold text-red-500/80 bg-red-500/5 rounded-2xl border border-red-500/10">
                  {error}
                </div>
              ) : filteredChapters.length === 0 ? (
                <div className="py-6 text-center text-xs font-bold text-gray-500 bg-white/5 rounded-2xl border border-white/5">
                  No chapters found.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-56 overflow-y-auto pr-1">
                  {filteredChapters.map(ch => (
                    <button
                      key={ch.id}
                      onClick={() => startReading(ch)}
                      className="bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 text-left px-4 py-3 rounded-xl transition-all duration-200 group/btn active:scale-95 flex flex-col justify-between h-16"
                    >
                      <span className="text-white text-xs font-black uppercase tracking-tight group-hover/btn:text-yellow-400 transition-colors flex items-center justify-between gap-1 w-full">
                        <span>Ch. {ch.chapter}</span>
                      </span>
                      <span className="text-[9px] text-gray-500 font-bold truncate w-full uppercase">
                        {ch.title || 'Untitled'}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Actions Footer */}
            {chapters.length > 0 && !loading && (
              <div className="flex gap-4 pt-4 border-t border-white/5 mt-auto">
                <button
                  onClick={() => startReading(chapters[0])}
                  className="flex-1 bg-white hover:bg-white/90 active:scale-95 text-black font-black uppercase tracking-widest text-[10px] py-3.5 rounded-full transition-all text-center"
                >
                  Read First Chapter
                </button>
                <button
                  onClick={() => startReading(chapters[chapters.length - 1])}
                  className="flex-1 bg-white/5 hover:bg-white/10 active:scale-95 border border-white/10 text-white font-black uppercase tracking-widest text-[10px] py-3.5 rounded-full transition-all text-center"
                >
                  Read Latest Chapter
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

function ComicsContent() {
  const [comics, setComics] = useState([]);
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('popularity');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchText, setSearchText] = useState(''); // Debounced or manually triggered

  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);

  const [billboardComics, setBillboardComics] = useState([]);
  const [heroIndex, setHeroIndex] = useState(0);
  const [selectedComic, setSelectedComic] = useState(null);

  // Local Comics History
  const [continueReading, setContinueReading] = useState([]);
  const sliderRef = useRef(null);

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

  const handleClearHistory = () => {
    localStorage.removeItem('jfilms_comics_history');
    setContinueReading([]);
  };

  const handleDeleteHistoryItem = (comicId, e) => {
    e.preventDefault();
    e.stopPropagation();
    const updated = continueReading.filter(item => item.id !== comicId);
    localStorage.setItem('jfilms_comics_history', JSON.stringify(updated));
    setContinueReading(updated);
  };

  // Load Reading History
  const loadHistory = () => {
    try {
      const historyList = JSON.parse(localStorage.getItem('jfilms_comics_history') || '[]');
      // Sort newest first
      historyList.sort((a, b) => b.timestamp - a.timestamp);
      setContinueReading(historyList.slice(0, 14));
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadHistory();
    // Refresh history whenever the page is focused/returned to
    window.addEventListener('focus', loadHistory);
    return () => window.removeEventListener('focus', loadHistory);
  }, []);

  // Fetch initial popular billboard and grid
  useEffect(() => {
    setInitialLoading(true);
    fetch('/api/comics?category=all&sort=popularity&page=1')
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          setComics(d.results || []);
          setTotalPages(d.totalPages || 1);
          setBillboardComics((d.results || []).slice(0, 7));
        }
      })
      .catch(console.error)
      .finally(() => setInitialLoading(false));
  }, []);

  // Fetch grid when filters change
  const fetchGrid = (cat, s, p, q) => {
    setLoading(true);
    fetch(`/api/comics?category=${cat}&sort=${s}&page=${p}&q=${encodeURIComponent(q)}`)
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          setComics(d.results || []);
          setTotalPages(d.totalPages || 1);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  const handleCategoryChange = (newCat) => {
    setCategory(newCat);
    setPage(1);
    fetchGrid(newCat, sort, 1, searchText);
  };

  const handleSortChange = (newSort) => {
    setSort(newSort);
    setPage(1);
    fetchGrid(category, newSort, 1, searchText);
  };

  const handlePageChange = (newPage) => {
    setPage(newPage);
    fetchGrid(category, sort, newPage, searchText);
    window.scrollTo({ top: 400, behavior: 'smooth' });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearchText(searchQuery);
    fetchGrid(category, sort, 1, searchQuery);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setSearchText('');
    setPage(1);
    fetchGrid(category, sort, 1, '');
  };

  // Auto-rotate hero slideshow
  useEffect(() => {
    if (billboardComics.length <= 1) return;
    const timer = setInterval(() => {
      setHeroIndex(prev => (prev + 1) % billboardComics.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [billboardComics.length]);

  const hero = billboardComics[heroIndex];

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
      <section className="relative h-[65vh] lg:h-[75vh] -mx-4 lg:-mx-10 mb-10 lg:mb-16 overflow-hidden rounded-b-[2rem] lg:rounded-b-[3rem] group bg-[#0a0a0a]">
        {hero ? (
          <>
            <div key={`backdrop-${hero.id}`} className="absolute inset-0 animate-in fade-in duration-1000 ease-in-out pointer-events-none select-none">
              <img src={hero.posterFull} alt={hero.title}
                className="w-full h-full object-cover object-center scale-105 transition-transform duration-1000 group-hover:scale-100 opacity-60" />
              <div className="absolute inset-0 bg-gradient-to-r from-black via-black/60 lg:via-black/40 to-transparent z-10" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-transparent z-10" />
            </div>

            <div className="absolute inset-0 z-20">
              <div className="w-full max-w-[1600px] mx-auto px-6 lg:px-12 h-full relative">
                <div key={`content-${hero.id}`} className="absolute top-[15%] md:top-[22%] left-6 lg:left-12 max-w-2xl space-y-4 lg:space-y-6 animate-in fade-in slide-in-from-left-8 duration-700">
                  <div className="space-y-2 lg:space-y-4">
                    <h1 className="text-3xl md:text-5xl lg:text-7xl font-black text-white tracking-tighter uppercase leading-[0.85] line-clamp-2">{hero.title}</h1>
                    <div className="flex items-center gap-2 text-white/75 font-bold text-[10px] lg:text-sm tracking-wider uppercase">
                      <span>{hero.originalLanguage === 'ja' ? 'Manga' : hero.originalLanguage === 'ko' ? 'Manhwa' : 'Manhua'}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-white">
                        ★ {hero.rating}
                      </span>
                      <span>•</span>
                      <span>{hero.year}</span>
                    </div>
                  </div>
                  
                  <p className="text-white/60 text-xs md:text-sm lg:text-base leading-relaxed font-normal max-w-xl max-h-[85px] lg:max-h-none overflow-y-auto scrollbar-none pr-1 select-text">
                    {hero.description || "Start reading high quality translated chapters inside the immersive JFilms Reader. Toggle pages, track progress, and enjoy premium aesthetics."}
                  </p>

                  <div className="flex items-center gap-3 lg:space-x-6">
                    <button 
                      onClick={() => setSelectedComic(hero)}
                      className="flex items-center gap-2 bg-white hover:bg-white/95 text-black px-5 lg:px-8 py-2.5 lg:py-3.5 rounded-full font-black uppercase tracking-wider text-[10px] lg:text-sm transition-all transform hover:scale-[1.03] active:scale-95 shadow-[0_4px_20px_rgba(255,255,255,0.15)]">
                      <Play size={14} className="fill-black stroke-black text-black" />
                      <span>Read now</span>
                    </button>
                    <button 
                      onClick={() => setSelectedComic(hero)}
                      className="flex items-center gap-2 bg-white/[0.08] hover:bg-white/[0.12] text-white px-5 lg:px-8 py-2.5 lg:py-3.5 rounded-full font-black uppercase tracking-wider text-[10px] lg:text-sm transition-all transform hover:scale-[1.03] active:scale-95 border border-white/10 backdrop-blur-md">
                      <Info size={14} className="text-white" />
                      <span>Details</span>
                    </button>
                  </div>
                </div>

                {/* Progress Indicators */}
                <div className="absolute bottom-6 left-6 lg:bottom-12 lg:left-12 flex items-center space-x-2 z-20">
                  {billboardComics.map((_, i) => (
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
                            animation: 'heroProgressBar 5s linear forwards',
                          }}
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        ) : initialLoading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white" />
          </div>
        ) : null}
      </section>

      {/* Main Grid Content Area */}
      <div className="max-w-[1600px] mx-auto space-y-16 lg:space-y-24">
        
        {/* Continue Reading Section */}
        {continueReading.length > 0 && (
          <section className="animate-in slide-in-from-bottom-8 duration-700">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <h2 className="text-2xl font-black text-white uppercase tracking-tighter flex items-center gap-3">
                <Clock className="text-white" size={24} /> Continue Reading
              </h2>
              <button 
                onClick={handleClearHistory}
                className="flex items-center gap-2 bg-[#1a1a1a] hover:bg-[#242424] text-white border border-white/10 px-5 py-2.5 rounded-full transition-all duration-300 active:scale-95 shadow-md font-bold uppercase tracking-wider text-xs"
              >
                <Brush size={14} /> Clear Reading History
              </button>
            </div>

            <div className="relative group/slider">
              <button 
                onClick={scrollLeft}
                className="absolute -left-4 lg:-left-6 top-1/2 -translate-y-1/2 z-30 bg-black/60 hover:bg-black/80 text-white p-3 rounded-full border border-white/10 backdrop-blur-md opacity-0 group-hover/slider:opacity-100 transition-all duration-300 shadow-lg active:scale-95 flex items-center justify-center"
              >
                <ChevronLeft size={20} />
              </button>

              <button 
                onClick={scrollRight}
                className="absolute -right-4 lg:-right-6 top-1/2 -translate-y-1/2 z-30 bg-black/60 hover:bg-black/80 text-white p-3 rounded-full border border-white/10 backdrop-blur-md opacity-0 group-hover/slider:opacity-100 transition-all duration-300 shadow-lg active:scale-95 flex items-center justify-center"
              >
                <ChevronRight size={20} />
              </button>

              <div ref={sliderRef} className="flex gap-6 overflow-x-auto scroll-smooth scrollbar-none pb-4">
                {continueReading.map(item => {
                  const percent = item.progressPercentage || 0;
                  return (
                    <div 
                      key={item.id}
                      className="relative aspect-video w-[280px] sm:w-[320px] rounded-[1.5rem] overflow-hidden bg-[#121212] border border-white/5 flex-shrink-0 group hover:border-white/20 transition-all duration-300 shadow-lg"
                    >
                      <img src={item.poster} alt={item.title} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-60" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />

                      <div className="absolute top-4 left-4 bg-white/10 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/10">
                        <span className="text-white text-[10px] font-black uppercase tracking-widest">
                          {item.originalLanguage === 'ja' ? 'Manga' : item.originalLanguage === 'ko' ? 'Manhwa' : 'Manhua'}
                        </span>
                      </div>

                      <button 
                        onClick={(e) => handleDeleteHistoryItem(item.id, e)}
                        className="absolute top-4 right-4 bg-white/10 hover:bg-white/25 backdrop-blur-md text-white p-2 rounded-full border border-white/10 transition-all duration-300 active:scale-95 z-20 flex items-center justify-center"
                      >
                        <X size={14} />
                      </button>

                      <Link 
                        to={`/comics/read/${item.id}/${item.chapterId}`}
                        state={{ mangaTitle: item.title }}
                        className="absolute bottom-6 right-6 bg-white/20 backdrop-blur-md hover:bg-white/30 text-white p-3.5 rounded-full border border-white/20 transition-all duration-300 group-hover:scale-110 shadow-lg flex items-center justify-center"
                      >
                        <Play size={16} className="fill-white text-white translate-x-[1px]" />
                      </Link>

                      <div className="absolute bottom-6 left-6 right-16 z-10">
                        <h3 className="text-white text-base sm:text-lg font-black leading-tight truncate uppercase tracking-tight">{item.title}</h3>
                        <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest mt-1 truncate">
                          Ch. {item.chapterTitle || 'Resume'} • {percent.toFixed(0)}% Read
                        </p>
                      </div>

                      {percent > 0 && (
                        <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-white/10 overflow-hidden z-10">
                          <div 
                            className="h-full rounded-r-full transition-all duration-1000 shadow-[0_0_10px_rgba(250,204,21,0.5)] bg-yellow-400" 
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Comics Library Catalog Grid */}
        <section className="animate-in fade-in duration-700">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
            
            {/* Header & Category Tabs */}
            <div className="flex items-center gap-6 overflow-x-auto scrollbar-hide max-w-full">
              <h2 className="text-2xl font-bold text-white tracking-tight shrink-0">Comics Library</h2>
              <div className="flex items-center gap-2 p-1 bg-[#1a1a1a] rounded-full shrink-0">
                {COMIC_TABS.map(t => (
                  <button 
                    key={t.key} 
                    onClick={() => handleCategoryChange(t.key)}
                    className={`whitespace-nowrap px-4 py-2 rounded-full text-xs font-bold transition-all duration-300 ${
                      category === t.key 
                        ? 'bg-white text-black shadow-lg shadow-white/5' 
                        : 'text-gray-500 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sorting & Search */}
            <div className="flex items-center gap-3 self-end md:self-auto">
              
              {/* Sort selector */}
              <div className="flex items-center gap-1 p-1 bg-[#1a1a1a] rounded-full border border-white/5">
                {SORT_OPTIONS.map(opt => (
                  <button
                    key={opt.key}
                    onClick={() => handleSortChange(opt.key)}
                    className={`px-3.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider transition-all duration-300 ${
                      sort === opt.key 
                        ? 'bg-white/10 text-white' 
                        : 'text-gray-500 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Library search bar */}
              <form onSubmit={handleSearchSubmit} className="relative flex items-center">
                <Search className="absolute left-3 text-gray-500" size={14} />
                <input
                  type="text"
                  placeholder="Search titles..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="bg-[#121212] border border-white/5 hover:border-white/10 focus:border-white/20 text-xs text-white rounded-full py-2.5 pl-9 pr-8 transition-all outline-none w-44 md:w-56"
                />
                {searchQuery && (
                  <button 
                    type="button" 
                    onClick={handleClearSearch}
                    className="absolute right-3 text-gray-500 hover:text-white transition-colors"
                  >
                    <X size={12} />
                  </button>
                )}
              </form>
            </div>
          </div>

          {/* Grid Cards Area */}
          {initialLoading || loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 lg:gap-6 animate-pulse">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <div className="aspect-[2/3] bg-[#1a1a1a] rounded-2xl" />
                  <div className="h-4 bg-[#1a1a1a] rounded-full w-2/3" />
                  <div className="h-3 bg-[#1a1a1a] rounded-full w-1/3" />
                </div>
              ))}
            </div>
          ) : comics.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 bg-[#121212] rounded-[2rem] border border-white/5 text-center">
              <BookOpen size={48} className="text-gray-600 mb-4 animate-bounce" />
              <span className="text-gray-500 text-sm font-medium">No comics found. Try adjusting filters or search.</span>
            </div>
          ) : (
            <>
              <div key={category + '-' + sort} className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 lg:gap-6 tab-transition">
                {comics.map(comic => (
                  <ComicCard 
                    key={comic.id} 
                    comic={comic} 
                    onInfo={setSelectedComic} 
                  />
                ))}
              </div>

              {/* Grid Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-6 mt-12 animate-in fade-in duration-300">
                  <button 
                    onClick={() => handlePageChange(page - 1)}
                    disabled={page === 1}
                    className="w-10 h-10 rounded-full flex items-center justify-center bg-[#121212]/80 border border-white/5 text-white disabled:opacity-20 hover:bg-white/5 transition-all active:scale-95"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <div className="flex items-center gap-2">
                    <span className="text-white font-black text-sm">{page}</span>
                    <span className="text-gray-600 font-bold text-xs">/</span>
                    <span className="text-gray-600 font-bold text-xs">{totalPages}</span>
                  </div>
                  <button 
                    onClick={() => handlePageChange(page + 1)}
                    disabled={page === totalPages}
                    className="w-10 h-10 rounded-full flex items-center justify-center bg-[#121212]/80 border border-white/5 text-white disabled:opacity-20 hover:bg-white/5 transition-all active:scale-95"
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {selectedComic && (
        <ComicDetailsModal 
          comic={selectedComic} 
          onClose={() => setSelectedComic(null)} 
        />
      )}
    </div>
  );
}

export default ComicsContent;
