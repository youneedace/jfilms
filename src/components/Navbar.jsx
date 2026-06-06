import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Home, 
  Film, 
  Tv, 
  Search,
  Sparkles,
  Compass,
  Heart,
  BookOpen,
  Menu,
  X
} from 'lucide-react';

const DiscordIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M20.317 4.37a19.791 19.791 0 00-4.885-1.515.074.074 0 00-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 00-5.487 0 12.64 12.64 0 00-.617-1.25.077.077 0 00-.079-.037A19.736 19.736 0 003.677 4.37a.07.07 0 00-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 00.031.057 19.9 19.9 0 005.993 3.03.078.078 0 00.084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.094 13.094 0 01-1.873-.894.077.077 0 01-.008-.128c.126-.093.252-.19.372-.287a.075.075 0 01.077-.011c3.92 1.793 8.18 1.793 12.061 0a.073.073 0 01.078.009c.12.099.246.195.373.289a.077.077 0 01-.006.127 12.299 12.299 0 01-1.873.894.077.077 0 00-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 00.084.028 19.839 19.839 0 006.002-3.03.077.077 0 00.032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 00-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.156-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.156 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.156-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.156 2.418z"/>
  </svg>
);

function Navbar({ onSearchClick }) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  const desktopItems = [
    { icon: <Home size={20} />, label: 'Home', path: '/home' },
    { icon: <Film size={20} />, label: 'Movies', path: '/movies' },
    { icon: <Tv size={20} />, label: 'Series', path: '/tvshows' },
    { icon: <Compass size={20} />, label: 'Anime', path: '/anime' },
    { icon: <Heart size={20} />, label: 'KDrama', path: '/kdrama' },
    { icon: <BookOpen size={20} />, label: 'Comics', path: '/comics' },
    { icon: <Sparkles size={20} />, label: 'Support', path: '/support' },
    { icon: <DiscordIcon size={20} />, label: 'Discord', url: 'https://discord.gg/ZZY54RWU7S' },
    { icon: <Search size={20} />, label: 'Search', onClick: onSearchClick },
  ];

  const mobileItems = [
    { icon: <Home size={20} />, label: 'Home', path: '/home' },
    { icon: <Film size={20} />, label: 'Movies', path: '/movies' },
    { icon: <Tv size={20} />, label: 'Series', path: '/tvshows' },
    { icon: <DiscordIcon size={20} />, label: 'Discord', url: 'https://discord.gg/ZZY54RWU7S' },
    { icon: <Search size={20} />, label: 'Search', onClick: onSearchClick },
    { icon: <Menu size={20} />, label: 'More', onClick: () => setIsDrawerOpen(true) },
  ];

  const drawerItems = [
    { 
      icon: <Compass size={22} />, 
      label: 'Anime', 
      path: '/anime', 
      color: 'from-purple-500/10 to-indigo-500/10 hover:from-purple-500/20 hover:to-indigo-500/20 border-purple-500/20' 
    },
    { 
      icon: <Heart size={22} />, 
      label: 'KDrama', 
      path: '/kdrama', 
      color: 'from-pink-500/10 to-red-500/10 hover:from-pink-500/20 hover:to-red-500/20 border-pink-500/20' 
    },
    { 
      icon: <BookOpen size={22} />, 
      label: 'Comics', 
      path: '/comics', 
      color: 'from-blue-500/10 to-cyan-500/10 hover:from-blue-500/20 hover:to-cyan-500/20 border-blue-500/20' 
    },
    { 
      icon: <Sparkles size={22} />, 
      label: 'Support', 
      path: '/support', 
      color: 'from-amber-500/10 to-orange-500/10 hover:from-amber-500/20 hover:to-orange-500/20 border-amber-500/20' 
    },
  ];

  const renderItemContent = (item, isActiveItem) => (
    <div className="flex flex-col items-center gap-0 drop-shadow-[0_2px_5px_rgba(0,0,0,0.9)]">
      <div className={`p-2 rounded-full transition-all duration-300 ${
        isActiveItem ? 'bg-white/10 text-white scale-100 shadow-[0_0_20px_rgba(255,255,255,0.1)]' : 'text-gray-500 hover:text-white'
      }`}>
        {item.icon}
      </div>
      <span className={`text-[8px] font-black uppercase tracking-widest transition-colors ${
        isActiveItem ? 'text-white' : 'text-gray-600'
      }`}>
        {item.label}
      </span>
    </div>
  );

  return (
    <>
      {/* Desktop Navigation Bar */}
      <div className="hidden md:block fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] w-[92%] max-w-xl">
        <div className="bg-[#0a0a0a]/90 backdrop-blur-3xl border border-white/15 rounded-[2rem] p-1.5 flex items-center justify-between shadow-none">
          {desktopItems.map((item) => {
            const isItemActive = item.path && isActive(item.path);
            if (item.url) {
              return (
                <a key={item.label} href={item.url} target="_blank" rel="noopener noreferrer" className="flex-1 outline-none focus:outline-none select-none">
                  {renderItemContent(item, false)}
                </a>
              );
            }
            if (item.path) {
              return (
                <Link key={item.label} to={item.path} className="flex-1 outline-none focus:outline-none select-none">
                  {renderItemContent(item, isItemActive)}
                </Link>
              );
            }
            return (
              <button key={item.label} onClick={item.onClick} className="flex-1 outline-none focus:outline-none select-none">
                {renderItemContent(item, false)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Navigation Bar */}
      <div className="block md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] w-[92%] max-w-sm">
        <div className="bg-[#0a0a0a]/90 backdrop-blur-3xl border border-white/15 rounded-[2rem] p-1.5 flex items-center justify-between shadow-none">
          {mobileItems.map((item) => {
            const isItemActive = item.path && isActive(item.path);
            if (item.url) {
              return (
                <a key={item.label} href={item.url} target="_blank" rel="noopener noreferrer" className="flex-1 outline-none focus:outline-none select-none">
                  {renderItemContent(item, false)}
                </a>
              );
            }
            if (item.path) {
              return (
                <Link key={item.label} to={item.path} className="flex-1 outline-none focus:outline-none select-none">
                  {renderItemContent(item, isItemActive)}
                </Link>
              );
            }
            return (
              <button key={item.label} onClick={item.onClick} className="flex-1 outline-none focus:outline-none select-none">
                {renderItemContent(item, false)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Drawer Overlay Backdrop */}
      {isDrawerOpen && (
        <div 
          className="fixed inset-0 z-[65] bg-black/60 backdrop-blur-sm transition-opacity duration-300 animate-in fade-in"
          onClick={() => setIsDrawerOpen(false)}
        />
      )}

      {/* Sliding Bottom Drawer */}
      <div 
        className={`fixed bottom-0 left-0 right-0 z-[70] bg-[#0d0d0f]/95 border-t border-white/10 rounded-t-[2.5rem] p-6 pb-12 backdrop-blur-2xl transition-all duration-300 ease-out transform ${
          isDrawerOpen 
            ? 'translate-y-0 opacity-100 shadow-[0_-15px_40px_rgba(0,0,0,0.8)]' 
            : 'translate-y-[110%] opacity-0 pointer-events-none shadow-none'
        }`}
      >
        {/* Pull Handle Bar */}
        <div className="w-12 h-1.5 bg-white/10 rounded-full mx-auto mb-6" onClick={() => setIsDrawerOpen(false)} />

        {/* Drawer Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex flex-col">
            <span className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Browse Sections</span>
            <h3 className="text-white text-lg font-black uppercase tracking-tight">Explore JFilms</h3>
          </div>
          <button 
            onClick={() => setIsDrawerOpen(false)}
            className="p-2 rounded-full bg-white/5 border border-white/10 text-gray-400 hover:text-white transition-colors outline-none focus:outline-none select-none"
          >
            <X size={16} />
          </button>
        </div>

        {/* Categories Grid Layout */}
        <div className="grid grid-cols-2 gap-4">
          {drawerItems.map((item) => {
            const isItemActive = item.path && isActive(item.path);
            const content = (
              <div 
                className={`flex items-center gap-4 p-4 rounded-2xl border bg-gradient-to-br ${item.color} transition-all duration-300 select-none cursor-pointer ${
                  isItemActive ? 'border-white/30 text-white scale-[1.02]' : 'border-white/5 text-gray-400 hover:text-white'
                }`}
                onClick={() => setIsDrawerOpen(false)}
              >
                <div className={`p-2.5 rounded-xl ${isItemActive ? 'bg-white/10 text-white' : 'bg-black/40 text-gray-400'}`}>
                  {item.icon}
                </div>
                <div className="flex flex-col text-left">
                  <span className="text-xs font-black uppercase tracking-wider text-white">{item.label}</span>
                  <span className="text-[9px] text-gray-500 font-bold uppercase tracking-widest mt-0.5">Explore Feed</span>
                </div>
              </div>
            );

            return (
              <Link key={item.label} to={item.path} className="no-underline outline-none focus:outline-none select-none">
                {content}
              </Link>
            );
          })}
        </div>

        {/* Discord Server Invite Banner */}
        <a 
          href="https://discord.gg/ZZY54RWU7S" 
          target="_blank" 
          rel="noopener noreferrer" 
          className="mt-6 flex items-center justify-center gap-3 bg-gradient-to-r from-[#5865F2] to-[#4752C4] hover:from-[#4752C4] hover:to-[#3b45c2] text-white font-black uppercase tracking-widest py-3.5 px-6 rounded-2xl transition-all duration-300 transform hover:-translate-y-0.5 active:scale-95 active:translate-y-0 shadow-lg text-[10px] text-center outline-none focus:outline-none select-none"
          onClick={() => setIsDrawerOpen(false)}
        >
          <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24">
            <path d="M20.317 4.37a19.791 19.791 0 00-4.885-1.515.074.074 0 00-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 00-5.487 0 12.64 12.64 0 00-.617-1.25.077.077 0 00-.079-.037A19.736 19.736 0 003.677 4.37a.07.07 0 00-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 00.031.057 19.9 19.9 0 005.993 3.03.078.078 0 00.084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.094 13.094 0 01-1.873-.894.077.077 0 01-.008-.128c.126-.093.252-.19.372-.287a.075.075 0 01.077-.011c3.92 1.793 8.18 1.793 12.061 0a.073.073 0 01.078.009c.12.099.246.195.373.289a.077.077 0 01-.006.127 12.299 12.299 0 01-1.873.894.077.077 0 00-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 00.084.028 19.839 19.839 0 006.002-3.03.077.077 0 00.032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 00-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.156-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.156 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.156-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.156 2.418z"/>
          </svg>
          Join Our Discord Server
        </a>
      </div>
    </>
  );
}

export default Navbar;
