import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, ChevronDown, Search, Mail, ArrowLeft } from 'lucide-react';

const FAQS = [
  {
    q: "What is JFilms?",
    a: "JFilms is a premium movie and TV show streaming catalog. We pay licensing, server, and content fees to locate and host the absolute best HD quality streams available for our community."
  },
  {
    q: "How do I donate and get VIP Access?",
    a: "To become a VIP user and support JFilms, visit our VIP Page. We offer various packages (30 days, 90 days, 180 days, and 2 years). VIP access is activated instantly after payment. We do not use automatic rebilling/subscriptions."
  },
  {
    q: "Can I use Google Chromecast or Apple Airplay to cast to my TV?",
    a: "Yes! You can cast using Google Chromecast (using Chrome or other Chromium browsers on Android/Windows/macOS) or Apple Airplay (using Safari browser on iOS/macOS). Subtitles are currently not supported when casting due to protocol restrictions."
  },
  {
    q: "What do all the different Icons mean?",
    a: "👑 VIP: Content restricted to VIP members (such as releases older than 6 months or TV episodes older than 3 months, or when servers are under full load).\n🎬 Movie / 📺 TV: Indicator for media category.\n🔥 Popular / Trending: Content currently highly viewed by the community."
  },
  {
    q: "When will Movie X or Episode Y or TV Show Z be available?",
    a: "We update our library daily with the latest releases. New movies and TV show episodes are typically added within hours of their official digital/web release. If a movie is currently only in theaters, we try our absolute best to locate the highest quality source available, even if it is a CAM version first, and upgrade it to HD as soon as possible."
  },
  {
    q: "Why is Episode X missing?",
    a: "If an episode is missing, it usually means it has not aired yet or we haven't successfully sourced a high-quality, reliable HD stream for it yet. If an episode aired more than 24 hours ago and is still missing, please contact support and we will find it for you."
  },
  {
    q: "Why is a Video is not loading?",
    a: "If a video fails to load, try refreshing the page or switching to a different streaming server using the server list below the video player. In some cases, clearing your browser cache or disabling adblockers/extensions that might block the media requests can help."
  },
  {
    q: "Why isn't there a HD version of this video?",
    a: "We are committed to providing the absolute best HD streaming quality. For very new theater releases, only CAM quality may be available initially. As soon as the official digital HD version is released, we instantly purchase and update our servers to provide the 1080p/720p HD version."
  },
  {
    q: "Why is there no sound?",
    a: "If there is no sound, check if the video player is muted (the volume icon in the player controls). In some cases, browsers like Safari/Chrome block auto-play audio by default. Tap/click on the player to activate audio. If only one server has no sound, switch to a different stream server."
  },
  {
    q: "Why is the Video stuttering, buffering or randomly stopping?",
    a: "Buffering occurs when your internet connection speed is slower than the video stream bitrate, or when the connection to the streaming server is congested. Try switching to a different server, choosing a lower resolution quality, or ensuring no background downloads are consuming your bandwidth."
  },
  {
    q: "Why is the Video switching to a lower quality all of a sudden?",
    a: "The player features auto-adaptive streaming. If your internet bandwidth drops, the player automatically reduces the video resolution to prevent buffering or stuttering. You can override this by clicking the quality selector gear icon and selecting a fixed resolution (e.g. 1080p or 720p)."
  },
  {
    q: "When I change the quality of a video, nothing happens.",
    a: "When you manually lock a resolution, it may take 5–10 seconds for the new quality segment to buffer and replace the existing stream segments in the player queue. Please be patient after changing the quality."
  },
  {
    q: "Why isn't the video starting at the beginning?",
    a: "JFilms automatically remembers your playback position. If you previously started watching a movie or TV show episode, it will automatically resume exactly where you left off. If you want to watch from the beginning, simply drag the player seek bar back to the start."
  },
  {
    q: "Why are the Subtitles wrong/out of sync/not available in my language?",
    a: "Subtitles are fetched from open subtitle databases. Occasionally, subtitles can be slightly out of sync. You can turn subtitles off, or look for alternative language tracks in the subtitle menu. We are constantly updating our database to improve subtitle matching."
  },
  {
    q: "How do I make the Video go Fullscreen?",
    a: "Tap the fullscreen icon (square bracket corners) in the bottom-right corner of the video player control bar. Double-tapping the video screen on mobile devices also triggers fullscreen mode."
  },
  {
    q: "What Browsers are supported?",
    a: "JFilms works on all modern HTML5-compliant web browsers, including Google Chrome, Apple Safari, Mozilla Firefox, Microsoft Edge, Opera, and Brave. It is fully responsive and works on mobile/tablet browsers."
  },
  {
    q: "Is this site Secure?",
    a: "Yes. We host all content on our own highly secure, private servers that we pay for to support the community. There are absolutely no advertisements, redirections, or trackers on JFilms, ensuring a completely clean, private, and safe viewing experience on all your devices."
  },
  {
    q: "How do you handle my privacy?",
    a: "We value your privacy. We do not log your search queries, IP addresses, or require accounts to browse. If you create an account, we only save the minimal credentials required to sync your watchlist and history. No personal data is shared with third parties."
  },
  {
    q: "If you don't store information, how come you track my viewing progress?",
    a: "For guest users, viewing progress is stored directly inside your browser's local storage (LocalStorage). This data never leaves your device unless you register and log in to a JFilms account to sync your watchlist/history across devices."
  },
  {
    q: "Does my ISP know that I am visiting this site?",
    a: "Your ISP (Internet Service Provider) can see that you are connecting to jfilms.net via HTTPS, but they cannot see what specific movies, TV shows, or videos you are streaming due to SSL encryption. To hide your traffic completely from your ISP, we recommend using a reliable VPN."
  },
  {
    q: "Are you using a P2P protocol like Bittorrent, Webtorrent, Popcorn Time etc.?",
    a: "No. We host all content on our own high-speed, secure servers. We pay for premium private hosting infrastructure to ensure direct, secure, and fast streaming without any peer-to-peer sharing. We constantly upgrade our servers to deliver the highest quality HD versions as soon as they become available."
  },
  {
    q: "How can I contact you?",
    a: "If you experience billing issues, account problems, or want to report a bug, please email us directly at support@jfilms.net. Our support team typically responds to all inquiries within 24 hours."
  }
];

function SupportPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [openIndex, setOpenIndex] = useState(null);

  const toggleFAQ = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const filteredFAQs = FAQS.filter(faq => 
    faq.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
    faq.a.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#050505] text-white py-16 px-4 font-sans relative overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-yellow-400/5 rounded-full filter blur-[140px] pointer-events-none"></div>

      <div className="max-w-3xl mx-auto relative z-10">
        
        {/* Navigation back */}
        <Link 
          to="/" 
          className="inline-flex items-center gap-2 text-gray-500 hover:text-white transition-colors duration-200 mb-8 font-black uppercase tracking-wider text-[10px]"
        >
          <ArrowLeft size={12} /> Back to Portal
        </Link>

        {/* Header Section */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 font-bold px-6 py-2 rounded-xl text-[10px] uppercase tracking-widest mb-4 select-none">
            F.A.Q.
          </div>
          <h1 className="text-3xl md:text-4xl font-black text-white uppercase tracking-tight mb-3">
            Frequently Asked Questions
          </h1>
          <p className="text-gray-400 text-xs md:text-sm font-semibold max-w-md mx-auto leading-relaxed">
            Got questions about JFilms features, playback issues, or VIP options? Find instant answers below.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative mb-8 max-w-md mx-auto">
          <span className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-500">
            <Search size={16} />
          </span>
          <input 
            type="text"
            placeholder="Search questions or keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#121212] border border-white/5 focus:border-cyan-500/40 rounded-2xl pl-11 pr-4 py-3.5 text-sm text-white focus:outline-none transition-all duration-300 font-medium placeholder-gray-600 shadow-inner"
          />
        </div>

        {/* FAQ List Accordion */}
        <div className="space-y-3.5">
          {filteredFAQs.length > 0 ? (
            filteredFAQs.map((faq, index) => {
              const isOpen = openIndex === index;
              const isVIPQuestion = faq.q.includes("VIP");

              return (
                <div 
                  key={index}
                  className={`bg-[#121212]/95 border rounded-2xl overflow-hidden transition-all duration-300 shadow-lg ${
                    isOpen 
                      ? 'border-white/10 shadow-[0_4px_20px_rgba(255,255,255,0.02)]' 
                      : 'border-white/5 hover:border-white/10'
                  }`}
                >
                  {/* Accordion Trigger Header */}
                  <button
                    onClick={() => toggleFAQ(index)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 select-none"
                  >
                    <span className={`text-sm font-bold uppercase tracking-wide transition-colors duration-200 ${
                      isOpen 
                        ? (isVIPQuestion ? 'text-yellow-400' : 'text-cyan-400') 
                        : 'text-gray-300'
                    }`}>
                      {faq.q}
                    </span>
                    <span className={`text-gray-500 transition-transform duration-300 ${
                      isOpen ? 'rotate-180 text-white' : ''
                    }`}>
                      <ChevronDown size={16} />
                    </span>
                  </button>

                  {/* Accordion Content Panel */}
                  <div 
                    className={`transition-all duration-300 ease-in-out overflow-hidden ${
                      isOpen ? 'max-h-[500px] border-t border-white/5 bg-black/20' : 'max-h-0'
                    }`}
                  >
                    <div className="p-5 text-gray-400 text-xs md:text-sm leading-relaxed font-medium whitespace-pre-line text-left">
                      {faq.q.includes("VIP Page") ? (
                        <span>
                          To become a VIP user and support JFilms, visit our <Link to="/vip" className="text-yellow-400 font-bold hover:underline">VIP Page</Link>. We offer various packages (30 days, 90 days, 180 days, and 2 years). VIP access is activated instantly after payment. We do not use automatic rebilling/subscriptions.
                        </span>
                      ) : faq.q.includes("contact") ? (
                        <span>
                          If you experience billing issues, account problems, or want to report a bug, please email us directly at <a href="mailto:support@jfilms.net" className="text-white font-bold hover:underline">support@jfilms.net</a>. Our support team typically responds to all inquiries within 24 hours.
                        </span>
                      ) : (
                        faq.a
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-12 bg-[#121212] border border-white/5 rounded-2xl">
              <HelpCircle className="text-gray-600 mx-auto mb-3" size={36} />
              <p className="text-gray-400 text-sm font-semibold mb-1">No matches found</p>
              <p className="text-gray-600 text-xs">Try searching for other keywords, e.g. "VIP", "quality", or "sound".</p>
            </div>
          )}
        </div>

        {/* Contact Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-12 max-w-2xl mx-auto">
          {/* Email Support Card */}
          <div className="bg-[#121212]/50 border border-white/5 rounded-2xl p-6 text-center flex flex-col items-center justify-center gap-2">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
              <Mail size={18} />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-gray-500 font-black uppercase tracking-widest mb-1">Email Support</span>
              <a href="mailto:support@jfilms.net" className="text-white text-xs font-black hover:underline select-all">support@jfilms.net</a>
            </div>
          </div>

          {/* Discord Support Card */}
          <a 
            href="https://discord.gg/ZZY54RWU7S" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="bg-[#121212]/50 border border-white/5 hover:border-indigo-500/30 rounded-2xl p-6 text-center flex flex-col items-center justify-center gap-2 group transition-all duration-300 hover:bg-indigo-500/5 hover:-translate-y-0.5"
          >
            <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 group-hover:scale-105 transition-transform duration-300">
              <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24">
                <path d="M20.317 4.37a19.791 19.791 0 00-4.885-1.515.074.074 0 00-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 00-5.487 0 12.64 12.64 0 00-.617-1.25.077.077 0 00-.079-.037A19.736 19.736 0 003.677 4.37a.07.07 0 00-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 00.031.057 19.9 19.9 0 005.993 3.03.078.078 0 00.084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.094 13.094 0 01-1.873-.894.077.077 0 01-.008-.128c.126-.093.252-.19.372-.287a.075.075 0 01.077-.011c3.92 1.793 8.18 1.793 12.061 0a.073.073 0 01.078.009c.12.099.246.195.373.289a.077.077 0 01-.006.127 12.299 12.299 0 01-1.873.894.077.077 0 00-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 00.084.028 19.839 19.839 0 006.002-3.03.077.077 0 00.032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 00-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.156-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.156 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.156-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.156 2.418z"/>
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-gray-500 font-black uppercase tracking-widest mb-1">Discord Support</span>
              <span className="text-white text-xs font-black group-hover:underline">Join for Updates & Chat</span>
            </div>
          </a>
        </div>

      </div>
    </div>
  );
}

export default SupportPage;
