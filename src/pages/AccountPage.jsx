import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { 
  Crown, 
  User, 
  LogOut, 
  CheckCircle, 
  Clock, 
  Heart, 
  Palette, 
  Play, 
  Trash2, 
  Film, 
  Settings 
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AVATARS = [
  { id: 'cyber-ninja', name: 'Cyber Ninja', color: '#10b981', initials: 'CN', description: 'Neon green shadow assassin' },
  { id: 'phantom-shadow', name: 'Phantom Shadow', color: '#ffffff', initials: 'PS', description: 'Obsidian monochrome specter' },
  { id: 'nebula-traveler', name: 'Nebula Traveler', color: '#a855f7', initials: 'NT', description: 'Mystic amethyst voyager' },
  { id: 'retro-cinephile', name: 'Retro Cinephile', color: '#f59e0b', initials: 'RC', description: 'Vintage celluloid projectionist' },
  { id: 'jester-king', name: 'Jester King', color: '#ec4899', initials: 'JK', description: 'Neon pink chaotic comedian' },
  { id: 'dragon-lord', name: 'Teal Dragon', color: '#14b8a6', initials: 'TD', description: 'Luminous cyan scaled guardian' }
];

function AccountPage() {
  const { user, logout, isVip, vipExpiry, loading, getToken } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const didPurchase = params.get('success') === '1';
  
  const [history, setHistory] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [activeTab, setActiveTab] = useState('curated'); // 'curated' or 'settings'
  const [activeTheme, setActiveTheme] = useState(localStorage.getItem('jflix_theme') || 'obsidian');
  const [selectedAvatarIdx, setSelectedAvatarIdx] = useState(() => {
    return parseInt(localStorage.getItem('jflix_active_avatar') || '0', 10);
  });
  const [showAvatarModal, setShowAvatarModal] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate('/login', { state: { from: '/account' } });
  }, [user, loading, navigate]);

  useEffect(() => {
    const token = getToken();
    if (!token) return;

    // Fetch history
    fetch('/api/history', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => setHistory(d.items || []))
      .catch(console.error);

    // Fetch watchlist
    fetch('/api/watchlist', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => setWatchlist(d.items || []))
      .catch(console.error);
  }, [user]);

  if (loading || !user) return null;

  const expiry = vipExpiry();
  const daysLeft = expiry ? Math.ceil((expiry - Date.now()) / 86400000) : 0;

  const getCinephileRank = () => {
    const count = history.length;
    if (count >= 10) return { title: 'Binge Emperor', color: 'text-yellow-400 border-yellow-400/20 bg-yellow-400/10 shadow-[0_0_15px_rgba(250,204,21,0.1)]', icon: '👑' };
    if (count >= 5) return { title: 'Cinematic Guru', color: 'text-purple-400 border-purple-400/20 bg-purple-400/10 shadow-[0_0_15px_rgba(168,85,247,0.1)]', icon: '👁️' };
    if (count >= 2) return { title: 'Cinephile Scout', color: 'text-emerald-400 border-emerald-400/20 bg-emerald-400/10 shadow-[0_0_15px_rgba(16,185,129,0.1)]', icon: '🍿' };
    return { title: 'Novice Watcher', color: 'text-gray-400 border-white/10 bg-white/5', icon: '🎬' };
  };
  const rank = getCinephileRank();

  const milestones = [
    { name: 'First Blood', icon: '🎬', desc: 'Watch your first movie or show', unlocked: history.length >= 1 },
    { name: 'Night Owl', icon: '🦉', desc: 'Watch at least 3 distinct movies/episodes', unlocked: history.length >= 3 },
    { name: 'Vault Keeper', icon: '📁', desc: 'Save at least 4 items in your watchlist', unlocked: watchlist.length >= 4 },
    { name: 'VIP Legend', icon: '👑', desc: 'Unlock premium VIP streaming status', unlocked: isVip() }
  ];

  const handleLogout = () => { logout(); navigate('/home'); };

  const handleThemeChange = (theme) => {
    setActiveTheme(theme);
    localStorage.setItem('jflix_theme', theme);
    document.documentElement.className = `theme-${theme}`;
  };

  const handleDeleteWatchlistItem = async (e, item) => {
    e.preventDefault();
    e.stopPropagation();
    const token = getToken();
    if (!token) return;

    try {
      const res = await fetch('/api/watchlist/add', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          contentId: item.content_id,
          contentType: item.content_type,
          title: item.title,
          poster: item.poster,
          year: item.year
        })
      });
      const data = await res.json();
      if (data.success && !data.added) {
        setWatchlist(prev => prev.filter(w => w.id !== item.id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const formatTime = (secs) => {
    if (!secs) return '0m';
    const m = Math.floor(secs / 60);
    const h = Math.floor(m / 60);
    if (h > 0) return `${h}h ${m % 60}m`;
    return `${m}m`;
  };

  return (
    <div className="min-h-screen pb-32 px-4 lg:px-10">
      <div className="max-w-[1600px] mx-auto py-8">
        
        {didPurchase && (
          <div className="flex items-center gap-3 bg-green-500/10 border border-green-500/20 text-green-400 px-6 py-4 rounded-3xl mb-8 animate-in slide-in-from-top-4 duration-500 max-w-2xl mx-auto">
            <CheckCircle size={22} className="stroke-green-400 fill-green-500/10" />
            <span className="font-bold text-sm">Payment successful! Your VIP status has been activated. Welcome to Premium!</span>
          </div>
        )}

        {/* Premium Profile Glassmorphic Header */}
        <section className="relative bg-[#111111]/40 border border-white/5 backdrop-blur-3xl rounded-[3rem] p-8 lg:p-12 mb-10 flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl overflow-hidden animate-in fade-in duration-700">
          <div className="absolute inset-0 bg-radial-gradient from-white/[0.02] to-transparent pointer-events-none" />
          
          <div className="flex flex-col sm:flex-row items-center gap-6 z-10 text-center sm:text-left">
            <button 
              onClick={() => setShowAvatarModal(true)}
              className="w-20 h-20 rounded-full bg-[#161616] border border-white/10 hover:border-white/20 flex flex-col items-center justify-center shadow-inner relative group transition-all duration-300 active:scale-95"
              title="Click to change avatar"
            >
              <span 
                className="text-2xl font-black uppercase tracking-tighter group-hover:scale-110 transition-transform duration-300 select-none"
                style={{ color: AVATARS[selectedAvatarIdx].color, textShadow: `0 0 10px ${AVATARS[selectedAvatarIdx].color}40` }}
              >
                {AVATARS[selectedAvatarIdx].initials}
              </span>
              <div className="absolute inset-0 rounded-full border opacity-30 animate-pulse" style={{ borderColor: AVATARS[selectedAvatarIdx].color }} />
              <div className="absolute inset-0 bg-black/80 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                <span className="text-white text-[8px] font-black uppercase tracking-widest leading-none">Change</span>
              </div>
            </button>
            <div>
              <p className="text-white font-black text-2xl lg:text-3xl tracking-tight leading-tight select-text">{user.email}</p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 mt-2">
                <span className="bg-white/5 border border-white/10 text-gray-400 text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full">
                  Standard Member
                </span>
                {isVip() && (
                  <span className="bg-yellow-400/10 border border-yellow-400/25 text-yellow-400 text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full flex items-center gap-1">
                    <Crown size={10} className="fill-yellow-400/10" /> VIP
                  </span>
                )}
                <span className={`border text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full flex items-center gap-1 ${rank.color}`}>
                  <span>{rank.icon}</span> <span>{rank.title}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="z-10 w-full md:w-auto">
            <div className={`rounded-3xl p-6 border transition-all duration-300 w-full md:w-80 backdrop-blur-xl ${
              isVip() 
                ? 'bg-yellow-400/[0.02] border-yellow-400/20 shadow-[0_0_30px_rgba(250,204,21,0.03)]' 
                : 'bg-white/[0.02] border-white/5'
            }`}>
              <div className="flex items-center gap-2 mb-3">
                <Crown size={20} className={isVip() ? 'text-yellow-400 fill-yellow-400/10 animate-bounce' : 'text-gray-500'} />
                <span className={`font-black text-base uppercase tracking-tighter ${isVip() ? 'text-yellow-400' : 'text-gray-400'}`}>
                  {isVip() ? 'VIP Premium Active' : 'Account Status'}
                </span>
              </div>
              {isVip() ? (
                <div className="space-y-1">
                  <p className="text-gray-300 text-xs font-bold uppercase tracking-tight leading-relaxed">
                    Expiration: <span className="text-white">{expiry.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                  </p>
                  <p className="text-yellow-500/80 text-[10px] font-black uppercase tracking-widest">{daysLeft} Days Remaining</p>
                </div>
              ) : (
                <div>
                  <p className="text-gray-500 text-xs font-bold leading-normal mb-4">Upgrade to VIP to unlock unlimited buffer-free streaming and premium players.</p>
                  <Link to="/vip" className="w-full flex items-center justify-center gap-2 bg-white hover:bg-white/90 text-black text-xs font-black uppercase tracking-widest py-3 rounded-2xl transition active:scale-95 shadow-lg shadow-white/5">
                    <Crown size={12} className="fill-black stroke-black" /> Get Premium VIP
                  </Link>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Glassmorphic Tabbed Navigation Selector */}
        <div className="flex items-center gap-2 mb-8 p-1 bg-[#121212]/50 border border-white/5 rounded-full w-fit max-w-full overflow-x-auto scrollbar-hide backdrop-blur-md">
          <button 
            onClick={() => setActiveTab('curated')}
            className={`whitespace-nowrap px-6 py-2.5 rounded-full text-xs lg:text-sm font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2 ${
              activeTab === 'curated'
                ? 'bg-white text-black shadow-lg shadow-white/5'
                : 'text-gray-500 hover:text-white'
            }`}
          >
            <Heart size={14} className={activeTab === 'curated' ? 'fill-black' : ''} />
            My Curated Space
          </button>
          <button 
            onClick={() => setActiveTab('settings')}
            className={`whitespace-nowrap px-6 py-2.5 rounded-full text-xs lg:text-sm font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2 ${
              activeTab === 'settings'
                ? 'bg-white text-black shadow-lg shadow-white/5'
                : 'text-gray-500 hover:text-white'
            }`}
          >
            <Settings size={14} />
            Settings & History
          </button>
        </div>

        {/* Tab 1: My Curated Space (Saved Watchlist) */}
        {activeTab === 'curated' && (
          <section className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-black text-white uppercase tracking-tighter flex items-center gap-3">
                <Heart size={24} className="text-white fill-white/10" /> Curated Watchlist
              </h2>
              <span className="text-gray-500 text-xs font-black uppercase tracking-widest">{watchlist.length} Saved</span>
            </div>

            {watchlist.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-32 bg-[#111111]/30 border border-white/5 rounded-[3rem] text-center p-6 backdrop-blur-sm">
                <Film size={48} className="text-gray-700 mb-4 stroke-1 animate-pulse" />
                <h4 className="text-white font-black text-lg uppercase tracking-tight">Your space is empty</h4>
                <p className="text-gray-500 text-xs font-bold leading-normal mt-1 max-w-sm uppercase tracking-wide">Add movies and series you love to your watchlist and they will appear here!</p>
                <Link to="/home" className="mt-6 bg-white hover:bg-white/90 text-black text-[10px] font-black uppercase tracking-widest px-6 py-3 rounded-full transition active:scale-95 shadow-md">
                  Explore Catalog
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6 tab-transition">
                {watchlist.map(item => {
                  const watchPath = item.content_type === 'tv' ? `/watch/tv/${item.content_id}` : `/watch/movie/${item.content_id}`;
                  return (
                    <div key={item.id} className="group relative cursor-pointer">
                      <Link to={watchPath} state={{ title: item.title, poster: item.poster, year: item.year }}>
                        {/* Widescreen/Poster Box */}
                        <div className="relative aspect-[2/3] overflow-hidden rounded-2xl bg-[#161616] border border-white/5">
                          <img src={item.poster || 'https://placehold.co/300x450/1a1a1a/666?text=No+Poster'} alt={item.title}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                          
                          {/* Top-Right Remove Button */}
                          <button 
                            onClick={(e) => handleDeleteWatchlistItem(e, item)}
                            className="absolute top-3 right-3 bg-black/60 hover:bg-red-500/20 backdrop-blur-md text-gray-400 hover:text-red-400 p-2.5 rounded-full border border-white/10 transition-all duration-300 active:scale-90 z-20 flex items-center justify-center shadow-lg"
                            title="Remove from watchlist"
                          >
                            <Trash2 size={12} />
                          </button>

                          {/* Hover Play Button */}
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                            <div className="w-12 h-12 bg-white text-black rounded-full flex items-center justify-center transform scale-90 group-hover:scale-100 transition-transform duration-300 shadow-xl shadow-white/20">
                              <Play size={20} className="fill-black stroke-black translate-x-0.5" />
                            </div>
                          </div>
                        </div>

                        {/* Title Info */}
                        <div className="mt-3">
                          <h3 className="text-white font-bold text-sm truncate group-hover:text-white/80 transition-colors uppercase tracking-tight">{item.title}</h3>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-gray-500 text-[10px] font-black uppercase tracking-widest">{item.content_type === 'tv' ? 'TV Show' : 'Movie'}</span>
                            <div className="w-1 h-1 rounded-full bg-gray-700" />
                            <span className="text-gray-500 text-xs font-bold">{item.year || 'N/A'}</span>
                          </div>
                        </div>
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Tab 2: Settings & History */}
        {activeTab === 'settings' && (
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            
            {/* Theme & Profile Settings Panel */}
            <div className="space-y-6 lg:col-span-1">
              <div className="bg-[#111111]/30 border border-white/5 rounded-[2.5rem] p-6 lg:p-8 backdrop-blur-sm">
                <h3 className="text-white font-black uppercase tracking-widest text-[10px] mb-6 flex items-center gap-2">
                  <Palette size={16} /> Global Theme Styling
                </h3>

                {/* Accent Theme Selectors */}
                <div className="space-y-3">
                  <button 
                    onClick={() => handleThemeChange('obsidian')}
                    className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all duration-300 active:scale-95 ${
                      activeTheme === 'obsidian'
                        ? 'bg-white/10 text-white border-white/20 shadow-[0_0_15px_rgba(255,255,255,0.06)]'
                        : 'bg-white/[0.02] border-white/5 text-gray-500 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className="text-xs font-black uppercase tracking-widest">Midnight Obsidian</span>
                    <div className="w-4 h-4 rounded-full bg-white border border-white/20 shadow-[0_0_10px_rgba(255,255,255,0.5)]" />
                  </button>

                  <button 
                    onClick={() => handleThemeChange('emerald')}
                    className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all duration-300 active:scale-95 ${
                      activeTheme === 'emerald'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.08)]'
                        : 'bg-white/[0.02] border-white/5 text-gray-500 hover:text-emerald-400 hover:bg-emerald-500/[0.02]'
                    }`}
                  >
                    <span className="text-xs font-black uppercase tracking-widest">Emerald Aurora</span>
                    <div className="w-4 h-4 rounded-full bg-[#10b981] border border-emerald-400/20 shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                  </button>

                  <button 
                    onClick={() => handleThemeChange('amethyst')}
                    className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all duration-300 active:scale-95 ${
                      activeTheme === 'amethyst'
                        ? 'bg-purple-500/10 text-purple-400 border-purple-500/30 shadow-[0_0_15px_rgba(168,85,247,0.08)]'
                        : 'bg-white/[0.02] border-white/5 text-gray-500 hover:text-purple-400 hover:bg-purple-500/[0.02]'
                    }`}
                  >
                    <span className="text-xs font-black uppercase tracking-widest">Amethyst Purple</span>
                    <div className="w-4 h-4 rounded-full bg-[#a855f7] border border-purple-400/20 shadow-[0_0_10px_rgba(168,85,247,0.5)]" />
                  </button>
                </div>
              </div>

              {/* Milestone Achievements */}
              <div className="bg-[#111111]/30 border border-white/5 rounded-[2.5rem] p-6 lg:p-8 backdrop-blur-sm">
                <h3 className="text-white font-black uppercase tracking-widest text-[10px] mb-6 flex items-center gap-2">
                  <Crown size={16} /> Cinephile Achievements
                </h3>
                <div className="grid grid-cols-2 gap-3.5">
                  {milestones.map((m, idx) => (
                    <div 
                      key={idx} 
                      className={`p-3 rounded-2xl border transition-all duration-300 flex flex-col items-center text-center ${
                        m.unlocked 
                          ? 'bg-white/[0.02] border-white/10 shadow-[0_4px_15px_rgba(255,255,255,0.02)]' 
                          : 'bg-black/40 border-white/5 opacity-40'
                      }`}
                      title={m.desc}
                    >
                      <span className="text-xl mb-1.5">{m.icon}</span>
                      <span className="text-white text-[10px] font-black uppercase tracking-widest truncate w-full">{m.name}</span>
                      <span className="text-gray-500 text-[8px] font-medium mt-0.5 uppercase tracking-wide leading-tight">{m.unlocked ? 'Unlocked' : 'Locked'}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Log Out */}
              <button 
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-3 bg-[#111111]/30 border border-white/5 hover:border-red-500/30 text-gray-500 hover:text-red-400 py-4 rounded-3xl text-xs font-black uppercase tracking-widest transition active:scale-95 shadow-md backdrop-blur-sm"
              >
                <LogOut size={16} /> Sign Out Account
              </button>
            </div>

            {/* Interactive Circular Progress Watch History */}
            <div className="lg:col-span-2">
              <div className="bg-[#111111]/30 border border-white/5 rounded-[2.5rem] p-6 lg:p-8 backdrop-blur-sm h-full flex flex-col">
                <h3 className="text-white font-black uppercase tracking-widest text-[10px] mb-6 flex items-center gap-2">
                  <Clock size={16} /> Interactive Playback History
                </h3>

                {history.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center py-20 text-center">
                    <Clock size={36} className="text-gray-700 mb-3 stroke-1" />
                    <span className="text-gray-500 text-xs font-black uppercase tracking-wide leading-normal">No watch history detected</span>
                  </div>
                ) : (
                  <div className="space-y-3.5 max-h-[500px] overflow-y-auto pr-2 scrollbar-hide">
                    {history.map(item => {
                      const watchPath = item.content_type === 'tv'
                        ? `/watch/tv/${item.content_id}/${item.season || 1}/${item.episode || 1}`
                        : `/watch/movie/${item.content_id}`;
                      
                      const percentage = Math.round(Math.min((item.progress / item.duration) * 100, 100)) || 0;
                      
                      // Circular SVG Ring Math
                      const radius = 18;
                      const circumference = 2 * Math.PI * radius;
                      const strokeDashoffset = circumference - (percentage / 100) * circumference;

                      return (
                        <Link 
                          key={`${item.content_type}-${item.content_id}-${item.season || 0}-${item.episode || 0}`}
                          to={watchPath}
                          state={{ title: item.title, poster: item.poster, year: item.year }}
                          className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.01] hover:bg-white/[0.04] border border-white/5 hover:border-white/10 transition-all duration-300 group"
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            {item.poster ? (
                              <img src={item.poster} alt="" className="w-10 h-14 object-cover rounded-xl shadow-lg border border-white/5" />
                            ) : (
                              <div className="w-10 h-14 bg-white/5 rounded-xl border border-white/5" />
                            )}
                            <div className="min-w-0">
                              <h4 className="text-white text-sm font-bold truncate group-hover:text-white/90 transition-colors uppercase tracking-tight leading-tight">{item.title}</h4>
                              <p className="text-gray-500 text-[9px] font-black uppercase tracking-wider mt-1">
                                {item.content_type === 'tv' ? `Season ${item.season} · Ep ${item.episode}` : item.year || ''}
                              </p>
                            </div>
                          </div>

                          {/* Dynamic Circular Progress Indicator */}
                          <div className="flex items-center gap-3.5 flex-shrink-0">
                            <span className="text-[11px] font-black text-gray-500 group-hover:text-white transition-colors">{percentage}%</span>
                            <div className="relative w-11 h-11 flex items-center justify-center">
                              {/* Background SVG Ring */}
                              <svg className="w-full h-full transform -rotate-90">
                                <circle 
                                  cx="22" 
                                  cy="22" 
                                  r={radius} 
                                  stroke="rgba(255,255,255,0.05)" 
                                  strokeWidth="3.5" 
                                  fill="transparent" 
                                />
                                <circle 
                                  cx="22" 
                                  cy="22" 
                                  r={radius} 
                                  stroke="var(--accent-hex)" 
                                  strokeWidth="3.5" 
                                  fill="transparent" 
                                  strokeDasharray={circumference}
                                  strokeDashoffset={strokeDashoffset}
                                  strokeLinecap="round"
                                  className="transition-all duration-1000 ease-out"
                                />
                              </svg>
                              <Play size={12} className="absolute text-white stroke-white fill-white translate-x-[1px] opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

          </section>
        )}

      </div>

      {showAvatarModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 animate-in fade-in duration-300" onClick={() => setShowAvatarModal(false)}>
          <div className="absolute inset-0 bg-black/85 backdrop-blur-md" />
          <div 
            className="relative bg-[#0c0c0c] border border-white/10 rounded-[3rem] p-8 lg:p-10 max-w-lg w-full shadow-2xl animate-in zoom-in-95 duration-300 flex flex-col gap-6"
            onClick={e => e.stopPropagation()}
          >
            <div>
              <h3 className="text-white font-black text-2xl uppercase tracking-tighter mb-1.5 flex items-center gap-2">
                Select Your Avatar
              </h3>
              <p className="text-gray-500 text-xs font-bold uppercase tracking-wide">Choose a premium neon identity monogram</p>
            </div>
            
            <div className="grid grid-cols-3 gap-4 py-2">
              {AVATARS.map((avatar, idx) => (
                <button
                  key={avatar.id}
                  onClick={() => {
                    setSelectedAvatarIdx(idx);
                    localStorage.setItem('jflix_active_avatar', idx.toString());
                    setShowAvatarModal(false);
                  }}
                  className={`p-4 rounded-3xl border flex flex-col items-center justify-center gap-2 transition-all duration-300 active:scale-95 group ${
                    selectedAvatarIdx === idx
                      ? 'bg-white/5 border-white/20 shadow-lg'
                      : 'bg-white/[0.01] border-white/5 hover:border-white/10 hover:bg-white/[0.03]'
                  }`}
                >
                  <div 
                    className="w-12 h-12 rounded-full flex items-center justify-center border transition-all duration-300 group-hover:scale-105"
                    style={{ 
                      borderColor: selectedAvatarIdx === idx ? avatar.color : 'rgba(255,255,255,0.08)',
                      backgroundColor: 'rgba(22,22,22,0.8)',
                      boxShadow: selectedAvatarIdx === idx ? `0 0 12px ${avatar.color}35` : 'none'
                    }}
                  >
                    <span 
                      className="text-lg font-black uppercase tracking-tighter"
                      style={{ color: avatar.color }}
                    >
                      {avatar.initials}
                    </span>
                  </div>
                  <span className="text-white text-[9px] font-black uppercase tracking-widest text-center truncate w-full">{avatar.name}</span>
                </button>
              ))}
            </div>

            <button 
              onClick={() => setShowAvatarModal(false)}
              className="w-full bg-white hover:bg-white/95 text-black font-black uppercase tracking-widest py-3.5 rounded-full transition active:scale-95 shadow-md text-xs"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default AccountPage;
