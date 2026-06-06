import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Home, Crown, ShieldAlert, Mail, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const hasVisited = localStorage.getItem('jfilms_has_visited') === 'true';
    if (user || hasVisited) {
      navigate('/home', { replace: true });
    }
  }, [user, navigate]);

  const handleShare = (platform) => {
    const shareUrl = window.location.origin;
    const shareText = "Enjoy movies and TV shows for free in HD on JFilms!";
    
    let url = '';
    if (platform === 'facebook') {
      url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
    } else if (platform === 'twitter') {
      url = `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`;
    } else if (platform === 'linkedin') {
      url = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;
    } else if (platform === 'telegram') {
      url = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`;
    } else if (platform === 'email') {
      url = `mailto:?subject=${encodeURIComponent("Check out JFilms")}&body=${encodeURIComponent(`${shareText}\n\n${shareUrl}`)}`;
    }
    
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col justify-between relative overflow-hidden font-sans">
      {/* Background Glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-yellow-400/5 rounded-full filter blur-[140px] pointer-events-none"></div>
      <div className="absolute bottom-10 left-10 w-[400px] h-[400px] bg-cyan-500/5 rounded-full filter blur-[120px] pointer-events-none"></div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-16 md:py-24 z-10 max-w-lg mx-auto w-full text-center">
        
        {/* Logo / Header */}
        <div className="mb-12 select-none flex flex-col items-center">
          <div className="w-28 h-28 md:w-36 md:h-36 relative mb-6 flex items-center justify-center">
            <img src="/logo.png?v=8" alt="JFilms Logo" className="w-full h-full object-contain drop-shadow-[0_4px_30px_rgba(255,255,255,0.08)] animate-pulse" />
          </div>
          <h1 className="text-3xl md:text-4xl font-black uppercase tracking-[0.25em] text-white mt-2 mb-3 bg-gradient-to-b from-white to-gray-400 bg-clip-text text-transparent">
            Welcome to JFilms
          </h1>
          <p className="text-gray-500 text-[10px] md:text-xs font-black uppercase tracking-[0.18em] flex flex-wrap items-center justify-center gap-2 md:gap-3 mt-2">
            <span>No Advertisements</span>
            <span className="text-white/20">•</span>
            <span>No tracking</span>
            <span className="text-white/20">•</span>
            <span>No malware</span>
            <span className="text-white/20">•</span>
            <span>No viruses</span>
          </p>
        </div>

        {/* Buttons Portal Container */}
        <div className="flex flex-col gap-5 w-full max-w-[340px] px-2">
          {/* Continue Button */}
          <Link 
            to="/home" 
            onClick={() => localStorage.setItem('jfilms_has_visited', 'true')}
            className="group flex items-center justify-center gap-3 bg-white hover:bg-gray-100 text-black font-black uppercase tracking-[0.15em] py-4 px-6 rounded-full transition-all duration-300 transform hover:-translate-y-0.5 active:scale-95 active:translate-y-0 shadow-[0_4px_25px_rgba(255,255,255,0.08)] text-[11px] text-center"
          >
            <Home size={14} className="group-hover:scale-110 transition-transform duration-300" />
            Continue to the Home Page
          </Link>

          {/* VIP Login Button */}
          <Link 
            to="/login" 
            className="group flex items-center justify-center gap-3 bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-black font-black uppercase tracking-[0.15em] py-4 px-6 rounded-full transition-all duration-300 transform hover:-translate-y-0.5 active:scale-95 active:translate-y-0 shadow-[0_4px_25px_rgba(234,179,8,0.2)] text-[11px] text-center"
          >
            <Crown size={14} className="group-hover:scale-110 transition-transform duration-300" />
            VIP Login
          </Link>
        </div>

        {/* Domain Alert Info Text */}
        <div className="mt-14 max-w-sm text-center px-4">
          <p className="text-[10px] text-gray-500 font-semibold leading-relaxed flex items-center justify-center gap-1.5 flex-wrap">
            <ShieldAlert size={12} className="text-yellow-500/70" />
            <span>This domain (jfilms.net) is one of the Official JFilms domains.</span>
            <span className="text-gray-400 font-bold">Please be aware of fake/copycat sites.</span>
          </p>
        </div>
      </div>

      {/* Portal Footer */}
      <footer className="w-full bg-[#0d0d0d] border-t border-white/5 py-6 px-4 md:px-8 z-10">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          
          {/* Footer Left: Links */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] font-black uppercase tracking-widest text-gray-500 text-center md:text-left justify-center md:justify-start">
            <Link to="/support" className="hover:text-white transition-colors duration-200">F.A.Q.</Link>
            <span className="text-gray-800 select-none">•</span>
            <Link to="/vip" className="hover:text-white transition-colors duration-200">Become a VIP User</Link>
            <span className="text-gray-800 select-none">•</span>
            <Link to="/dmca" className="hover:text-white transition-colors duration-200">DMCA</Link>
            <span className="text-gray-800 select-none">•</span>
            <a href="https://discord.gg/ZZY54RWU7S" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors duration-200 text-indigo-400">Join our Discord</a>
          </div>

          {/* Footer Center: Social share buttons */}
          <div className="flex items-center gap-3">
            <span className="text-[9px] font-black uppercase tracking-wider text-gray-600 hidden lg:inline select-none">Share:</span>
            <button onClick={() => handleShare('facebook')} className="w-8 h-8 rounded-full bg-white/5 hover:bg-blue-600 text-gray-400 hover:text-white flex items-center justify-center transition-all duration-300 border border-white/5 hover:border-blue-500 hover:scale-110 active:scale-95 shadow-md" title="Share on Facebook">
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z"/></svg>
            </button>
            <button onClick={() => handleShare('twitter')} className="w-8 h-8 rounded-full bg-white/5 hover:bg-sky-500 text-gray-400 hover:text-white flex items-center justify-center transition-all duration-300 border border-white/5 hover:border-sky-400 hover:scale-110 active:scale-95 shadow-md" title="Share on Twitter">
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/></svg>
            </button>
            <button onClick={() => handleShare('linkedin')} className="w-8 h-8 rounded-full bg-white/5 hover:bg-blue-700 text-gray-400 hover:text-white flex items-center justify-center transition-all duration-300 border border-white/5 hover:border-blue-600 hover:scale-110 active:scale-95 shadow-md" title="Share on LinkedIn">
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.779-1.75-1.75s.784-1.75 1.75-1.75 1.75.779 1.75 1.75-.784 1.75-1.75 1.75zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>
            </button>
            <button onClick={() => handleShare('telegram')} className="w-8 h-8 rounded-full bg-white/5 hover:bg-sky-600 text-gray-400 hover:text-white flex items-center justify-center transition-all duration-300 border border-white/5 hover:border-sky-500 hover:scale-110 active:scale-95 shadow-md" title="Share on Telegram">
              <Send size={12} />
            </button>
            <button onClick={() => handleShare('email')} className="w-8 h-8 rounded-full bg-white/5 hover:bg-emerald-600 text-gray-400 hover:text-white flex items-center justify-center transition-all duration-300 border border-white/5 hover:border-emerald-500 hover:scale-110 active:scale-95 shadow-md" title="Share via Email">
              <Mail size={12} />
            </button>
          </div>

          {/* Footer Right: Copyright */}
          <div className="text-[10px] font-bold text-gray-600 uppercase tracking-widest select-none flex items-center justify-center md:justify-end gap-1.5">
            <span>© 2026</span>
            <img src="/logo.png?v=8" alt="JFilms Logo" className="h-6 w-auto object-contain" />
            <span className="text-gray-400">JFilms</span>
            <span>. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
