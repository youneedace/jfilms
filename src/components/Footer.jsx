import { Link } from 'react-router-dom';
import { Mail, Send, ArrowUpCircle } from 'lucide-react';

function Footer() {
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

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="w-full bg-[#0d0d0d] border-t border-white/5 pt-8 pb-28 px-4 md:px-8 mt-auto z-10">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 items-center gap-8">
        
        {/* Left Column: Navigation Links */}
        <div className="flex flex-col items-center md:items-start gap-2.5 text-[11px] font-black uppercase tracking-widest text-gray-500">
          <Link to="/support" className="hover:text-white transition-colors duration-200 flex items-center gap-1.5">
            <span className="text-gray-700 font-bold">•</span> F.A.Q.
          </Link>
          <Link to="/vip" className="hover:text-white transition-colors duration-200 flex items-center gap-1.5">
            <span className="text-gray-700 font-bold">•</span> Become a VIP User
          </Link>
          <Link to="/dmca" className="hover:text-white transition-colors duration-200 flex items-center gap-1.5">
            <span className="text-gray-700 font-bold">•</span> DMCA
          </Link>
          <a href="https://discord.gg/ZZY54RWU7S" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors duration-200 flex items-center gap-1.5 text-indigo-400">
            <span className="text-gray-700 font-bold">•</span> Join our Discord
          </a>
        </div>

        {/* Center Column: Social & Copyright */}
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 select-none">
            Tell your friends about us.
          </span>
          
          {/* Social share buttons */}
          <div className="flex items-center gap-2.5">
            <button 
              onClick={() => handleShare('facebook')} 
              className="w-8 h-8 rounded-full bg-white/5 hover:bg-blue-600 text-gray-400 hover:text-white flex items-center justify-center transition-all duration-300 border border-white/5 hover:border-blue-500 hover:scale-110 active:scale-95 shadow-md" 
              title="Share on Facebook"
            >
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z"/>
              </svg>
            </button>
            <button 
              onClick={() => handleShare('twitter')} 
              className="w-8 h-8 rounded-full bg-white/5 hover:bg-sky-500 text-gray-400 hover:text-white flex items-center justify-center transition-all duration-300 border border-white/5 hover:border-sky-400 hover:scale-110 active:scale-95 shadow-md" 
              title="Share on Twitter"
            >
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
              </svg>
            </button>
            <button 
              onClick={() => handleShare('linkedin')} 
              className="w-8 h-8 rounded-full bg-white/5 hover:bg-blue-700 text-gray-400 hover:text-white flex items-center justify-center transition-all duration-300 border border-white/5 hover:border-blue-600 hover:scale-110 active:scale-95 shadow-md" 
              title="Share on LinkedIn"
            >
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.779-1.75-1.75s.784-1.75 1.75-1.75 1.75.779 1.75 1.75-.784 1.75-1.75 1.75zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
              </svg>
            </button>
            <button 
              onClick={() => handleShare('telegram')} 
              className="w-8 h-8 rounded-full bg-white/5 hover:bg-sky-600 text-gray-400 hover:text-white flex items-center justify-center transition-all duration-300 border border-white/5 hover:border-sky-500 hover:scale-110 active:scale-95 shadow-md" 
              title="Share on Telegram"
            >
              <Send size={12} />
            </button>
            <button 
              onClick={() => handleShare('email')} 
              className="w-8 h-8 rounded-full bg-white/5 hover:bg-emerald-600 text-gray-400 hover:text-white flex items-center justify-center transition-all duration-300 border border-white/5 hover:border-emerald-500 hover:scale-110 active:scale-95 shadow-md" 
              title="Share via Email"
            >
              <Mail size={12} />
            </button>
          </div>

          {/* Copyright line */}
          <div className="text-[10px] font-bold text-gray-600 uppercase tracking-widest select-none flex items-center justify-center gap-1.5 mt-1">
            <span>© 2026</span>
            <img src="/logo.png?v=8" alt="JFilms Logo" className="h-6 w-auto object-contain" />
            <span className="text-gray-400">JFilms</span>
            <span>. All rights reserved.</span>
          </div>
        </div>

        {/* Right Column: Scroll to Top */}
        <div className="flex justify-center md:justify-end">
          <button 
            onClick={scrollToTop} 
            className="group flex items-center justify-center p-1.5 rounded-full text-gray-500 hover:text-white hover:bg-white/5 transition-all duration-300 active:scale-90"
            title="Back to Top"
          >
            <ArrowUpCircle size={32} className="stroke-[1.5]" />
          </button>
        </div>

      </div>
    </footer>
  );
}

export default Footer;
