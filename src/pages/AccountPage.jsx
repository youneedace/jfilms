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
    <div className="min-h-screen bg-dark py-12 px-4">
      <div className="max-w-xl mx-auto">
        {didPurchase && (
          <div className="flex items-center gap-3 bg-green-500/10 border border-green-500/30 text-green-400 px-4 py-3 rounded-xl mb-6">
            <CheckCircle size={20} />
            <span className="font-semibold">Payment successful! Your VIP has been activated.</span>
          </div>
        )}

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-4">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-primary/20 p-3 rounded-full">
              <User className="text-primary" size={22} />
            </div>
            <div>
              <p className="text-white font-bold text-lg">{user.email}</p>
              <p className="text-gray-500 text-sm">JFilms Account</p>
            </div>
          </div>

          <div className={`rounded-xl p-5 border ${isVip() ? 'bg-yellow-400/10 border-yellow-400/30' : 'bg-gray-800 border-gray-700'}`}>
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
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 mb-4">
            <Link to="/vip" className="flex items-center justify-between text-gray-300 hover:text-white transition text-sm">
              <span className="flex items-center gap-2"><Crown size={14} className="text-yellow-400" /> Extend VIP</span>
              <span className="text-gray-600">→</span>
            </Link>
          </div>
        )}

        {/* Watch History */}
        {history.length > 0 && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 mb-4">
            <h3 className="text-white font-semibold text-sm mb-3 flex items-center gap-2"><Clock size={16} /> Watch History</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {history.slice(0, 20).map(item => (
                <Link key={`${item.content_type}-${item.content_id}`}
                  to={`/watch/${item.content_type}/${item.content_id}`}
                  state={{ title: item.title, poster: item.poster, year: item.year }}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-800 transition">
                  {item.poster ? (
                    <img src={item.poster} alt="" className="w-10 h-14 object-cover rounded" />
                  ) : (
                    <div className="w-10 h-14 bg-gray-700 rounded" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm truncate">{item.title}</p>
                    <p className="text-gray-500 text-xs">
                      {item.content_type === 'tv' && item.season ? `S${item.season} E${item.episode} · ` : ''}
                      {formatTime(item.progress)} / {formatTime(item.duration)}
                    </p>
                  </div>
                  <div className="w-16 h-1.5 bg-gray-700 rounded-full overflow-hidden flex-shrink-0">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${item.duration ? Math.min((item.progress / item.duration) * 100, 100) : 0}%` }} />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        <button onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 bg-gray-900 border border-gray-800 hover:border-red-500/50 text-gray-400 hover:text-red-400 py-3 rounded-xl text-sm font-medium transition">
          <LogOut size={16} /> Sign Out
        </button>
      </div>
    </div>
  );
}

export default AccountPage;
