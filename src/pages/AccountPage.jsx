import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Crown, User, LogOut, CheckCircle, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function AccountPage() {
  const { user, logout, isVip, vipExpiry, loading, getToken } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const didPurchase = params.get('success') === '1';
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (!loading && !user) navigate('/login', { state: { from: '/account' } });
  }, [user, loading, navigate]);

  useEffect(() => {
    const token = getToken();
    if (!token) return;
    fetch('/api/history', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json()).then(d => setHistory(d.items || [])).catch(() => {});
  }, [user]);

  if (loading || !user) return null;

  const expiry = vipExpiry();
  const daysLeft = expiry ? Math.ceil((expiry - Date.now()) / 86400000) : 0;

  const handleLogout = () => { logout(); navigate('/home'); };

  const formatTime = (s) => {
    if (!s) return '0:00';
    const m = Math.floor(s / 60);
    const h = Math.floor(m / 60);
    if (h > 0) return `${h}h ${m % 60}m`;
    return `${m}m`;
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-12 px-4">
      <div className="max-w-xl mx-auto">
        {didPurchase && (
          <div className="flex items-center gap-3 bg-white/5 border border-white/10 text-white px-4 py-3 rounded-xl mb-6">
            <CheckCircle size={20} />
            <span className="font-semibold">Payment successful! Your VIP has been activated.</span>
          </div>
        )}

        <div className="bg-[#121212] border border-white/10 rounded-xl p-6 mb-4">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-white/5 p-3 rounded-full border border-white/5">
              <User className="text-white" size={22} />
            </div>
            <div>
              <p className="text-white font-bold text-lg">{user.email}</p>
              <p className="text-gray-500 text-sm font-medium tracking-wide uppercase text-[10px]">JFilms Account</p>
            </div>
          </div>

          <div className={`rounded-xl p-5 border ${isVip() ? 'bg-yellow-400/5 border-yellow-400/20' : 'bg-white/5 border-white/10'}`}>
            <div className="flex items-center gap-2 mb-2">
              <Crown size={18} className={isVip() ? 'text-yellow-400' : 'text-gray-500'} />
              <span className={`font-bold ${isVip() ? 'text-yellow-400' : 'text-gray-400'}`}>
                {isVip() ? 'VIP Active' : 'Free Account'}
              </span>
            </div>
            {isVip() ? (
              <div>
                <p className="text-gray-300 text-sm">
                  Expires: <span className="text-white font-semibold">{expiry.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                </p>
                <p className="text-gray-400 text-xs mt-1">{daysLeft} days remaining</p>
              </div>
            ) : (
              <div>
                <p className="text-gray-400 text-sm mb-3">Upgrade to unlock all content and remove restrictions.</p>
                <Link to="/vip" className="inline-flex items-center gap-2 bg-yellow-400 text-black text-sm font-bold px-4 py-2 rounded-lg hover:bg-yellow-300 transition">
                  <Crown size={14} /> Get VIP
                </Link>
              </div>
            )}
          </div>
        </div>

        {isVip() && (
          <div className="bg-[#121212] border border-white/10 rounded-xl p-4 mb-4">
            <Link to="/vip" className="flex items-center justify-between text-gray-300 hover:text-white transition text-sm">
              <span className="flex items-center gap-2"><Crown size={14} className="text-yellow-400" /> Extend VIP</span>
              <span className="text-gray-600">→</span>
            </Link>
          </div>
        )}

        {/* Watch History */}
        {history.length > 0 && (
          <div className="bg-[#121212] border border-white/10 rounded-xl p-4 mb-4">
            <h3 className="text-white font-black uppercase tracking-widest text-[10px] mb-4 flex items-center gap-2 px-2"><Clock size={14} /> Watch History</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
              {history.slice(0, 20).map(item => (
                <Link key={`${item.content_type}-${item.content_id}`}
                  to={`/watch/${item.content_type}/${item.content_id}`}
                  state={{ title: item.title, poster: item.poster, year: item.year }}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 border border-transparent hover:border-white/5 transition-all">
                  {item.poster ? (
                    <img src={item.poster} alt="" className="w-10 h-14 object-cover rounded shadow-lg" />
                  ) : (
                    <div className="w-10 h-14 bg-white/5 rounded" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-bold truncate">{item.title}</p>
                    <p className="text-gray-500 text-[10px] font-bold uppercase tracking-wide">
                      {item.content_type === 'tv' && item.season ? `S${item.season} E${item.episode} · ` : ''}
                      {formatTime(item.progress)} / {formatTime(item.duration)}
                    </p>
                  </div>
                  <div className="w-16 h-1 bg-white/5 rounded-full overflow-hidden flex-shrink-0">
                    <div className="h-full bg-white rounded-full shadow-[0_0_10px_rgba(255,255,255,0.4)]" style={{ width: `${item.duration ? Math.min((item.progress / item.duration) * 100, 100) : 0}%` }} />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        <button onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 bg-[#121212] border border-white/10 hover:border-red-500/50 text-gray-400 hover:text-red-400 py-3 rounded-xl text-sm font-medium transition shadow-lg">
          <LogOut size={16} /> Sign Out
        </button>
      </div>
    </div>
  );
}

export default AccountPage;
