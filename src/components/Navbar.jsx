import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Home, 
  Film, 
  Tv, 
  LogOut, 
  User,
  Zap,
  Crown,
  Menu,
  X,
  DownloadCloud,
  Wand2
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isVip } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstallable, setIsInstallable] = useState(false);

  // PWA Install Logic
  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Check if already in standalone mode
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstallable(false);
    }

    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) {
      // Fallback for iOS
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
      if (isIOS) {
        alert('To install JFilms on iPhone: Tap the Share button below and then select "Add to Home Screen"');
      }
      return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstallable(false);
    }
    setDeferredPrompt(null);
  };

  // Close menu on navigation
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  const handleLogout = () => { logout(); navigate('/home'); };

  const menuItems = [
    { icon: <Home size={20} />, label: 'Home', path: '/home' },
    { icon: <Film size={20} />, label: 'Movie', path: '/movies' },
    { icon: <Tv size={20} />, label: 'TV Shows', path: '/tvshows' },
    { icon: <Wand2 size={20} className="text-purple-400" />, label: 'AI Editor', path: '/ai-editor' },
    { icon: <Crown size={20} className="text-yellow-400" />, label: 'VIP', path: '/vip' },
  ];

  const categories = [
    { label: 'Movies', path: '/movies' },
    { label: 'TV shows', path: '/tvshows' },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <>
      {/* Mobile Toggle */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-5 left-4 z-[70] p-2 bg-primary rounded-xl text-white shadow-lg shadow-primary/20"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[50] lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      <nav className={`fixed left-0 top-0 h-full w-64 bg-[#0a0a0a] border-r border-gray-800 flex flex-col z-[55] overflow-y-auto scrollbar-hide transition-transform duration-300 lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {/* Logo */}
        <div className="p-6 mb-2">
          <Link to="/home" className="flex items-center space-x-3 group">
            <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center group-hover:bg-black/80 transition-colors overflow-hidden">
              <img src="/logo.png?v=1.1" alt="JFilms" className="w-full h-full object-contain mix-blend-screen" />
            </div>
            <span className="text-white text-2xl font-black tracking-tighter uppercase">JFilms</span>
          </Link>
        </div>

        {/* Main Menu */}
        <div className="px-4 space-y-1 mb-8">
          <p className="px-4 text-[10px] font-black text-gray-600 uppercase tracking-[0.2em] mb-4">Menu</p>
          {menuItems.map((item) => (
            <Link
              key={item.label}
              to={item.path}
              className={`flex items-center space-x-4 px-4 py-3 rounded-xl transition-all duration-200 group ${
                isActive(item.path) 
                  ? 'bg-primary/10 text-primary' 
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <span className={`${isActive(item.path) ? 'text-primary' : 'group-hover:text-white'}`}>
                {item.icon}
              </span>
              <span className="text-sm font-bold uppercase tracking-wide">{item.label}</span>
            </Link>
          ))}
        </div>

        {/* Categories */}
        <div className="px-4 space-y-1 mb-8">
          <p className="px-4 text-[10px] font-black text-gray-600 uppercase tracking-[0.2em] mb-4">Categories</p>
          {categories.map((cat) => (
            <Link
              key={cat.label}
              to={cat.path}
              className="flex items-center space-x-4 px-4 py-2 text-gray-400 hover:text-white transition-colors group"
            >
              <div className="w-1 h-1 rounded-full bg-gray-700 group-hover:bg-primary transition-colors" />
              <span className="text-sm font-bold uppercase tracking-wide">{cat.label}</span>
            </Link>
          ))}
        </div>

        {/* Install Button (PWA) */}
        {(isInstallable || (/iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream && !window.matchMedia('(display-mode: standalone)').matches)) && (
          <div className="px-4 mb-8">
            <button 
              onClick={handleInstall}
              className="w-full flex items-center space-x-4 px-4 py-3 rounded-xl bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-white transition-all group shadow-lg shadow-primary/5"
            >
              <DownloadCloud size={20} className="group-hover:scale-110 transition-transform" />
              <span className="text-sm font-bold uppercase tracking-wide">Install App</span>
            </button>
          </div>
        )}

        {/* Bottom Profile/Auth */}
        <div className="mt-auto p-4 border-t border-gray-800/50">
          {user ? (
            <div className="space-y-1">
               <Link
                to="/account"
                className={`flex items-center space-x-4 px-4 py-3 rounded-xl transition-all duration-200 text-gray-400 hover:text-white hover:bg-white/5 ${
                  isActive('/account') ? 'bg-primary/10 text-primary' : ''
                }`}
              >
                <User size={20} />
                <span className="text-sm font-bold truncate flex-1 lowercase">{user.email.split('@')[0]}</span>
                <img src="/logo.png?v=1.1" alt="" className="w-4 h-4 object-contain mix-blend-screen" />
              </Link>
              <button
                onClick={handleLogout}
                className="flex items-center space-x-4 px-4 py-3 rounded-xl transition-all duration-200 text-gray-400 hover:text-red-400 hover:bg-red-400/5 w-full text-left group"
              >
                <LogOut size={20} className="group-hover:text-red-400" />
                <span className="text-sm font-bold uppercase tracking-wide">Sign Out</span>
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="flex items-center space-x-4 px-4 py-3 rounded-xl bg-primary text-white hover:bg-teal-600 transition-all duration-200 shadow-lg shadow-primary/20"
            >
              <LogOut size={20} className="rotate-180" />
              <span className="text-sm font-bold uppercase tracking-wide">Sign In</span>
            </Link>
          )}
        </div>
      </nav>
    </>
  );
}

export default Navbar;
