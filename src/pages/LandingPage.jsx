import { Link } from 'react-router-dom';
import { Play, Download, Zap, Shield, Star, Monitor, Smartphone, Crown } from 'lucide-react';

function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-white/5 via-transparent to-[#0a0a0a]" />
        <div className="relative max-w-6xl mx-auto px-4 pt-24 pb-20 text-center">
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-6 leading-tight">
            Watch Movies & TV Shows<br />
            <span className="text-white">Free in HD</span>
          </h1>
          <p className="text-gray-400 text-lg md:text-xl max-w-2xl mx-auto mb-8">
            Stream thousands of movies and TV shows instantly. No ads, no pop-ups, no redirects. 
            Just press play and enjoy in full HD quality.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/home" className="bg-white/10 hover:bg-white/20 text-white font-bold px-8 py-3.5 rounded-xl text-lg transition flex items-center gap-2 border border-white/20 hover:border-white/60 hover:shadow-[0_0_20px_rgba(255,255,255,0.2)]">
              <Play size={20} fill="white" /> Start Watching Free
            </Link>
            <Link to="/vip" className="bg-yellow-400/10 border border-yellow-400/30 text-yellow-400 font-bold px-8 py-3.5 rounded-xl text-lg transition hover:bg-yellow-400/20 flex items-center gap-2">
              <Crown size={20} /> VIP from $10
            </Link>
          </div>
          <p className="text-gray-500 text-sm mt-4">No signup required to start watching</p>
        </div>
      </section>

      {/* Features Grid */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="text-2xl md:text-3xl font-bold text-white text-center mb-12">
          Why People Choose JFilms
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <FeatureCard icon={<Zap className="text-white" size={28} />} title="Instant Streaming" desc="No buffering, no waiting. Hit play and watch immediately in up to 1080p HD quality." />
          <FeatureCard icon={<Shield className="text-white" size={28} />} title="Zero Ads & Pop-ups" desc="No annoying ads, no redirects, no malware. Just a clean, safe streaming experience." />
          <FeatureCard icon={<Download className="text-yellow-400" size={28} />} title="Download for Offline" desc="VIP members can download any movie or episode as MP4 to watch offline anywhere." />
          <FeatureCard icon={<Star className="text-white" size={28} />} title="Huge Library" desc="Thousands of movies and TV shows updated daily. From new releases to timeless classics." />
          <FeatureCard icon={<Monitor className="text-white" size={28} />} title="Quality Selector" desc="Choose your streaming quality — 480p, 720p, or 1080p. You're in control." />
          <FeatureCard icon={<Smartphone className="text-white" size={28} />} title="Works Everywhere" desc="Watch on desktop, tablet, or phone. Fully responsive design that works on any device." />
        </div>
      </section>

      {/* Comparison Section */}
      <section className="max-w-4xl mx-auto px-4 py-16">
        <h2 className="text-2xl md:text-3xl font-bold text-white text-center mb-10">
          JFilms vs Other Streaming Sites
        </h2>
        <div className="bg-[#121212] border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5">
                <th className="text-left text-gray-400 px-6 py-4 font-medium">Feature</th>
                <th className="text-center text-white px-4 py-4 font-bold uppercase tracking-widest text-[10px]">JFilms</th>
                <th className="text-center text-gray-500 px-4 py-4 font-medium">Others</th>
              </tr>
            </thead>
            <tbody className="text-gray-300">
              <CompareRow feature="Ad-free streaming" us="✓" them="✗" />
              <CompareRow feature="HD quality (1080p)" us="✓" them="Sometimes" />
              <CompareRow feature="No pop-ups or redirects" us="✓" them="✗" />
              <CompareRow feature="Download movies" us="✓ (VIP)" them="✗" />
              <CompareRow feature="Watchlist & history" us="✓" them="Rare" />
              <CompareRow feature="Comments & community" us="✓" them="✗" />
              <CompareRow feature="VIP price" us="$10/mo" them="$30+/mo" />
              <CompareRow feature="Mobile friendly" us="✓" them="Varies" />
            </tbody>
          </table>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="max-w-3xl mx-auto px-4 py-16">
        <h2 className="text-2xl md:text-3xl font-bold text-white text-center mb-10">
          Frequently Asked Questions
        </h2>
        <div className="space-y-4">
          <FAQ q="Is JFilms really free?" a="Yes! You can watch any movie or TV show for free in HD. No signup required. VIP is optional for extra features like downloads." />
          <FAQ q="Do I need to create an account?" a="No. You can watch without signing up. Creating an account unlocks watchlist, continue watching, and comment features." />
          <FAQ q="What does VIP include?" a="VIP lets you download movies for offline viewing, access new releases first, and supports the site. Starting at just $10 for 30 days." />
          <FAQ q="Is it safe? Are there viruses?" a="Absolutely safe. No ads, no pop-ups, no redirects, no malware. We don't run any third-party scripts." />
          <FAQ q="What devices does it work on?" a="JFilms works on any device with a browser — desktop, laptop, tablet, iPhone, Android, smart TV browsers, etc." />
          <FAQ q="How is the video quality?" a="Most content is available in 720p and 1080p HD. You can manually select quality using the quality picker below the player." />
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h2 className="text-3xl font-bold text-white mb-4">Ready to Watch?</h2>
        <p className="text-gray-400 mb-8">Join thousands of users streaming movies and shows every day.</p>
        <Link to="/home" className="bg-white/10 hover:bg-white/20 text-white font-bold px-10 py-4 rounded-xl text-lg transition inline-flex items-center gap-2 border border-white/20 hover:border-white/60 hover:shadow-[0_0_20px_rgba(255,255,255,0.2)]">
          <Play size={20} fill="white" /> Browse Movies & Shows
        </Link>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-800 mt-10">
        <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-gray-500 text-sm">&copy; 2025 JFilms. Free HD streaming for everyone.</p>
          <div className="flex gap-6 text-gray-500 text-sm">
            <Link to="/home" className="hover:text-white transition">Browse</Link>
            <Link to="/search" className="hover:text-white transition">Search</Link>
            <Link to="/vip" className="hover:text-white transition">VIP</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, desc }) {
  return (
    <div className="bg-[#121212] border border-white/5 rounded-xl p-6 hover:border-white/20 transition shadow-lg">
      <div className="mb-4">{icon}</div>
      <h3 className="text-white font-semibold text-lg mb-2">{title}</h3>
      <p className="text-gray-400 text-sm leading-relaxed">{desc}</p>
    </div>
  );
}

function CompareRow({ feature, us, them }) {
  return (
    <tr className="border-b border-white/5 last:border-0">
      <td className="px-6 py-3 text-gray-300">{feature}</td>
      <td className="px-4 py-3 text-center text-white font-black">{us}</td>
      <td className="px-4 py-3 text-center text-gray-600">{them}</td>
    </tr>
  );
}

function FAQ({ q, a }) {
  return (
    <details className="bg-[#121212] border border-white/5 rounded-xl group">
      <summary className="px-5 py-4 cursor-pointer text-white font-medium text-sm hover:text-white transition list-none flex items-center justify-between">
        {q}
        <span className="text-gray-500 group-open:rotate-45 transition-transform text-lg">+</span>
      </summary>
      <p className="px-5 pb-4 text-gray-400 text-sm leading-relaxed">{a}</p>
    </details>
  );
}

export default LandingPage;
