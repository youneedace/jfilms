import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Users, Eye, Crown, UserPlus, Server, Shield, Activity, RefreshCw, ToggleLeft, ToggleRight, Clock, Cookie, CheckCircle, XCircle } from 'lucide-react';

function AdminPanel() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [visitors, setVisitors] = useState([]);
  const [activity, setActivity] = useState([]);
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [grantDays, setGrantDays] = useState({});
  const [cookieForm, setCookieForm] = useState({ cf_clearance: '', _clrnc: '', vipLogin: '' });
  const [cookieStatus, setCookieStatus] = useState(null);

  const token = localStorage.getItem('jflix_token');
  const headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/stats', { headers });
      if (res.status === 403 || res.status === 401) { setError('Access denied'); return; }
      const data = await res.json();
      setStats(data);
      setError(null);
    } catch { setError('Failed to load'); }
  }, []);

  const fetchUsers = async () => {
    const res = await fetch('/api/admin/users', { headers });
    const data = await res.json();
    setUsers(data.users || []);
  };

  const fetchVisitors = async () => {
    const res = await fetch('/api/admin/visitors', { headers });
    const data = await res.json();
    setVisitors(data.visitors || []);
  };

  const fetchActivity = async () => {
    const res = await fetch('/api/admin/activity', { headers });
    const data = await res.json();
    setActivity(data.activity || []);
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate('/login'); return; }
    fetchStats().finally(() => setLoading(false));
    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, [authLoading, user]);

  useEffect(() => {
    if (tab === 'users') fetchUsers();
    if (tab === 'visitors') fetchVisitors();
    if (tab === 'activity') fetchActivity();
  }, [tab]);

  const toggleServer = async () => {
    await fetch('/api/admin/toggle-server', { method: 'POST', headers });
    fetchStats();
  };

  const grantVip = async (userId) => {
    const days = parseInt(grantDays[userId]) || 30;
    await fetch('/api/admin/grant-vip', { method: 'POST', headers, body: JSON.stringify({ userId, days }) });
    fetchUsers();
    fetchStats();
  };

  const revokeVip = async (userId) => {
    await fetch('/api/admin/revoke-vip', { method: 'POST', headers, body: JSON.stringify({ userId }) });
    fetchUsers();
    fetchStats();
  };

  const updateCookies = async () => {
    setCookieStatus({ loading: true });
    try {
      const res = await fetch('/api/admin/flixtor-cookies', {
        method: 'POST',
        headers,
        body: JSON.stringify(cookieForm)
      });
      const data = await res.json();
      if (data.success) {
        setCookieStatus({ success: true, message: 'Cookies updated successfully!' });
        setCookieForm({ cf_clearance: '', _clrnc: '', vipLogin: '' });
      } else {
        setCookieStatus({ success: false, message: data.error || 'Failed to update cookies' });
      }
    } catch (err) {
      setCookieStatus({ success: false, message: 'Network error' });
    }
  };

  const timeAgo = (ts) => {
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 60) return `${s}s ago`;
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    return `${Math.floor(s / 86400)}d ago`;
  };

  const formatDate = (unix) => {
    if (!unix) return '—';
    return new Date(unix * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  if (loading) return <div className="min-h-screen bg-gray-950 flex items-center justify-center"><RefreshCw className="animate-spin text-primary" size={32} /></div>;
  if (error) return <div className="min-h-screen bg-gray-950 flex items-center justify-center text-red-400 text-lg">{error}</div>;

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'visitors', label: 'Live Visitors', icon: Eye },
    { id: 'activity', label: 'Activity Log', icon: Clock },
    { id: 'cookies', label: 'Cookies', icon: Cookie },
  ];

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Shield className="text-primary" size={28} />
            <h1 className="text-2xl font-bold">Admin Panel</h1>
          </div>
          <button onClick={() => { fetchStats(); if (tab === 'users') fetchUsers(); if (tab === 'visitors') fetchVisitors(); }}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-white bg-gray-800 px-3 py-2 rounded-lg transition">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-gray-900 p-1 rounded-xl w-fit">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${tab === t.id ? 'bg-primary text-white' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}>
              <t.icon size={16} /> <span className="hidden sm:inline">{t.label}</span>
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {tab === 'overview' && stats && (
          <div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <StatCard icon={Eye} label="Active Visitors" value={stats.activeVisitors} color="text-green-400" />
              <StatCard icon={Users} label="Total Users" value={stats.totalUsers} color="text-blue-400" />
              <StatCard icon={Crown} label="VIP Users" value={stats.vipUsers} color="text-yellow-400" />
              <StatCard icon={UserPlus} label="Signups (24h)" value={stats.recentSignups} color="text-purple-400" />
            </div>

            {/* Server Control */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><Server size={20} /> Server Control</h2>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Server Status</p>
                  <p className={`text-lg font-bold ${stats.serverFull ? 'text-red-400' : 'text-green-400'}`}>
                    {stats.serverFull ? 'FULL — Users blocked' : 'OPEN — Accepting users'}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">{stats.freeSlots} / {stats.totalSlots} slots free</p>
                </div>
                <button onClick={toggleServer}
                  className={`flex items-center gap-2 px-5 py-3 rounded-lg font-semibold text-sm transition ${stats.serverFull ? 'bg-green-600 hover:bg-green-500' : 'bg-red-600 hover:bg-red-500'}`}>
                  {stats.serverFull ? <><ToggleRight size={18} /> Open Server</> : <><ToggleLeft size={18} /> Set Full</>}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {tab === 'users' && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-gray-800 flex items-center justify-between">
              <h2 className="font-semibold">Registered Users ({users.length})</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-800/50">
                  <tr>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">ID</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">Email</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">VIP Until</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">Joined</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => {
                    const hasVip = u.vip_expires_at && u.vip_expires_at > Math.floor(Date.now() / 1000);
                    return (
                      <tr key={u.id} className="border-t border-gray-800/50 hover:bg-gray-800/30">
                        <td className="px-4 py-3 text-gray-500">{u.id}</td>
                        <td className="px-4 py-3">
                          {u.email}
                          {hasVip && <span className="ml-2 text-xs bg-yellow-500/20 text-yellow-400 px-2 py-0.5 rounded-full">VIP</span>}
                        </td>
                        <td className="px-4 py-3 text-gray-400">{hasVip ? formatDate(u.vip_expires_at) : '—'}</td>
                        <td className="px-4 py-3 text-gray-400">{formatDate(u.created_at)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <input type="number" placeholder="30" min="1" value={grantDays[u.id] || ''}
                              onChange={e => setGrantDays({ ...grantDays, [u.id]: e.target.value })}
                              className="w-16 bg-gray-800 border border-gray-700 text-white text-xs px-2 py-1 rounded" />
                            <button onClick={() => grantVip(u.id)}
                              className="text-xs bg-green-600/20 text-green-400 hover:bg-green-600/40 px-2 py-1 rounded transition">
                              +VIP
                            </button>
                            {hasVip && (
                              <button onClick={() => revokeVip(u.id)}
                                className="text-xs bg-red-600/20 text-red-400 hover:bg-red-600/40 px-2 py-1 rounded transition">
                                Revoke
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Visitors Tab */}
        {tab === 'visitors' && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-gray-800 flex items-center justify-between">
              <h2 className="font-semibold flex items-center gap-2">
                <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                Live Visitors ({visitors.length})
              </h2>
              <button onClick={fetchVisitors} className="text-xs text-gray-400 hover:text-white"><RefreshCw size={14} /></button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-800/50">
                  <tr>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">IP</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">Page</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">Last Seen</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">Device</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">Browser</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">OS</th>
                    <th className="text-left px-4 py-3 text-gray-400 font-medium">Referrer</th>
                  </tr>
                </thead>
                <tbody>
                  {visitors.map((v, i) => (
                    <tr key={i} className="border-t border-gray-800/50 hover:bg-gray-800/30">
                      <td className="px-4 py-3 font-mono text-xs text-gray-300">{v.ip}</td>
                      <td className="px-4 py-3 text-primary">{v.path}</td>
                      <td className="px-4 py-3 text-gray-400">{timeAgo(v.lastSeen)}</td>
                      <td className="px-4 py-3 text-gray-300">
                        <span className={`text-xs px-2 py-0.5 rounded ${v.device === 'Mobile' ? 'bg-blue-500/20 text-blue-400' : 'bg-purple-500/20 text-purple-400'}`}>
                          {v.device || 'Unknown'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-400">{v.browser || 'Unknown'}</td>
                      <td className="px-4 py-3 text-gray-400">{v.os || 'Unknown'}</td>
                      <td className="px-4 py-3 text-gray-500 text-xs max-w-[150px] truncate">{v.referrer || 'Direct'}</td>
                    </tr>
                  ))}
                  {visitors.length === 0 && (
                    <tr><td colSpan="7" className="px-4 py-8 text-center text-gray-500">No active visitors</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Activity Tab */}
        {tab === 'activity' && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-gray-800">
              <h2 className="font-semibold">Recent Activity</h2>
            </div>
            <div className="divide-y divide-gray-800/50">
              {activity.map((a, i) => (
                <div key={i} className="px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded ${a.type === 'server' ? 'bg-blue-500/20 text-blue-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                      {a.type.toUpperCase()}
                    </span>
                    <span className="text-sm text-gray-300">{a.detail}</span>
                  </div>
                  <span className="text-xs text-gray-500">{timeAgo(a.timestamp)}</span>
                </div>
              ))}
              {activity.length === 0 && (
                <div className="px-4 py-8 text-center text-gray-500">No activity yet</div>
              )}
            </div>
          </div>
        )}

        {/* Cookies Tab */}
        {tab === 'cookies' && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <div className="flex items-center gap-2 mb-6">
              <Cookie className="text-primary" size={24} />
              <h2 className="text-lg font-semibold">Flixtor Cookies</h2>
            </div>
            <p className="text-sm text-gray-400 mb-6">
              Update Flixtor cookies when they expire (every 30-45 min). Get cookies from flixtor.to DevTools → Application → Cookies.
            </p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">cf_clearance</label>
                <input
                  type="text"
                  value={cookieForm.cf_clearance}
                  onChange={e => setCookieForm({ ...cookieForm, cf_clearance: e.target.value })}
                  placeholder="Paste cf_clearance cookie value..."
                  className="w-full bg-gray-800 border border-gray-700 text-white px-4 py-3 rounded-lg focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">_clrnc</label>
                <input
                  type="text"
                  value={cookieForm._clrnc}
                  onChange={e => setCookieForm({ ...cookieForm, _clrnc: e.target.value })}
                  placeholder="Paste _clrnc cookie value..."
                  className="w-full bg-gray-800 border border-gray-700 text-white px-4 py-3 rounded-lg focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">vipLogin (optional)</label>
                <input
                  type="text"
                  value={cookieForm.vipLogin}
                  onChange={e => setCookieForm({ ...cookieForm, vipLogin: e.target.value })}
                  placeholder="Paste vipLogin cookie value for VIP content..."
                  className="w-full bg-gray-800 border border-gray-700 text-white px-4 py-3 rounded-lg focus:outline-none focus:border-primary"
                />
              </div>
              <button
                onClick={updateCookies}
                disabled={cookieStatus?.loading || !cookieForm.cf_clearance || !cookieForm._clrnc}
                className="w-full bg-primary hover:bg-primary/90 disabled:bg-gray-700 disabled:text-gray-500 text-white font-medium py-3 rounded-lg transition flex items-center justify-center gap-2"
              >
                {cookieStatus?.loading ? <RefreshCw className="animate-spin" size={18} /> : <Cookie size={18} />}
                Update Cookies
              </button>
              {cookieStatus && !cookieStatus.loading && (
                <div className={`flex items-center gap-2 text-sm ${cookieStatus.success ? 'text-green-400' : 'text-red-400'}`}>
                  {cookieStatus.success ? <CheckCircle size={16} /> : <XCircle size={16} />}
                  {cookieStatus.message}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
      <div className="flex items-center justify-between mb-2">
        <Icon className={color} size={22} />
      </div>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-sm text-gray-400 mt-1">{label}</p>
    </div>
  );
}

export default AdminPanel;
