import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  ChevronLeft, 
  ChevronRight, 
  Play, 
  Pause, 
  ArrowUp, 
  Layout, 
  Settings,
  BookOpen,
  Loader2
} from 'lucide-react';

function ComicsReader() {
  const { mangaId, chapterId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [pages, setPages] = useState([]);
  const [currentManga, setCurrentManga] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [currentChapter, setCurrentChapter] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Custom preferences
  const [readerWidth, setReaderWidth] = useState(() => {
    return localStorage.getItem('jfilms_reader_width') || 'max-w-2xl'; // 'max-w-2xl', 'max-w-4xl', 'max-w-full'
  });
  
  const [autoScrollSpeed, setAutoScrollSpeed] = useState(0); // 0 = off, 1 = slow, 2 = medium, 3 = fast
  const [scrollPercent, setScrollPercent] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  // Unlock scroll on mount (failsafe against modal race conditions)
  useEffect(() => {
    document.body.style.overflow = 'auto';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  // Fetch pages and manga details
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setAutoScrollSpeed(0); // stop auto scroll on chapter change

    // 1. Fetch Pages
    fetch(`/api/comics/chapter/${chapterId}/pages`)
      .then(r => r.json())
      .then(d => {
        if (!active) return;
        if (d.success) {
          setPages(d.pages || []);
        } else {
          setError(d.error || 'Failed to load chapter pages.');
        }
      })
      .catch(err => {
        if (!active) return;
        console.error(err);
        setError('Failed to connect to server.');
      });

    // 2. Fetch Manga Info
    fetch(`/api/comics/manga/${mangaId}`)
      .then(r => r.json())
      .then(d => {
        if (!active) return;
        if (d.success) {
          setCurrentManga(d.result);
        }
      })
      .catch(console.error);

    // 3. Fetch Chapters
    fetch(`/api/comics/manga/${mangaId}/chapters`)
      .then(r => r.json())
      .then(d => {
        if (!active) return;
        if (d.success) {
          const list = d.chapters || [];
          setChapters(list);
          const current = list.find(ch => ch.id === chapterId);
          setCurrentChapter(current);
        }
      })
      .catch(console.error)
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [mangaId, chapterId]);

  // Track scroll percentage and show scroll to top button
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      
      setShowScrollTop(scrollTop > 400);

      if (scrollHeight > 0) {
        const pct = Math.min((scrollTop / scrollHeight) * 100, 100);
        setScrollPercent(pct);
      } else {
        setScrollPercent(0);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Save history debounced
  useEffect(() => {
    if (scrollPercent === 0 || !currentManga || !mangaId) return;

    const timer = setTimeout(() => {
      try {
        const historyList = JSON.parse(localStorage.getItem('jfilms_comics_history') || '[]');
        const filtered = historyList.filter(h => h.id !== mangaId);
        
        const newHistoryItem = {
          id: mangaId,
          title: currentManga.title,
          poster: currentManga.poster,
          originalLanguage: currentManga.originalLanguage,
          chapterId: chapterId,
          chapterTitle: currentChapter ? currentChapter.chapter : '?',
          progressPercentage: scrollPercent,
          timestamp: Date.now()
        };

        localStorage.setItem('jfilms_comics_history', JSON.stringify([newHistoryItem, ...filtered]));
      } catch (e) {
        console.error(e);
      }
    }, 1000); // 1s debounce

    return () => clearTimeout(timer);
  }, [scrollPercent, mangaId, chapterId, currentManga, currentChapter]);

  // Smooth Auto Scroll Animation Frame Loop
  useEffect(() => {
    if (autoScrollSpeed === 0) return;
    let frameId;
    
    const scroll = () => {
      let speed = 0.4; // slow
      if (autoScrollSpeed === 2) speed = 0.9; // medium
      if (autoScrollSpeed === 3) speed = 1.8; // fast
      
      window.scrollBy(0, speed);
      frameId = requestAnimationFrame(scroll);
    };

    frameId = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(frameId);
  }, [autoScrollSpeed]);

  const handleWidthChange = () => {
    let nextWidth = 'max-w-2xl';
    if (readerWidth === 'max-w-2xl') nextWidth = 'max-w-4xl';
    else if (readerWidth === 'max-w-4xl') nextWidth = 'max-w-full';
    
    setReaderWidth(nextWidth);
    localStorage.setItem('jfilms_reader_width', nextWidth);
  };

  const getWidthLabel = () => {
    if (readerWidth === 'max-w-2xl') return 'Normal Fit';
    if (readerWidth === 'max-w-4xl') return 'Wide Fit';
    return 'Full Width';
  };

  // Find next/previous chapter index
  const currentIdx = chapters.findIndex(ch => ch.id === chapterId);
  const prevChapter = currentIdx > 0 ? chapters[currentIdx - 1] : null;
  const nextChapter = currentIdx >= 0 && currentIdx < chapters.length - 1 ? chapters[currentIdx + 1] : null;

  const navigateToChapter = (ch) => {
    if (!ch) return;
    navigate(`/comics/read/${mangaId}/${ch.id}`, {
      state: {
        mangaTitle: currentManga?.title,
        chaptersList: chapters
      }
    });
    window.scrollTo(0, 0);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    const lastPage = sessionStorage.getItem('lastCatalogPage') || '/comics';
    navigate(lastPage);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center">
      
      {/* Sticky Reader Header bar */}
      <header className="fixed top-0 inset-x-0 h-16 bg-[#0a0a0a]/90 backdrop-blur-md border-b border-white/10 flex items-center justify-between px-4 lg:px-8 z-[100] shadow-md">
        <div className="flex items-center gap-3">
          <button 
            onClick={handleBack}
            className="p-2 rounded-full hover:bg-white/10 transition-colors text-gray-400 hover:text-white"
            title="Go Back"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="flex flex-col">
            <span className="text-white text-xs font-black uppercase tracking-tight max-w-[150px] sm:max-w-[280px] truncate leading-tight">
              {currentManga?.title || 'Loading...'}
            </span>
            {currentChapter && (
              <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider leading-none mt-0.5">
                Chapter {currentChapter.chapter} {currentChapter.title ? ` - ${currentChapter.title}` : ''}
              </span>
            )}
          </div>
        </div>

        {/* Header center - chapter selector */}
        {chapters.length > 1 && (
          <div className="hidden sm:flex items-center gap-2 bg-[#121212] border border-white/5 px-3 py-1.5 rounded-full">
            <button 
              disabled={!prevChapter}
              onClick={() => navigateToChapter(prevChapter)}
              className="text-gray-400 hover:text-white disabled:opacity-20 transition-colors"
            >
              <ChevronLeft size={16} />
            </button>
            <select
              value={chapterId}
              onChange={(e) => navigateToChapter(chapters.find(c => c.id === e.target.value))}
              className="bg-transparent border-none text-white text-xs font-bold py-0.5 px-2 outline-none cursor-pointer uppercase tracking-wider max-w-[140px]"
            >
              {chapters.map(ch => (
                <option key={ch.id} value={ch.id} className="bg-[#0c0c0e] text-white">
                  Ch. {ch.chapter}
                </option>
              ))}
            </select>
            <button 
              disabled={!nextChapter}
              onClick={() => navigateToChapter(nextChapter)}
              className="text-gray-400 hover:text-white disabled:opacity-20 transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}

        {/* Header Right Actions */}
        <div className="flex items-center gap-2">
          
          {/* Fit width selector */}
          <button 
            onClick={handleWidthChange}
            className="p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors flex items-center gap-1.5"
            title={`Change layout width (Current: ${getWidthLabel()})`}
          >
            <Layout size={18} />
            <span className="text-[9px] font-black uppercase tracking-widest hidden md:inline">{getWidthLabel()}</span>
          </button>

          {/* Auto scroll control */}
          <div className="flex items-center bg-[#121212] border border-white/5 rounded-full p-0.5">
            <button 
              onClick={() => setAutoScrollSpeed(prev => (prev === 0 ? 1 : 0))}
              className={`p-1.5 rounded-full transition-all ${
                autoScrollSpeed > 0 ? 'bg-yellow-400 text-black' : 'text-gray-400 hover:text-white'
              }`}
              title={autoScrollSpeed > 0 ? 'Pause Auto Scroll' : 'Play Auto Scroll'}
            >
              {autoScrollSpeed > 0 ? <Pause size={14} /> : <Play size={14} />}
            </button>
            {autoScrollSpeed > 0 && (
              <button 
                onClick={() => setAutoScrollSpeed(prev => (prev === 3 ? 1 : prev + 1))}
                className="text-[9px] font-black uppercase px-2 py-1 text-yellow-400 hover:text-yellow-300"
                title="Change speed"
              >
                {autoScrollSpeed === 1 ? 'Slow' : autoScrollSpeed === 2 ? 'Med' : 'Fast'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Reader Progress indicator bar */}
      <div className="fixed top-16 left-0 right-0 h-1 bg-white/10 z-[99]">
        <div 
          className="h-full bg-yellow-400 shadow-[0_0_10px_rgba(250,204,21,0.5)] transition-all duration-300"
          style={{ width: `${scrollPercent}%` }}
        />
      </div>

      {/* Pages Container Column */}
      <main className={`pt-24 pb-32 w-full flex flex-col items-center ${readerWidth} px-2`}>
        {loading ? (
          <div className="flex flex-col items-center justify-center py-48">
            <Loader2 className="animate-spin text-white mb-4" size={48} />
            <span className="text-gray-500 text-sm font-medium">Loading chapter pages...</span>
          </div>
        ) : error ? (
          <div className="w-full max-w-md mt-20 p-8 rounded-3xl bg-red-500/5 border border-red-500/10 text-center space-y-4">
            <h3 className="text-red-500 font-black uppercase text-lg">Error Loading Chapter</h3>
            <p className="text-gray-400 text-xs leading-relaxed">{error}</p>
            <button 
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-white text-black font-black uppercase text-[10px] tracking-wider rounded-full hover:bg-gray-200 active:scale-95 transition-all"
            >
              Retry Load
            </button>
          </div>
        ) : pages.length === 0 ? (
          <div className="w-full max-w-md mt-20 p-8 rounded-3xl bg-white/5 border border-white/5 text-center space-y-4">
            <BookOpen size={36} className="text-gray-600 mx-auto" />
            <h3 className="text-white font-black uppercase text-lg">No Pages Found</h3>
            <p className="text-gray-500 text-xs leading-relaxed">This chapter doesn't contain any pages, or English translations are missing.</p>
            <button 
              onClick={handleBack}
              className="px-6 py-2.5 bg-white text-black font-black uppercase text-[10px] tracking-wider rounded-full hover:bg-gray-200 active:scale-95 transition-all"
            >
              Go Back
            </button>
          </div>
        ) : (
          <div className="w-full flex flex-col gap-0 select-none">
            {pages.map((url, index) => (
              <img 
                key={index}
                src={url}
                alt={`Page ${index + 1}`}
                className="w-full h-auto object-contain bg-black/20"
                loading={index < 3 ? "eager" : "lazy"}
              />
            ))}
          </div>
        )}
      </main>

      {/* Reader Bottom Navigation Bar */}
      {!loading && pages.length > 0 && (
        <footer className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[80] w-[88%] max-w-sm">
          <div className="bg-[#0a0a0a]/90 backdrop-blur-md border border-white/10 rounded-2xl p-2 flex items-center justify-between shadow-lg">
            
            <button 
              disabled={!prevChapter}
              onClick={() => navigateToChapter(prevChapter)}
              className="flex-1 py-2.5 px-2 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 text-gray-400 hover:text-white disabled:opacity-20 transition-all hover:bg-white/5 active:scale-95"
            >
              <ChevronLeft size={16} /> Prev
            </button>

            <div className="h-6 w-px bg-white/10" />

            <button 
              onClick={scrollToTop}
              className="flex-1 py-2.5 px-2 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 text-gray-400 hover:text-white transition-all hover:bg-white/5 active:scale-95"
            >
              <ArrowUp size={16} /> Top
            </button>

            <div className="h-6 w-px bg-white/10" />

            <button 
              disabled={!nextChapter}
              onClick={() => navigateToChapter(nextChapter)}
              className="flex-1 py-2.5 px-2 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 text-yellow-400 hover:text-yellow-300 disabled:opacity-20 transition-all hover:bg-white/5 active:scale-95"
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        </footer>
      )}

      {/* Floating Scroll To Top button for quick access */}
      {showScrollTop && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-24 right-6 z-[80] p-3 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/10 backdrop-blur-md transition-all active:scale-95 shadow-md hidden sm:flex items-center justify-center"
          title="Scroll to Top"
        >
          <ArrowUp size={18} />
        </button>
      )}
    </div>
  );
}

export default ComicsReader;
