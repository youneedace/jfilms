import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Mail, Lock, AlertCircle, Crown, Info, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/home';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) { 
        setError(data.error || 'Invalid email or VIP key'); 
        return; 
      }
      login(data.token, data.user);
      navigate(from, { replace: true });
    } catch {
      setError('Connection error — is the server running?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center py-16 px-4">
      <div className="w-full max-w-xl">
        <div className="text-center mb-6">
          <Link to="/home" className="inline-flex items-center mb-2 group">
            <img src="/logo.png?v=8" alt="JFilms Logo" className="h-24 lg:h-32 w-auto object-contain select-none transition-transform duration-300 group-hover:scale-105" />
          </Link>
        </div>

        <div className="bg-[#121212] border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-white/5 border-b border-white/5 px-6 py-4 flex items-center justify-center gap-2">
            <Crown className="text-yellow-400" size={20} />
            <h1 className="text-white text-lg font-bold uppercase tracking-wider">VIP Login</h1>
          </div>

          <div className="p-6 md:p-8">
            {/* Server Message */}
            <div className="text-center mb-6 text-gray-400 text-xs md:text-sm font-medium leading-relaxed max-w-md mx-auto">
              <p className="mb-2">
                We're trying to run a great site with no advertisements. This means that we're paying for servers and bandwidth ourselves.
              </p>
              <p className="text-yellow-400 font-semibold mb-2">
                <Link to="/vip" className="hover:underline">Please consider becoming a VIP User.</Link>
              </p>
              <p>Your donation would really help.</p>
            </div>

            {/* VIP Perks list */}
            <div className="bg-black/30 border border-white/5 rounded-xl p-5 mb-6 max-w-md mx-auto">
              <h3 className="text-white text-xs font-bold uppercase tracking-wider mb-3 text-center">VIP Users:</h3>
              <ul className="space-y-2 text-gray-400 text-xs font-medium">
                <li className="flex items-start gap-2">
                  <Check size={12} className="text-yellow-400 mt-0.5 flex-shrink-0" />
                  <span>have access to <strong className="text-white">ALL</strong> Movies and Episodes.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check size={12} className="text-yellow-400 mt-0.5 flex-shrink-0" />
                  <span>have access to <strong className="text-white">ALL</strong> Videos available in 1080p.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check size={12} className="text-yellow-400 mt-0.5 flex-shrink-0" />
                  <span>can Download Videos.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check size={12} className="text-yellow-400 mt-0.5 flex-shrink-0" />
                  <span>can use Google Chromecast and Apple Airplay.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check size={12} className="text-yellow-400 mt-0.5 flex-shrink-0" />
                  <span>will skip the queue when the server is full.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check size={12} className="text-yellow-400 mt-0.5 flex-shrink-0" />
                  <span>can email requests for missing Movies and TV Shows.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check size={12} className="text-yellow-400 mt-0.5 flex-shrink-0" />
                  <span>will never see any advertisements (if we ever have to run them).</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check size={12} className="text-yellow-400 mt-0.5 flex-shrink-0" />
                  <span>feel good because they are supporting our site. ;)</span>
                </li>
              </ul>
            </div>

            {/* Error Message */}
            {error && (
              <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-lg mb-4 max-w-md mx-auto animate-pulse">
                <AlertCircle size={16} className="flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4 max-w-md mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-400 text-xs font-semibold mb-1.5 uppercase tracking-wider">
                    Enter VIP Email:
                  </label>
                  <div className="relative">
                    <Mail size={14} className="absolute left-3 top-3.5 text-gray-500" />
                    <input 
                      type="email" 
                      value={email} 
                      onChange={e => setEmail(e.target.value)} 
                      required
                      placeholder="email@example.com"
                      className="w-full bg-white/5 border border-white/5 text-white pl-9 pr-4 py-2.5 rounded-xl text-xs focus:outline-none focus:border-white/20 transition-all font-medium" 
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-gray-400 text-xs font-semibold mb-1.5 uppercase tracking-wider">
                    Enter VIP Key / Password:
                  </label>
                  <div className="relative">
                    <Lock size={14} className="absolute left-3 top-3.5 text-gray-500" />
                    <input 
                      type="password" 
                      value={password} 
                      onChange={e => setPassword(e.target.value)} 
                      required
                      placeholder="VIP Key"
                      className="w-full bg-white/5 border border-white/5 text-white pl-9 pr-4 py-2.5 rounded-xl text-xs focus:outline-none focus:border-white/20 transition-all font-medium" 
                    />
                  </div>
                </div>
              </div>

              <button 
                type="submit" 
                disabled={loading}
                className="w-full bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold uppercase tracking-wider py-3 rounded-xl transition-all disabled:opacity-50 shadow-lg active:scale-[0.98] text-xs md:text-sm"
              >
                {loading ? 'Signing in...' : 'Click here to Sign In'}
              </button>

              <div className="flex flex-col items-center gap-2 pt-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                <span>Or...</span>
                <Link to="/vip" className="text-yellow-400 hover:text-yellow-300 underline transition">
                  Click here to become a VIP User
                </Link>
                <a href="/resetpassword" className="text-gray-500 hover:text-white transition mt-1 text-[10px]">
                  Forgot Password?
                </a>
              </div>
            </form>
          </div>

          {/* Privacy Footer */}
          <div className="bg-black/40 border-t border-white/5 px-6 py-4 text-center">
            <div className="flex items-center justify-center gap-1.5 text-gray-500 text-[10px] md:text-xs leading-relaxed font-semibold max-w-md mx-auto">
              <Info size={14} className="text-gray-500 flex-shrink-0" />
              <span>
                Your Privacy is very important to us. Email Addresses and Passwords are one-way encrypted/hashed and can only be used for login verification. They are unreadable to us or anyone else.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
