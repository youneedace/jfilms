import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Tv, Mail, Lock, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function LoginPage() {
  const [mode, setMode] = useState('login');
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
      const res = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Something went wrong'); return; }
      login(data.token, data.user);
      navigate(from, { replace: true });
    } catch {
      setError('Connection error — is the server running?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/home" className="inline-flex items-baseline mb-6 group">
            <span className="text-white text-5xl font-extrabold italic select-none" style={{ fontFamily: 'Georgia, serif' }}>J</span>
            <span className="text-white text-3xl font-bold tracking-tight select-none font-sans ml-[1px]">Films</span>
          </Link>
          <h1 className="text-white text-2xl font-bold uppercase tracking-tight">
            {mode === 'login' ? 'Sign in' : 'Create Account'}
          </h1>
        </div>

        <div className="bg-[#121212] border border-white/10 rounded-2xl p-8 shadow-2xl">
          <div className="flex rounded-xl overflow-hidden border border-white/5 mb-6 p-1 bg-black/20">
            {['login', 'register'].map(m => (
              <button key={m} onClick={() => { setMode(m); setError(''); }}
                className={`flex-1 py-2 text-xs font-black uppercase tracking-widest transition-all rounded-lg ${mode === m ? 'bg-white text-black shadow-lg' : 'text-gray-500 hover:text-white'}`}>
                {m === 'login' ? 'Sign In' : 'Join'}
              </button>
            ))}
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-lg mb-4">
              <AlertCircle size={16} />{error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <Mail size={16} className="absolute left-3 top-3.5 text-gray-500" />
              <input type="email" placeholder="Email address" value={email} onChange={e => setEmail(e.target.value)} required
                className="w-full bg-white/5 border border-white/5 text-white pl-10 pr-4 py-3 rounded-xl text-sm focus:outline-none focus:border-white/20 transition-all" />
            </div>
            <div className="relative">
              <Lock size={16} className="absolute left-3 top-3.5 text-gray-500" />
              <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required
                className="w-full bg-white/5 border border-white/5 text-white pl-10 pr-4 py-3 rounded-xl text-sm focus:outline-none focus:border-white/20 transition-all" />
            </div>
            <button type="submit" disabled={loading}
              className="w-full bg-white hover:bg-gray-100 text-black font-black uppercase tracking-widest py-3.5 rounded-xl transition-all disabled:opacity-50 shadow-lg active:scale-[0.98]">
              {loading ? 'Wait...' : mode === 'login' ? 'Sign In' : 'Create'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
