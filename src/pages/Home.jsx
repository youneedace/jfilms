import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Play, ChevronLeft, ChevronRight, Clock, Bookmark, Info, Star, Share2, X as CloseIcon, MessageCircle, Send, Link2, Video, Home as HomeIcon, Tv } from 'lucide-react';
import MovieCard from '../components/MovieCard';
import MovieModal from '../components/MovieModal';
import { useAuth } from '../context/AuthContext';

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

const COMING_SOON = [
  {
    id: 'backrooms',
    title: 'Backrooms',
    poster: 'https://placehold.co/300x450/1a1a1a/666?text=Backrooms',
    year: '2024',
    type: 'movie',
    status: 'Coming Soon'
  },
  {
    id: 'obsession',
    title: 'Obsession',
    poster: 'https://placehold.co/300x450/1a1a1a/666?text=Obsession',
    year: '2024',
    type: 'movie',
    status: 'Coming Soon'
  },
  {
    id: 'civil-war',
    title: 'Civil War',
    poster: 'https://placehold.co/300x450/1a1a1a/666?text=Civil+War',
    year: '2024',
    type: 'movie',
    status: 'Coming Soon'
  },
  {
    id: 'dune-part-two',
    title: 'Dune: Part Two',
    poster: 'https://placehold.co/300x450/1a1a1a/666?text=Dune+2',
    year: '2024',
    type: 'movie',
    status: 'Coming Soon'
  }
];

const FEATURED_MOVIES = [
  {
    id: '75023082',
    title: 'Obsession',
    poster: 'https://img.xcdn.to/t/p/w342/6X4qFYBsG3bpWDG2XIKqr04kFJa.jpg',
    year: '2026',
    rating: '8.8',
    type: 'movie'
  },
  {
    id: '52419258',
    title: 'Michael',
    poster: 'https://img.xcdn.to/t/p/w342/3Qud19bBUrrJAzy0Ilm8gRJlJXP.jpg',
    year: '2026',
    rating: '8.3',
    type: 'movie'
  }
];

function TabSection({ title, tabs, activeTab, onTab, items, loading, onInfo }) {
  return (
    <section className="animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <h2 className="text-2xl font-bold text-white tracking-tight">{title}</h2>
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
          <button className="p-2 text-gray-500 hover:text-white transition-colors">
            <span className="text-xl leading-none">...</span>
          </button>
        </div>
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
  const [continueWatching, setContinueWatching] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [showSharePopup, setShowSharePopup] = useState(false);
  const { user, getToken } = useAuth();

  useEffect(() => {
    // Show share popup once per session
    const hasShown = sessionStorage.getItem('jfilms_share_shown');
    if (!hasShown) {
      setTimeout(() => {
        setShowSharePopup(true);
        sessionStorage.setItem('jfilms_share_shown', 'true');
      }, 3000); // Show after 3 seconds
    }
  }, []);

  const copyLink = () => {
    navigator.clipboard.writeText('https://jfilms.net');
    alert('Link copied to clipboard!');
  };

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
    setMovieLoading(true);
    setTvLoading(true);
    fetch('/api/home?movieTab=new&tvTab=new')
      .then(r => r.json())
      .then(d => { if (d.success) { setMovies(d.movies); setTv(d.tv); } })
      .catch(console.error)
      .finally(() => { setMovieLoading(false); setTvLoading(false); });
  }, []);

  useEffect(() => {
    const token = getToken();
    if (!token) return;
    fetch('/api/history/continue', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json()).then(d => setContinueWatching(d.items || [])).catch(() => {});
    fetch('/api/watchlist', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json()).then(d => setWatchlist(d.items || [])).catch(() => {});
  }, [user]);

  const handleMovieTab = (tab) => { setMovieTab(tab); fetchMovies(tab); };
  const handleTvTab = (tab) => { setTvTab(tab); fetchTv(tab); };

  const heroItems = [...FEATURED_MOVIES, ...movies.slice(0, 5)].slice(0, 7);
  const hero = heroItems[heroIndex];

  return (
    <div className="min-h-screen pb-20">
      <div className="flex">
        {/* Left Sidebar Navigation */}
        <aside className="hidden lg:flex flex-col w-64 min-h-screen bg-[#0a0a0a] border-r border-white/5 p-6 fixed left-0 top-0">
          <div className="mb-8">
            <h1 className="text-2xl font-black text-white tracking-tighter">JFilms</h1>
          </div>
          
          <nav className="flex-1 space-y-2">
            <Link to="/" className="flex items-center gap-3 px-4 py-3 rounded-xl bg-primary/10 text-primary font-bold transition-all">
              <HomeIcon size={20} />
              Home
            </Link>
            <Link to="#movies" className="flex items-center gap-3 px-4 py-3 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 font-bold transition-all">
              <Video size={20} />
              Movies
            </Link>
            <Link to="#tv" className="flex items-center gap-3 px-4 py-3 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 font-bold transition-all">
              <Tv size={20} />
              TV Shows
            </Link>
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl text-yellow-400 hover:bg-yellow-400/10 font-bold transition-all cursor-pointer">
              <Clock size={20} />
              Coming Soon
            </div>
          </nav>
          
          <div className="mt-auto pt-6 border-t border-white/5">
            <div className="bg-gradient-to-br from-primary/20 to-primary/5 rounded-2xl p-4 border border-primary/20">
              <h3 className="text-white font-bold mb-2">VIP Access</h3>
              <p className="text-gray-400 text-xs mb-3">Unlock 4K streaming, downloads, and more</p>
              <Link to="/vip" className="w-full bg-primary hover:bg-primary/80 text-white font-bold px-4 py-2 rounded-xl text-center block transition-all">
                Get VIP
              </Link>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 lg:ml-64">
          {/* Hero Banner Section */}
          <section className="relative h-[70vh] lg:h-[85vh] -mx-4 lg:-mx-4 mb-10 lg:mb-16 overflow-hidden rounded-b-[2rem] lg:rounded-b-[3rem] group">
        {hero ? (
          <>
            {/* Background Image with Overlay */}
            <div className="absolute inset-0">
              <img src={hero.poster} alt={hero.title}
                className="w-full h-full object-cover object-center scale-110 transition-transform duration-1000 group-hover:scale-100" />
              <div className="absolute inset-0 bg-gradient-to-r from-black via-black/60 lg:via-black/40 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-transparent" />
            </div>

            {/* Content Area */}
            <div className="absolute inset-0">
              <div className="w-full max-w-[1600px] mx-auto px-6 lg:px-12 h-full relative">
                {/* Text Content - Fixed position from top */}
                <div className="absolute top-[15%] lg:top-[20%] left-6 lg:left-12 max-w-2xl space-y-6 lg:space-y-8 animate-in slide-in-from-left-12 duration-1000">
                  <div className="space-y-4">
                    <h1 className="text-4xl md:text-6xl lg:text-7xl font-black text-white tracking-tighter uppercase leading-[0.85] line-clamp-2">{hero.title}</h1>
                    <div className="flex flex-wrap items-center gap-3 lg:gap-4">
                      {hero.rating > 0 && (
                        <div className="flex items-center gap-1.5 text-yellow-400 bg-white/5 backdrop-blur-md px-3 py-1 rounded-full border border-white/10">
                          <Star size={14} className="fill-yellow-400" />
                          <span className="font-bold text-xs lg:text-base">{hero.rating}</span>
                        </div>
                      )}
                      <span className="text-gray-400 font-bold uppercase tracking-widest text-[10px] lg:text-sm">Newly Added</span>
                      <span className="text-gray-400 font-bold text-xs lg:text-sm">{hero.year}</span>
                    </div>
                  </div>
                  
                  <p className="text-gray-300 text-sm lg:text-lg leading-relaxed font-medium line-clamp-2 lg:line-clamp-3 max-w-xl">
                    Experience the latest entertainment on JFilms. Stream high-quality movies and TV shows for free, anytime, anywhere.
                  </p>

                  <div className="flex items-center gap-4 lg:space-x-6">
                    <Link to={`/watch/movie/${hero.id}`}
                      state={{ title: hero.title, year: hero.year, rating: hero.rating, poster: hero.poster }}
                      className="flex items-center gap-2 lg:space-x-3 bg-primary hover:bg-teal-600 text-white px-6 lg:px-10 py-3 lg:py-4 rounded-full font-bold transition-all transform hover:scale-105 shadow-xl shadow-primary/20 text-sm lg:text-base">
                      <Play size={18} className="fill-white" />
                      <span>Watch now</span>
                    </Link>
                    <button 
                      onClick={() => setSelectedMovie(hero)}
                      className="flex items-center gap-2 lg:space-x-3 bg-white/5 hover:bg-white/10 text-white px-6 lg:px-10 py-3 lg:py-4 rounded-full font-bold transition-all border border-white/10 backdrop-blur-md text-sm lg:text-base">
                      <span>Trailer</span>
                    </button>
                  </div>
                </div>

                {/* Fixed Hero Thumbnails - Absolutely positioned at bottom with stable framing */}
                <div className="hidden lg:flex items-end gap-6 absolute bottom-12 left-6 lg:left-12 h-40">
                  {heroItems.map((item, i) => (
                    <button 
                      key={item.id}
                      onClick={() => setHeroIndex(i)}
                      className={`relative w-24 h-36 rounded-2xl overflow-hidden flex-shrink-0 transition-all duration-500 border-2 ${
                        i === heroIndex 
                          ? 'border-primary scale-110 z-10 shadow-[0_0_30px_rgba(45,212,191,0.8)]' 
                          : 'border-white/10 opacity-40 hover:opacity-100 hover:scale-105 hover:border-white/30'
                      }`}
                    >
                      <img src={item.poster} className="w-full h-full object-cover object-center" alt="" />
                      <div className={`absolute inset-0 transition-opacity duration-500 ${i === heroIndex ? 'bg-primary/10' : 'bg-black/20 group-hover:bg-transparent'}`} />
                      
                      {/* Thumbnail Title Overlay on hover or active */}
                      <div className={`absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/80 to-transparent transition-opacity duration-300 ${i === heroIndex ? 'opacity-100' : 'opacity-0'}`}>
                        <p className="text-[8px] font-black text-white uppercase truncate">{item.title}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Navigation Buttons - Only for desktop */}
            <button onClick={() => setHeroIndex((heroIndex - 1 + heroItems.length) % heroItems.length)}
              className="hidden lg:flex absolute left-8 top-1/2 -translate-y-1/2 bg-white/5 hover:bg-white/10 text-white p-4 rounded-full transition-all border border-white/10 opacity-0 group-hover:opacity-100">
              <ChevronLeft size={28} />
            </button>
            <button onClick={() => setHeroIndex((heroIndex + 1) % heroItems.length)}
              className="hidden lg:flex absolute right-8 top-1/2 -translate-y-1/2 bg-white/5 hover:bg-white/10 text-white p-4 rounded-full transition-all border border-white/10 opacity-0 group-hover:opacity-100">
              <ChevronRight size={28} />
            </button>
          </>
        ) : movieLoading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary" />
          </div>
        ) : null}
      </section>

      <div className="max-w-[1600px] mx-auto px-6 lg:px-12 space-y-16 lg:space-y-24">
        {/* Coming Soon Section - At the top */}
        <section className="animate-in fade-in duration-700">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
              <Video className="text-yellow-400" size={28} /> Coming Soon
            </h2>
            <span className="text-primary text-sm font-bold uppercase tracking-widest">Stay Tuned</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6">
            {COMING_SOON.map((item) => (
              <div key={item.id} className="group relative cursor-pointer">
                <div className="relative aspect-[2/3] overflow-hidden rounded-2xl bg-[#1a1a1a]">
                  <img
                    src={item.poster}
                    alt={item.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110 opacity-60 group-hover:opacity-100"
                  />
                  <div className="absolute top-3 left-3 bg-yellow-400 px-3 py-1 rounded-lg text-black text-xs font-bold uppercase tracking-wider shadow-lg">
                    Coming Soon
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-60" />
                </div>
                <h3 className="text-white font-bold text-sm mt-3 truncate group-hover:text-primary transition-colors">{item.title}</h3>
                <p className="text-gray-500 text-xs mt-1">{item.year}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Continue Watching Section */}
        {continueWatching.length > 0 && (
          <section className="animate-in slide-in-from-bottom-8 duration-700">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                <Clock className="text-primary" size={24} /> Continue Watching
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 gap-6">
              {continueWatching.map(item => (
                <Link key={`${item.content_type}-${item.content_id}`}
                  to={`/watch/${item.content_type}/${item.content_id}`}
                  state={{ title: item.title, poster: item.poster, year: item.year }}
                  className="group">
                  <div className="relative aspect-[2/3] rounded-2xl overflow-hidden bg-[#1a1a1a]">
                    <img src={item.poster} alt={item.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10">
                      <div className="h-full bg-primary shadow-[0_0_8px_rgba(45,212,191,0.6)]" style={{ width: `${Math.min((item.progress / item.duration) * 100, 100)}%` }} />
                    </div>
                  </div>
                  <p className="text-white text-sm font-bold mt-3 truncate group-hover:text-primary transition-colors">{item.title}</p>
                  <p className="text-gray-500 text-xs mt-1">S{item.season} E{item.episode}</p>
                </Link>
              ))}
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

      {/* Share JFilms Welcome Popup */}
      {showSharePopup && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={() => setShowSharePopup(false)} />
          <div className="relative bg-[#111] border border-white/10 rounded-[2.5rem] p-8 lg:p-12 max-w-md w-full shadow-2xl animate-in zoom-in-95 fade-in duration-500 text-center">
            <button 
              onClick={() => setShowSharePopup(false)}
              className="absolute top-6 right-6 p-2 text-gray-500 hover:text-white transition-colors"
            >
              <CloseIcon size={24} />
            </button>

            <div className="w-20 h-20 bg-primary/20 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-lg shadow-primary/20">
              <Share2 className="text-primary" size={32} />
            </div>

            <h2 className="text-3xl font-black text-white uppercase tracking-tighter mb-4">Share JFilms</h2>
            <p className="text-gray-400 font-medium mb-8 leading-relaxed">
              Help us grow! Share JFilms with your friends and enjoy free, ad-free streaming together.
            </p>

            <div className="grid grid-cols-3 gap-4 mb-8">
              <button 
                onClick={() => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent('Check out JFilms for free, ad-free movies and shows! https://jfilms.net')}`, '_blank')}
                className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-white/5 hover:bg-white/10 transition-all border border-white/5 group"
              >
                <MessageCircle className="text-[#1DA1F2] group-hover:scale-110 transition-transform" size={24} />
                <span className="text-[10px] font-bold uppercase text-gray-500 group-hover:text-white">Twitter</span>
              </button>
              <button 
                onClick={() => window.open(`https://www.facebook.com/sharer/sharer.php?u=https://jfilms.net`, '_blank')}
                className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-white/5 hover:bg-white/10 transition-all border border-white/5 group"
              >
                <Send className="text-[#1877F2] group-hover:scale-110 transition-transform" size={24} />
                <span className="text-[10px] font-bold uppercase text-gray-500 group-hover:text-white">Facebook</span>
              </button>
              <button 
                onClick={copyLink}
                className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-white/5 hover:bg-white/10 transition-all border border-white/5 group"
              >
                <Link2 className="text-primary group-hover:scale-110 transition-transform" size={24} />
                <span className="text-[10px] font-bold uppercase text-gray-500 group-hover:text-white">Copy</span>
              </button>
            </div>

            <button 
              onClick={() => setShowSharePopup(false)}
              className="w-full bg-white text-black font-black py-4 rounded-full uppercase tracking-widest text-sm hover:bg-gray-200 transition-all shadow-xl"
            >
              Let's Watch
            </button>
          </div>
        </div>
      )}
        </main>
      </div>
    </div>
  );
}

export default Home;
