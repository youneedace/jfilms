import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { 
  Users, Eye, Crown, UserPlus, Server, Shield, Activity, RefreshCw, 
  ToggleLeft, ToggleRight, Clock, Cookie, CheckCircle, XCircle, 
  Trash2, Edit, Calendar, Terminal, Play, Video, Search, AlertTriangle, 
  Lock, Plus, ArrowRight, Film, Settings, AlertCircle, Sparkles, Database, Trash, HardDrive,
  X as CloseIcon
} from 'lucide-react';

const _d = s => s.replace(/./g, (c, i) => String.fromCharCode(c.charCodeAt(0) - (i % 3 ? (i % 3 === 1 ? 1 : 4) : 3)));

function AdminPanel() {
  const ADMIN_PREFIX = _d("2btl0egnmq0");
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  
  // Socket.io connection state
  const [socketConnected, setSocketConnected] = useState(false);

  useEffect(() => {
    const socket = io(window.location.origin, {
      path: '/socket.io',
      transports: ['polling', 'websocket']
    });

    socket.on('connect', () => {
      setSocketConnected(true);
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    return () => {
      socket.disconnect();
    };
  }, []);
  
  // Navigation
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Overview state
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [systemSettings, setSystemSettings] = useState({ 
    totalSlots: 100, 
    serverFullOverride: false,
    announcementText: '',
    announcementActive: false
  });
  const [slotsInput, setSlotsInput] = useState(100);
  const [announcementInput, setAnnouncementInput] = useState('');
  const [announcementActiveInput, setAnnouncementActiveInput] = useState(false);
  const [annSaveStatus, setAnnSaveStatus] = useState(null);
  
  // Users state
  const [users, setUsers] = useState([]);
  const [usersSearch, setUsersSearch] = useState('');
  const [usersFilter, setUsersFilter] = useState('all'); // all, vip, regular
  const [usersPage, setUsersPage] = useState(1);
  const usersPerPage = 10;
  
  // Users modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [addUserForm, setAddUserForm] = useState({ email: '', password: '', vipDays: '' });
  const [editUserForm, setEditUserForm] = useState({ userId: '', email: '', password: '', vipExpiresAt: '', hasVip: false, vipDays: '' });
  
  // Live Visitors state
  const [visitors, setVisitors] = useState([]);
  const [refreshInterval, setRefreshInterval] = useState('15'); // seconds
  
  // Cookies & Bots state
  const [cookiesData, setCookiesData] = useState(null);
  const [manualCookies, setManualCookies] = useState({ cf_clearance: '', _clrnc: '', vipLogin: '' });
  const [cookieStatus, setCookieStatus] = useState(null);
  const [botLogs, setBotLogs] = useState([]);
  const [botStatus, setBotStatus] = useState('idle'); // idle, running
  const [botResult, setBotResult] = useState(null);
  
  // Streams state
  const [streams, setStreams] = useState([]);
  const [streamsSearch, setStreamsSearch] = useState('');
  const [streamsFilter, setStreamsFilter] = useState('all'); // all, cam, hd, not_available
  const [selectedStream, setSelectedStream] = useState(null);
  const [overrideStreamForm, setOverrideStreamForm] = useState({ tmdbId: '', isAvailable: true, isCam: false });

  // Database Health state
  const [dbHealth, setDbHealth] = useState(null);
  const [dbLoading, setDbLoading] = useState(false);
  const [dbActionStatus, setDbActionStatus] = useState(null);

  // Replays state
  const [replays, setReplays] = useState([]);
  const [replaysLoading, setReplaysLoading] = useState(false);
  const [playingSessionId, setPlayingSessionId] = useState(null);
  const [replayEvents, setReplayEvents] = useState([]);
  const [replayLoadingEvents, setReplayLoadingEvents] = useState(false);

  const token = localStorage.getItem('jflix_token');
  const headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };

  // Fetch functions
  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(ADMIN_PREFIX + 'stats', { headers });
      if (res.status === 403 || res.status === 401) { setError('Access denied'); return; }
      const data = await res.json();
      setStats(data);
      setError(null);
    } catch { setError('Failed to load stats'); }
  }, []);

  const fetchSystemSettings = async () => {
    try {
      const res = await fetch(ADMIN_PREFIX + 'system-settings', { headers });
      const data = await res.json();
      if (data.success) {
        setSystemSettings(data.settings);
        setSlotsInput(data.settings.totalSlots);
        setAnnouncementInput(data.settings.announcementText || '');
        setAnnouncementActiveInput(data.settings.announcementActive || false);
      }
    } catch (e) { console.error(e); }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch(ADMIN_PREFIX + 'users', { headers });
      const data = await res.json();
      setUsers(data.users || []);
    } catch (e) { console.error(e); }
  };

  const fetchVisitors = async () => {
    try {
      const res = await fetch(ADMIN_PREFIX + 'visitors', { headers });
      const data = await res.json();
      setVisitors(data.visitors || []);
    } catch (e) { console.error(e); }
  };

  const fetchActivity = async () => {
    try {
      const res = await fetch(ADMIN_PREFIX + 'activity?limit=50', { headers });
      const data = await res.json();
      setActivity(data.activity || []);
    } catch (e) { console.error(e); }
  };

  const fetchCookies = async () => {
    try {
      const res = await fetch(ADMIN_PREFIX + _d("joj|wpv0dsrlmht"), { headers });
      const data = await res.json();
      if (data.success && data.cookies) {
        setCookiesData(data.cookies);
        setManualCookies({
          cf_clearance: data.cookies.cf_clearance || '',
          _clrnc: data.cookies._clrnc || '',
          vipLogin: data.cookies.vipLogin || ''
        });
      }
    } catch (e) { console.error(e); }
  };

  const fetchBotStatus = async () => {
    try {
      const res = await fetch(ADMIN_PREFIX + _d("grpolf1ufjufwkfv2txduyv"), { headers });
      const data = await res.json();
      if (data.success) {
        setBotStatus(data.status);
        setBotLogs(data.logs);
        setBotResult(data.lastResult);
      }
    } catch (e) { console.error(e); }
  };

  const fetchStreams = async () => {
    try {
      const res = await fetch(`${ADMIN_PREFIX}streams?filter=${streamsFilter}&search=${encodeURIComponent(streamsSearch)}`, { headers });
      const data = await res.json();
      if (data.success) {
        setStreams(data.streams || []);
      }
    } catch (e) { console.error(e); }
  };

  const fetchDbHealth = async () => {
    setDbLoading(true);
    try {
      const res = await fetch(ADMIN_PREFIX + 'db-health', { headers });
      const data = await res.json();
      if (data.success) {
        setDbHealth(data);
      }
    } catch (e) { console.error(e); }
    setDbLoading(false);
  };

  const fetchReplays = async () => {
    setReplaysLoading(true);
    try {
      const res = await fetch(ADMIN_PREFIX + 'replays', { headers });
      const data = await res.json();
      if (data.success) {
        setReplays(data.replays || []);
      }
    } catch (e) { console.error(e); }
    setReplaysLoading(false);
  };

  const playReplay = async (sessionId) => {
    setPlayingSessionId(sessionId);
    setReplayLoadingEvents(true);
    try {
      const res = await fetch(`${ADMIN_PREFIX}replays/${sessionId}`, { headers });
      const data = await res.json();
      if (data.success) {
        setReplayEvents(data.events || []);
      }
    } catch (e) { console.error(e); }
    setReplayLoadingEvents(false);
  };

  const deleteReplay = async (sessionId) => {
    if (!confirm('Are you sure you want to delete this session replay?')) return;
    try {
      const res = await fetch(`${ADMIN_PREFIX}replays/${sessionId}`, { method: 'DELETE', headers });
      const data = await res.json();
      if (data.success) {
        fetchReplays();
      }
    } catch (e) { console.error(e); }
  };

  // Mutators
  const saveSystemSettings = async (slots = slotsInput, override = systemSettings.serverFullOverride, annText = announcementInput, annActive = announcementActiveInput) => {
    try {
      const res = await fetch(ADMIN_PREFIX + 'system-settings', {
        method: 'POST',
        headers,
        body: JSON.stringify({ 
          totalSlots: slots, 
          serverFullOverride: override,
          announcementText: annText,
          announcementActive: annActive
        })
      });
      const data = await res.json();
      if (data.success) {
        setSystemSettings({ 
          totalSlots: slots, 
          serverFullOverride: override, 
          announcementText: annText, 
          announcementActive: annActive 
        });
        setAnnSaveStatus({ success: true, message: 'Announcement settings updated!' });
        setTimeout(() => setAnnSaveStatus(null), 3000);
        fetchStats();
      } else {
        setAnnSaveStatus({ success: false, message: 'Failed to save settings.' });
      }
    } catch (e) { 
      setAnnSaveStatus({ success: false, message: 'Network error occurred.' });
    }
  };

  const handleToggleOverride = () => {
    const nextOverride = !systemSettings.serverFullOverride;
    saveSystemSettings(slotsInput, nextOverride, announcementInput, announcementActiveInput);
  };

  const handleGrantVip = async (userId, days = 30) => {
    try {
      await fetch(ADMIN_PREFIX + 'grant-vip', {
        method: 'POST',
        headers,
        body: JSON.stringify({ userId, days })
      });
    } catch {}
    fetchUsers();
    fetchStats();
    fetchActivity();
  };

  const handleRevokeVip = async (userId) => {
    try {
      await fetch(ADMIN_PREFIX + 'revoke-vip', {
        method: 'POST',
        headers,
        body: JSON.stringify({ userId })
      });
    } catch {}
    fetchUsers();
    fetchStats();
    fetchActivity();
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    if (!addUserForm.email || !addUserForm.password) return;
    try {
      const res = await fetch(ADMIN_PREFIX + 'users/create', {
        method: 'POST',
        headers,
        body: JSON.stringify(addUserForm)
      });
      const data = await res.json();
      if (data.success) {
        setShowAddModal(false);
        setAddUserForm({ email: '', password: '', vipDays: '' });
        fetchUsers();
        fetchStats();
        fetchActivity();
      } else {
        alert(data.error || 'Failed to create user');
      }
    } catch (e) { console.error(e); }
  };

  const handleEditUser = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        userId: editUserForm.userId,
        email: editUserForm.email,
        password: editUserForm.password || undefined,
        vipExpiresAt: editUserForm.hasVip 
          ? (editUserForm.vipDays 
            ? Math.floor(Date.now() / 1000) + (parseInt(editUserForm.vipDays) * 86400)
            : editUserForm.vipExpiresAt)
          : null
      };
      const res = await fetch(ADMIN_PREFIX + 'users/edit', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setShowEditModal(false);
        fetchUsers();
        fetchStats();
        fetchActivity();
      } else {
        alert(data.error || 'Failed to edit user');
      }
    } catch (e) { console.error(e); }
  };

  const handleDeleteUser = async (userId) => {
    try {
      const res = await fetch(`${ADMIN_PREFIX}users/${userId}`, { method: 'DELETE', headers });
      const data = await res.json();
      if (data.success) {
        setShowDeleteConfirm(null);
        fetchUsers();
        fetchStats();
        fetchActivity();
      }
    } catch (e) { console.error(e); }
  };

  const handleUpdateStream = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(ADMIN_PREFIX + 'streams/update', {
        method: 'POST',
        headers,
        body: JSON.stringify(overrideStreamForm)
      });
      const data = await res.json();
      if (data.success) {
        setSelectedStream(null);
        fetchStreams();
        fetchActivity();
      }
    } catch (e) { console.error(e); }
  };

  const updateCookies = async () => {
    setCookieStatus({ loading: true });
    try {
      const res = await fetch(ADMIN_PREFIX + _d("joj|wpv0dsrlmht"), {
        method: 'POST',
        headers,
        body: JSON.stringify(manualCookies)
      });
      const data = await res.json();
      if (data.success) {
        setCookieStatus({ success: true, message: 'Cookies updated successfully!' });
        fetchCookies();
        fetchActivity();
      } else {
        setCookieStatus({ success: false, message: data.error || 'Failed to update cookies' });
      }
    } catch (err) {
      setCookieStatus({ success: false, message: 'Network error' });
    }
  };

  const runCookieRefresher = async () => {
    setBotStatus('running');
    setBotLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] Triggering bot runner...`]);
    try {
      const res = await fetch(ADMIN_PREFIX + _d("vxo1fpsnji0siisiviiu"), { method: 'POST', headers });
      const data = await res.json();
      if (!data.success) {
        setBotStatus('idle');
        alert(data.error || 'Failed to trigger bot');
      }
    } catch (e) {
      setBotStatus('idle');
      console.error(e);
    }
  };

  // Database Actions
  const runDbAction = async (endpoint, actionName) => {
    setDbActionStatus({ loading: true, message: `Running ${actionName}...` });
    try {
      const res = await fetch(endpoint, { method: 'POST', headers });
      const data = await res.json();
      if (data.success) {
        setDbActionStatus({ success: true, message: data.message || 'Action executed successfully!' });
        fetchDbHealth();
        fetchActivity();
      } else {
        setDbActionStatus({ success: false, message: data.error || 'Failed to execute action.' });
      }
    } catch (e) {
      setDbActionStatus({ success: false, message: 'Network error occurred.' });
    }
    setTimeout(() => setDbActionStatus(null), 4000);
  };

  useEffect(() => {
    if (!playingSessionId || replayLoadingEvents || replayEvents.length === 0) return;

    let playerInstance = null;

    const initPlayer = () => {
      const container = document.getElementById('replay-player-container');
      if (!container) return;
      container.innerHTML = '';

      try {
        const PlayerConstructor = window.rrwebPlayer?.default || window.rrwebPlayer;
        if (PlayerConstructor) {
          playerInstance = new PlayerConstructor({
            target: container,
            props: {
              events: replayEvents,
              width: Math.min(window.innerWidth - 64, 1200),
              height: Math.min(window.innerHeight - 200, 700),
              autoPlay: true,
              speedOption: [1, 2, 4, 8, 16]
            }
          });
        }
      } catch (err) {
        console.error('Error instantiating rrweb-player:', err);
      }
    };

    let scriptLoaded = typeof window.rrwebPlayer !== 'undefined';
    let cssLoaded = !!document.querySelector('link[href*="rrweb-player"]');

    const checkAndInit = () => {
      if (typeof window.rrwebPlayer !== 'undefined') {
        initPlayer();
      } else {
        setTimeout(checkAndInit, 100);
      }
    };

    if (!cssLoaded) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://cdn.jsdelivr.net/npm/rrweb-player@latest/dist/style.css';
      document.head.appendChild(link);
    }

    if (!scriptLoaded) {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/rrweb-player@latest/umd/rrweb-player.min.js';
      script.onload = () => {
        checkAndInit();
      };
      document.body.appendChild(script);
    } else {
      initPlayer();
    }

    return () => {
      // Clean up happens via innerHTML reset on change or close
    };
  }, [playingSessionId, replayEvents, replayLoadingEvents]);

  // Life cycles
  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate('/login'); return; }
    if (user.email !== 'aydensatx210@gmail.com') { navigate('/home'); return; }
    
    fetchStats().finally(() => setLoading(false));
    fetchSystemSettings();
    const interval = setInterval(fetchStats, 15000);
    return () => clearInterval(interval);
  }, [authLoading, user]);

  useEffect(() => {
    if (tab === 'users') fetchUsers();
    if (tab === 'visitors') fetchVisitors();
    if (tab === 'replays') fetchReplays();
    if (tab === 'activity') fetchActivity();
    if (tab === 'cookies') { fetchCookies(); fetchBotStatus(); }
    if (tab === 'streams') fetchStreams();
    if (tab === 'database') fetchDbHealth();
  }, [tab, streamsFilter]);

  // Handle Search Debouncing
  useEffect(() => {
    if (tab === 'streams') {
      const t = setTimeout(fetchStreams, 400);
      return () => clearTimeout(t);
    }
  }, [streamsSearch]);

  // Live visitors polling
  useEffect(() => {
    if (tab !== 'visitors' || refreshInterval === 'off') return;
    const intervalMs = parseInt(refreshInterval) * 1000;
    const interval = setInterval(fetchVisitors, intervalMs);
    return () => clearInterval(interval);
  }, [tab, refreshInterval]);

  // Bot Status polling when running
  useEffect(() => {
    if (tab !== 'cookies' || botStatus !== 'running') return;
    const interval = setInterval(fetchBotStatus, 1500);
    return () => clearInterval(interval);
  }, [tab, botStatus]);

  // Date formatter
  const formatDate = (unix) => {
    if (!unix) return '—';
    return new Date(unix * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatDateTime = (unix) => {
    if (!unix) return '—';
    return new Date(unix * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const timeAgo = (ts) => {
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 60) return `Just now`;
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    return `${Math.floor(s / 86400)}d ago`;
  };

  const formatDuration = (start) => {
    if (!start) return '—';
    const s = Math.floor((Date.now() - start) / 1000);
    if (s < 60) return `${s}s`;
    if (s < 3600) return `${Math.floor(s / 60)}m ${s % 60}s`;
    return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex flex-col gap-4 items-center justify-center">
        <RefreshCw className="animate-spin text-white" size={40} />
        <p className="text-gray-400 font-medium tracking-wide uppercase text-xs">Authenticating Server session...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center p-4">
        <div className="bg-[#121212] border border-red-500/20 max-w-md w-full rounded-2xl p-6 text-center shadow-[0_12px_40px_rgba(0,0,0,0.6)]">
          <AlertTriangle className="text-red-500 mx-auto mb-4" size={48} />
          <h2 className="text-xl font-bold text-white mb-2">Access Denied</h2>
          <p className="text-gray-400 text-sm mb-6">{error}</p>
          <button onClick={() => navigate('/home')} className="accent-bg text-black hover:opacity-90 transition-all font-bold px-6 py-3 rounded-xl text-sm w-full uppercase tracking-wider">
            Return Home
          </button>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'users', label: 'Users Directory', icon: Users },
    { id: 'visitors', label: 'Live Visitors', icon: Eye },
    { id: 'replays', label: 'Session Replays', icon: Video },
    { id: 'cookies', label: 'Cookies & Bots', icon: Cookie },
    { id: 'streams', label: 'Stream Catalog', icon: Film },
    { id: 'database', label: 'Database Health', icon: Database }
  ];

  // Filtering users locally
  const filteredUsers = users.filter(u => {
    const matchesSearch = u.email.toLowerCase().includes(usersSearch.toLowerCase()) || u.id.toString().includes(usersSearch);
    const hasVip = u.vip_expires_at && u.vip_expires_at > Math.floor(Date.now() / 1000);
    if (usersFilter === 'vip') return matchesSearch && hasVip;
    if (usersFilter === 'regular') return matchesSearch && !hasVip;
    return matchesSearch;
  });

  const totalUserPages = Math.ceil(filteredUsers.length / usersPerPage);
  const paginatedUsers = filteredUsers.slice((usersPage - 1) * usersPerPage, usersPage * usersPerPage);

  // Active visitors stats
  const mobileCount = visitors.filter(v => v.device === 'Mobile').length;
  const tabletCount = visitors.filter(v => v.device === 'Tablet').length;
  const desktopCount = visitors.length - mobileCount - tabletCount;

  // Browser statistics
  const browserCounts = visitors.reduce((acc, curr) => {
    const b = curr.browser || 'Unknown';
    acc[b] = (acc[b] || 0) + 1;
    return acc;
  }, {});

  // OS statistics
  const osCounts = visitors.reduce((acc, curr) => {
    const o = curr.os || 'Unknown';
    acc[o] = (acc[o] || 0) + 1;
    return acc;
  }, {});

  // Top paths
  const pathCounts = visitors.reduce((acc, curr) => {
    const p = curr.path || '/';
    acc[p] = (acc[p] || 0) + 1;
    return acc;
  }, {});
  const sortedPaths = Object.entries(pathCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <div className="min-h-screen bg-[#050505] text-[#f0f0f0]">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-8">
        
        {/* Header Panel */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 bg-black/40 border border-white/5 p-6 rounded-2xl backdrop-blur-md">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white/5 border border-white/10 rounded-xl accent-text">
              <Shield size={28} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black tracking-tight text-white uppercase">JFilms Commander</h1>
                <span className="bg-red-500/10 text-red-500 border border-red-500/20 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Root</span>
              </div>
              <p className="text-gray-400 text-xs mt-0.5 font-medium">Control panel & analytics for jfilms.net</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => {
                fetchStats();
                if (tab === 'users') fetchUsers();
                if (tab === 'visitors') fetchVisitors();
                if (tab === 'replays') fetchReplays();
                if (tab === 'activity') fetchActivity();
                if (tab === 'cookies') { fetchCookies(); fetchBotStatus(); }
                if (tab === 'streams') fetchStreams();
                if (tab === 'database') fetchDbHealth();
              }}
              className="flex items-center gap-2 text-xs text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 px-4 py-3 rounded-xl transition-all active:scale-95"
            >
              <RefreshCw size={14} /> Synchronize
            </button>
            <button onClick={() => navigate('/home')} className="accent-bg text-black hover:opacity-90 transition-all font-bold px-4 py-3 rounded-xl text-xs uppercase tracking-wider shadow-lg active:scale-95">
              Exit Terminal
            </button>
          </div>
        </div>

        {/* Dashboard Frame Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Left Navigation Column */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-black/40 border border-white/5 p-4 rounded-2xl backdrop-blur-md">
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest px-3 mb-3">Navigation Dashboard</p>
              <nav className="space-y-1">
                {tabs.map(t => {
                  const IconComponent = t.icon;
                  const isActive = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => { setTab(t.id); setUsersPage(1); }}
                      className={`w-full flex items-center justify-between px-3 py-3 rounded-xl text-xs font-semibold tracking-wide uppercase transition-all duration-300 active:scale-98 ${
                        isActive 
                          ? 'bg-white text-black shadow-lg font-black' 
                          : 'text-gray-400 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <IconComponent size={16} />
                        <span>{t.label}</span>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Quick Status Info panel */}
            <div className="bg-black/40 border border-white/5 p-5 rounded-2xl backdrop-blur-md space-y-4">
              <h3 className="text-xs font-black uppercase text-white tracking-widest border-b border-white/5 pb-2">System Core</h3>
              <div className="flex justify-between text-xs">
                <span className="text-gray-400">Database Engine:</span>
                <span className="font-mono text-green-400 font-bold">SQLite 3</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-gray-400">API Status:</span>
                <span className="font-mono text-green-400 font-bold">200 OK</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-gray-400">Socket.io Gateway:</span>
                <span className={`font-mono font-bold ${socketConnected ? 'text-green-400' : 'text-yellow-400 animate-pulse'}`}>
                  {socketConnected ? 'Connected' : 'Polling'}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-gray-400">Server Slot Mode:</span>
                <span className={`font-mono font-bold ${systemSettings.serverFullOverride ? 'text-red-400' : 'text-green-400'}`}>
                  {systemSettings.serverFullOverride ? 'Override Full' : 'Automated'}
                </span>
              </div>
            </div>
          </div>

          {/* Right Main Content area */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* OVERVIEW TAB */}
            {tab === 'overview' && stats && (
              <div className="space-y-6 tab-transition">
                
                {/* Stats cards Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <StatCard icon={Eye} label="Active Visitors" value={stats.activeVisitors} color="text-green-400" detail="Active web socket heartbeat sessions" />
                  <StatCard icon={Users} label="Registered Accounts" value={stats.totalUsers} color="text-blue-400" detail="Total SQLite record counts" />
                  <StatCard icon={Crown} label="Premium VIPs" value={stats.vipUsers} color="text-yellow-400" detail={`${Math.round((stats.vipUsers / stats.totalUsers) * 100) || 0}% subscription ratio`} />
                  <StatCard icon={UserPlus} label="New Signups (24h)" value={stats.recentSignups} color="text-purple-400" detail="Accounts registered in past day" />
                </div>

                {/* Server control and announcement banner */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  
                  {/* Slot Configuration Panel */}
                  <div className="md:col-span-2 bg-black/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md flex flex-col justify-between">
                    <div>
                      <h2 className="text-sm font-black uppercase text-white tracking-widest flex items-center gap-2 mb-4">
                        <Server size={18} className="accent-text" /> Server Capacity Controller
                      </h2>
                      <p className="text-gray-400 text-xs leading-relaxed mb-6">
                        Manage visitor slot capacities. When the slots fill up, non-VIP users receive a Server Full overlay blocking access. Auto-toggles can force block access.
                      </p>
                    </div>

                    <div className="space-y-4">
                      {/* Active slots visual display */}
                      <div>
                        <div className="flex justify-between text-xs font-semibold mb-1">
                          <span className="text-gray-400">Server Slot Utilization</span>
                          <span className="text-white">{stats.activeVisitors} / {systemSettings.totalSlots} Slots</span>
                        </div>
                        <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden border border-white/5">
                          <div 
                            className="h-full accent-bg rounded-full shadow-[0_0_10px_var(--accent-glow)] transition-all duration-500"
                            style={{ width: `${Math.min(100, (stats.activeVisitors / systemSettings.totalSlots) * 100)}%` }}
                          />
                        </div>
                      </div>

                      {/* Controls input & save */}
                      <div className="flex flex-wrap items-center gap-4 pt-2">
                        <div className="flex items-center gap-2">
                          <label className="text-xs text-gray-400 font-bold uppercase tracking-wider">Modify Limit:</label>
                          <input 
                            type="number" 
                            min="1" 
                            max="2000" 
                            value={slotsInput} 
                            onChange={e => setSlotsInput(parseInt(e.target.value) || 0)}
                            className="bg-black/60 border border-white/10 rounded-xl px-3 py-2 w-20 text-center text-xs font-mono focus:outline-none focus:border-white text-white" 
                          />
                        </div>
                        <button 
                          onClick={() => saveSystemSettings(slotsInput, systemSettings.serverFullOverride, announcementInput, announcementActiveInput)}
                          className="bg-white hover:bg-white/90 text-black font-black text-[10px] tracking-widest uppercase px-4 py-2.5 rounded-xl transition-all active:scale-95"
                        >
                          Commit Slots
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Override Mode Panel */}
                  <div className="bg-black/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md flex flex-col justify-between">
                    <div>
                      <h2 className="text-sm font-black uppercase text-white tracking-widest flex items-center gap-2 mb-3">
                        <Shield size={18} className="accent-text" /> Gate override
                      </h2>
                      <p className="text-gray-400 text-[11px] leading-relaxed">
                        Manually trigger the Server Full block across all landing sections instantly. Forces regular accounts to see "slots full" dialog.
                      </p>
                    </div>

                    <div className="pt-4 border-t border-white/5 mt-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs text-gray-300 font-bold">Lock Gate status</p>
                          <p className={`text-[10px] font-mono mt-0.5 ${systemSettings.serverFullOverride ? 'text-red-400 animate-pulse' : 'text-green-400'}`}>
                            {systemSettings.serverFullOverride ? 'FORCE FULL ACTIVE' : 'GATE CONTROL AUTOMATED'}
                          </p>
                        </div>
                        <button onClick={handleToggleOverride} className="focus:outline-none transition-all active:scale-95">
                          {systemSettings.serverFullOverride ? (
                            <ToggleRight size={44} className="text-red-500 fill-red-500/20" />
                          ) : (
                            <ToggleLeft size={44} className="text-gray-500" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                </div>

                {/* Announcement Banner Builder */}
                <div className="bg-black/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-black uppercase text-white tracking-widest flex items-center gap-2">
                      <Settings size={18} className="accent-text" /> Global Site Announcement Banner
                    </h2>
                    <div className="flex items-center gap-2">
                      <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Active Banner Status:</label>
                      <button 
                        type="button"
                        onClick={() => setAnnouncementActiveInput(!announcementActiveInput)} 
                        className="focus:outline-none"
                      >
                        {announcementActiveInput ? (
                          <ToggleRight size={36} className="text-green-400 fill-green-400/20" />
                        ) : (
                          <ToggleLeft size={36} className="text-gray-500" />
                        )}
                      </button>
                    </div>
                  </div>
                  
                  <p className="text-gray-400 text-xs mb-4 leading-relaxed">
                    Set a site-wide broadcast message. Renders as a glowing, prominent bar at the very top of all streaming catalog pages.
                  </p>

                  <div className="space-y-4">
                    <textarea 
                      value={announcementInput}
                      onChange={e => setAnnouncementInput(e.target.value)}
                      placeholder="Type announcement message here... e.g. We are undergoing scheduled system checks on our premium players. Regular users may experience load delays."
                      rows="2"
                      className="w-full bg-black/60 border border-white/10 text-xs text-white rounded-xl px-4 py-3 focus:outline-none focus:border-white resize-none"
                    />

                    <div className="flex items-center justify-between">
                      {annSaveStatus ? (
                        <span className={`text-xs ${annSaveStatus.success ? 'text-green-400 font-semibold' : 'text-red-400'}`}>
                          {annSaveStatus.message}
                        </span>
                      ) : <span />}
                      <button
                        onClick={() => saveSystemSettings(slotsInput, systemSettings.serverFullOverride, announcementInput, announcementActiveInput)}
                        className="bg-white hover:bg-white/90 text-black font-black text-[10px] tracking-widest uppercase px-4 py-2.5 rounded-xl transition active:scale-95"
                      >
                        Save Announcement
                      </button>
                    </div>
                  </div>
                </div>

                {/* Audit trail / Activity Feed */}
                <div className="bg-black/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md">
                  <h2 className="text-sm font-black uppercase text-white tracking-widest flex items-center gap-2 mb-4">
                    <Activity size={18} className="accent-text" /> Persistent Audit Feed
                  </h2>
                  <div className="divide-y divide-white/5 max-h-[300px] overflow-y-auto pr-2 custom-scroll space-y-0.5">
                    {activity.slice(0, 15).map((a, i) => (
                      <div key={i} className="py-2.5 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-3">
                          <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded border ${
                            a.type === 'server' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                            a.type === 'user' ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' :
                            a.type === 'cookies' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' :
                            a.type === 'comment' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                            'bg-green-500/10 text-green-400 border-green-500/20'
                          }`}>
                            {a.type}
                          </span>
                          <span className="text-gray-300 font-medium">{a.detail}</span>
                        </div>
                        <span className="text-[10px] text-gray-500 font-mono">{timeAgo(a.timestamp)}</span>
                      </div>
                    ))}
                    {activity.length === 0 && (
                      <p className="text-gray-500 text-center py-8 text-xs">Audit log database is empty.</p>
                    )}
                  </div>
                </div>

              </div>
            )}

            {/* USERS DIRECTORY TAB */}
            {tab === 'users' && (
              <div className="bg-black/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md space-y-6 tab-transition">
                
                {/* Filters, search and actions */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-black uppercase text-white tracking-widest">Registered User Index</h2>
                    <p className="text-gray-400 text-xs mt-0.5 font-medium">Manage accounts, password hashes, and subscription status</p>
                  </div>
                  <button 
                    onClick={() => setShowAddModal(true)}
                    className="flex items-center justify-center gap-2 accent-bg text-black font-black text-xs tracking-wider uppercase px-4 py-3 rounded-xl transition-all active:scale-95"
                  >
                    <Plus size={14} /> Create User
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  {/* Search box */}
                  <div className="relative flex-1">
                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input 
                      type="text" 
                      placeholder="Search accounts by email address or ID..." 
                      value={usersSearch}
                      onChange={e => { setUsersSearch(e.target.value); setUsersPage(1); }}
                      className="bg-black/60 border border-white/10 rounded-xl pl-10 pr-4 py-3 w-full text-xs placeholder-gray-500 focus:outline-none focus:border-white text-white"
                    />
                  </div>

                  {/* Filter dropdown */}
                  <div className="flex gap-1 bg-black/60 p-1 rounded-xl border border-white/10 w-fit">
                    {['all', 'vip', 'regular'].map(f => (
                      <button
                        key={f}
                        onClick={() => { setUsersFilter(f); setUsersPage(1); }}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition ${
                          usersFilter === f ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-white'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Table list */}
                <div className="overflow-x-auto border border-white/5 rounded-xl bg-black/20">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/5 bg-white/2 text-gray-400 uppercase tracking-widest text-[9px] font-bold">
                        <th className="px-4 py-3">ID</th>
                        <th className="px-4 py-3">Account Email</th>
                        <th className="px-4 py-3">VIP Subscription</th>
                        <th className="px-4 py-3">Joined Date</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-medium">
                      {paginatedUsers.map(u => {
                        const hasVip = u.vip_expires_at && u.vip_expires_at > Math.floor(Date.now() / 1000);
                        return (
                          <tr key={u.id} className="hover:bg-white/2 transition-colors">
                            <td className="px-4 py-4 text-gray-500 font-mono">{u.id}</td>
                            <td className="px-4 py-4 text-white font-semibold">
                              {u.email}
                              {hasVip && (
                                <span className="ml-2 bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 text-[9px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                                  VIP
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-4">
                              {hasVip ? (
                                <div className="flex items-center gap-1.5 text-yellow-400 font-mono text-[11px]">
                                  <Calendar size={12} />
                                  <span>Expires {formatDate(u.vip_expires_at)}</span>
                                </div>
                              ) : (
                                <span className="text-gray-500 font-mono text-[11px]">Regular Account</span>
                              )}
                            </td>
                            <td className="px-4 py-4 text-gray-400 font-mono text-[11px]">{formatDateTime(u.created_at)}</td>
                            <td className="px-4 py-4">
                              <div className="flex items-center justify-end gap-2">
                                <button 
                                  onClick={() => {
                                    setEditUserForm({
                                      userId: u.id,
                                      email: u.email,
                                      password: '',
                                      vipExpiresAt: u.vip_expires_at || '',
                                      hasVip: hasVip,
                                      vipDays: ''
                                    });
                                    setShowEditModal(true);
                                  }}
                                  className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-gray-300 hover:text-white transition active:scale-95"
                                  title="Edit Profile Settings"
                                >
                                  <Edit size={12} />
                                </button>
                                {hasVip ? (
                                  <button 
                                    onClick={() => handleRevokeVip(u.id)}
                                    className="px-2.5 py-1.5 bg-yellow-500/10 hover:bg-yellow-500/20 border border-yellow-500/20 rounded-lg text-[10px] font-bold text-yellow-400 tracking-wider uppercase transition active:scale-95"
                                    title="Revoke VIP Access"
                                  >
                                    Revoke
                                  </button>
                                ) : (
                                  <button 
                                    onClick={() => handleGrantVip(u.id, 30)}
                                    className="px-2.5 py-1.5 bg-green-500/10 hover:bg-green-500/20 border border-green-500/20 rounded-lg text-[10px] font-bold text-green-400 tracking-wider uppercase transition active:scale-95"
                                    title="Grant 30 Days VIP"
                                  >
                                    +30D VIP
                                  </button>
                                )}
                                <button 
                                  onClick={() => setShowDeleteConfirm(u)}
                                  className="p-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-lg text-red-400 hover:text-red-300 transition active:scale-95"
                                  title="Ban/Delete Account"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {paginatedUsers.length === 0 && (
                        <tr>
                          <td colSpan="5" className="px-4 py-8 text-center text-gray-500">No matching user accounts registered.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                {totalUserPages > 1 && (
                  <div className="flex items-center justify-between border-t border-white/5 pt-4">
                    <p className="text-[11px] text-gray-500 font-bold uppercase tracking-wider">
                      Showing {(usersPage - 1) * usersPerPage + 1} - {Math.min(filteredUsers.length, usersPage * usersPerPage)} of {filteredUsers.length} accounts
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setUsersPage(p => Math.max(1, p - 1))}
                        disabled={usersPage === 1}
                        className="px-3.5 py-2 rounded-xl text-xs bg-white/5 border border-white/10 text-gray-300 disabled:opacity-30 disabled:pointer-events-none hover:text-white transition active:scale-95"
                      >
                        Prev
                      </button>
                      <button
                        onClick={() => setUsersPage(p => Math.min(totalUserPages, p + 1))}
                        disabled={usersPage === totalUserPages}
                        className="px-3.5 py-2 rounded-xl text-xs bg-white/5 border border-white/10 text-gray-300 disabled:opacity-30 disabled:pointer-events-none hover:text-white transition active:scale-95"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}

              </div>
            )}

            {/* LIVE VISITORS TAB */}
            {tab === 'visitors' && (
              <div className="bg-black/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md space-y-6 tab-transition">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-black uppercase text-white tracking-widest flex items-center gap-2">
                      <span className="w-2.5 h-2.5 bg-green-400 rounded-full animate-ping" />
                      Live Visitor Feeds
                    </h2>
                    <p className="text-gray-400 text-xs mt-0.5 font-medium">Real-time trace logs of users browsing the platform</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Auto refresh:</label>
                    <select 
                      value={refreshInterval}
                      onChange={e => setRefreshInterval(e.target.value)}
                      className="bg-black border border-white/10 text-gray-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-white font-bold"
                    >
                      <option value="off">Off</option>
                      <option value="5">Every 5s</option>
                      <option value="15">Every 15s</option>
                      <option value="30">Every 30s</option>
                    </select>
                  </div>
                </div>

                {/* Analytical breakdowns */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  
                  {/* Device and visitors numbers */}
                  <div className="border border-white/5 bg-white/2 p-5 rounded-2xl space-y-4">
                    <h3 className="text-xs font-black uppercase text-white tracking-widest border-b border-white/5 pb-2">Traffic Nodes</h3>
                    <div className="flex justify-between text-xs items-center">
                      <span className="text-gray-400">Online Visitors:</span>
                      <span className="font-mono text-white font-bold text-lg">{visitors.length}</span>
                    </div>
                    <div className="space-y-2 pt-2">
                      <div>
                        <div className="flex justify-between text-[10px] text-gray-400 mb-1">
                          <span>Desktop Nodes</span>
                          <span>{desktopCount} ({Math.round((desktopCount/visitors.length)*100) || 0}%)</span>
                        </div>
                        <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                          <div className="h-full bg-blue-500 rounded-full" style={{ width: `${(desktopCount/visitors.length)*100 || 0}%` }} />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] text-gray-400 mb-1">
                          <span>Mobile Devices</span>
                          <span>{mobileCount} ({Math.round((mobileCount/visitors.length)*100) || 0}%)</span>
                        </div>
                        <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                          <div className="h-full bg-purple-500 rounded-full" style={{ width: `${(mobileCount/visitors.length)*100 || 0}%` }} />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] text-gray-400 mb-1">
                          <span>Tablet Panels</span>
                          <span>{tabletCount} ({Math.round((tabletCount/visitors.length)*100) || 0}%)</span>
                        </div>
                        <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                          <div className="h-full bg-green-500 rounded-full" style={{ width: `${(tabletCount/visitors.length)*100 || 0}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Browser Breakdown */}
                  <div className="border border-white/5 bg-white/2 p-5 rounded-2xl space-y-3">
                    <h3 className="text-xs font-black uppercase text-white tracking-widest border-b border-white/5 pb-2">Browser Agents</h3>
                    <div className="space-y-2 overflow-y-auto max-h-[140px] pr-1 custom-scroll">
                      {Object.entries(browserCounts).sort((a,b)=>b[1]-a[1]).map(([browser, count]) => (
                        <div key={browser} className="flex justify-between text-xs">
                          <span className="text-gray-400">{browser}</span>
                          <span className="font-mono text-white">{count} ({Math.round((count/visitors.length)*100) || 0}%)</span>
                        </div>
                      ))}
                      {visitors.length === 0 && <p className="text-gray-600 text-center py-8 text-[11px]">No browsers detected.</p>}
                    </div>
                  </div>

                  {/* OS Breakdown */}
                  <div className="border border-white/5 bg-white/2 p-5 rounded-2xl space-y-3">
                    <h3 className="text-xs font-black uppercase text-white tracking-widest border-b border-white/5 pb-2">Operating Systems</h3>
                    <div className="space-y-2 overflow-y-auto max-h-[140px] pr-1 custom-scroll">
                      {Object.entries(osCounts).sort((a,b)=>b[1]-a[1]).map(([os, count]) => (
                        <div key={os} className="flex justify-between text-xs">
                          <span className="text-gray-400">{os}</span>
                          <span className="font-mono text-white">{count} ({Math.round((count/visitors.length)*100) || 0}%)</span>
                        </div>
                      ))}
                      {visitors.length === 0 && <p className="text-gray-600 text-center py-8 text-[11px]">No OS platforms detected.</p>}
                    </div>
                  </div>

                </div>

                {/* Most active paths */}
                <div className="border border-white/5 bg-white/2 p-5 rounded-2xl space-y-3">
                  <h3 className="text-xs font-black uppercase text-white tracking-widest border-b border-white/5 pb-2">Hotspots (Most Active Pages)</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
                    {sortedPaths.map(([path, count]) => (
                      <div key={path} className="bg-black/40 border border-white/5 rounded-xl p-3 text-center">
                        <p className="text-white font-mono font-bold text-sm truncate" title={path}>{path}</p>
                        <p className="text-[10px] text-gray-500 uppercase tracking-wider mt-1">{count} Active User{count > 1 ? 's' : ''}</p>
                      </div>
                    ))}
                    {sortedPaths.length === 0 && (
                      <p className="col-span-5 text-gray-600 text-center py-4 text-xs">No active page hotspots detected.</p>
                    )}
                  </div>
                </div>
                {/* Table index */}
                <div className="overflow-x-auto border border-white/5 rounded-xl bg-black/20">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/5 bg-white/2 text-gray-400 uppercase tracking-widest text-[9px] font-bold">
                        <th className="px-4 py-3">Trace Node</th>
                        <th className="px-4 py-3">Location</th>
                        <th className="px-4 py-3">Viewport / Network</th>
                        <th className="px-4 py-3">Current Location</th>
                        <th className="px-4 py-3">Browser Session</th>
                        <th className="px-4 py-3">Source Referrer</th>
                        <th className="px-4 py-3 text-right">Last Heartbeat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-medium font-mono text-[11px]">
                      {visitors.map((v, i) => {
                        const isWatching = v.path.includes('/watch/');
                        
                        // Map country codes to flag emojis dynamically
                        const getFlagEmoji = (countryCode) => {
                          if (!countryCode) return '🌐';
                          const codePoints = countryCode
                            .toUpperCase()
                            .split('')
                            .map(char => 127397 + char.charCodeAt(0));
                          try {
                            return String.fromCodePoint(...codePoints);
                          } catch {
                            return '🌐';
                          }
                        };
                        
                        const countryName = v.country ? `${getFlagEmoji(v.country)} ${v.country}` : '🌐 Unknown';

                        return (
                          <tr key={i} className="hover:bg-white/2 transition-colors">
                            <td className="px-4 py-3.5">
                              <div className="flex flex-col">
                                <span className="text-white font-semibold">{v.ip}</span>
                                <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider font-sans">{v.email || 'Guest'}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-gray-300 font-sans font-semibold text-xs">{countryName}</td>
                            <td className="px-4 py-3.5 text-gray-300">
                              <div className="flex flex-col">
                                <span className="text-white">{v.resolution || 'Unknown'}</span>
                                <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider font-sans">{v.connectionType || 'unknown'}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2 max-w-[280px]">
                                {isWatching ? (
                                  <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                                  </span>
                                ) : (
                                  <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-yellow-500"></span>
                                  </span>
                                )}
                                <div className="flex flex-col truncate">
                                  <span className="text-white font-semibold font-sans truncate" title={v.path}>
                                    {v.path}
                                  </span>
                                  <span className="text-[10px] font-sans font-bold uppercase tracking-widest truncate">
                                    {isWatching ? (
                                      v.watchTitle && v.watchTitle.includes('Watching') ? (
                                        <span className="text-green-400">
                                          Watching:{' '}
                                          <span className="text-white font-semibold normal-case">
                                            {v.watchTitle.replace('JFilms - Watching ', '').replace('Watching ', '')}
                                          </span>
                                        </span>
                                      ) : (
                                        <span className="text-green-400">Watching Stream</span>
                                      )
                                    ) : (
                                      <span className="text-gray-500">Browsing Catalog</span>
                                    )}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 font-sans font-semibold text-gray-400">{formatDuration(v.sessionStart)}</td>
                            <td className="px-4 py-3.5 font-sans font-semibold text-gray-500 truncate max-w-[140px]" title={v.referrer}>{v.referrer.replace(/https?:\/\/[^\/]+/, '') || 'Direct'}</td>
                            <td className="px-4 py-3.5 text-right text-gray-500 font-sans font-semibold">{timeAgo(v.lastSeen)}</td>
                          </tr>
                        );
                      })}
                      {visitors.length === 0 && (
                        <tr>
                          <td colSpan="7" className="px-4 py-8 text-center text-gray-500 font-sans font-semibold">No active visitors tracked in cache.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

              </div>
            )}

            {/* SESSION REPLAYS TAB */}
            {tab === 'replays' && (
              <div className="bg-black/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md space-y-6 tab-transition">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-black uppercase text-white tracking-widest flex items-center gap-2">
                      <Video size={18} className="accent-text" />
                      Recorded Session Replays
                    </h2>
                    <p className="text-gray-400 text-xs mt-0.5 font-medium">Passively captured visitor sessions with high-fidelity interactions</p>
                  </div>

                  <button
                    onClick={fetchReplays}
                    className="flex items-center gap-2 text-xs text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 px-4 py-2.5 rounded-xl transition-all active:scale-95 font-bold"
                  >
                    <RefreshCw size={14} className={replaysLoading ? "animate-spin" : ""} /> Refresh List
                  </button>
                </div>

                {/* Table list */}
                <div className="overflow-x-auto border border-white/5 rounded-xl bg-black/20 font-sans">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/5 bg-white/2 text-gray-400 uppercase tracking-widest text-[9px] font-bold">
                        <th className="px-4 py-3">Session ID</th>
                        <th className="px-4 py-3">Visitor IP</th>
                        <th className="px-4 py-3">Last Path</th>
                        <th className="px-4 py-3">Device / OS</th>
                        <th className="px-4 py-3">Recorded Time</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-medium font-mono text-[11px]">
                      {replays.map((r) => (
                        <tr key={r.session_id} className="hover:bg-white/2 transition-colors">
                          <td className="px-4 py-3.5 text-gray-400 font-semibold max-w-[120px] truncate" title={r.session_id}>{r.session_id}</td>
                          <td className="px-4 py-3.5 text-gray-300">{r.ip ? r.ip.substring(0, 8) + '...' : 'Unknown'}</td>
                          <td className="px-4 py-3.5 text-white">{r.current_path || '/'}</td>
                          <td className="px-4 py-3.5 text-gray-300 font-sans">
                            <span className="mr-2 px-1.5 py-0.5 bg-white/5 rounded text-[10px]">{r.device || 'Desktop'}</span>
                            <span className="text-gray-500 text-[10px]">{r.browser || 'Unknown'} ({r.os || 'Unknown'})</span>
                          </td>
                          <td className="px-4 py-3.5 text-gray-400 font-sans">{formatDateTime(r.updated_at)}</td>
                          <td className="px-4 py-3.5 font-sans">
                            <div className="flex items-center justify-end gap-2 font-sans">
                              <button
                                onClick={() => playReplay(r.session_id)}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-green-500/10 hover:bg-green-500/20 border border-green-500/20 rounded-lg text-[10px] font-black uppercase text-green-400 tracking-wider transition active:scale-95"
                                title="Play Session"
                              >
                                <Play size={10} className="fill-green-400/20" /> Play
                              </button>
                              <button
                                onClick={() => deleteReplay(r.session_id)}
                                className="p-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-lg text-red-400 hover:text-red-300 transition active:scale-95"
                                title="Delete Replay"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {replays.length === 0 && (
                        <tr>
                          <td colSpan="6" className="px-4 py-8 text-center text-gray-500 font-sans">
                            {replaysLoading ? (
                              <div className="flex items-center justify-center gap-2">
                                <RefreshCw className="animate-spin text-gray-500" size={16} />
                                <span>Loading recorded sessions...</span>
                              </div>
                            ) : (
                              'No recorded sessions found in the database.'
                            )}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* COOKIES & BOTS TAB */}
            {tab === 'cookies' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 tab-transition">
                
                {/* Manual entry */}
                <div className="bg-black/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md flex flex-col justify-between">
                  <div>
                    <h2 className="text-sm font-black uppercase text-white tracking-widest flex items-center gap-2 mb-2">
                      <Cookie size={18} className="accent-text" /> Cookies credentials
                    </h2>
                    <p className="text-gray-400 text-xs leading-relaxed mb-6 font-medium">
                      Manually paste Flixtor cookie keys extracted from your browser DevTools. Cookies bypass Cloudflare protections on our stream crawler.
                    </p>

                    <div className="space-y-4">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">cf_clearance cookie value</label>
                        <input
                          type="text"
                          value={manualCookies.cf_clearance}
                          onChange={e => setManualCookies({ ...manualCookies, cf_clearance: e.target.value })}
                          placeholder="Paste cf_clearance cookie key..."
                          className="w-full bg-black/60 border border-white/10 text-white text-xs px-4 py-3 rounded-xl focus:outline-none focus:border-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">_clrnc cookie value</label>
                        <input
                          type="text"
                          value={manualCookies._clrnc}
                          onChange={e => setManualCookies({ ...manualCookies, _clrnc: e.target.value })}
                          placeholder="Paste _clrnc cookie key..."
                          className="w-full bg-black/60 border border-white/10 text-white text-xs px-4 py-3 rounded-xl focus:outline-none focus:border-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">vipLogin (optional override)</label>
                        <input
                          type="text"
                          value={manualCookies.vipLogin}
                          onChange={e => setManualCookies({ ...manualCookies, vipLogin: e.target.value })}
                          placeholder="Paste vipLogin for VIP streams..."
                          className="w-full bg-black/60 border border-white/10 text-white text-xs px-4 py-3 rounded-xl focus:outline-none focus:border-white font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-white/5 mt-6 space-y-4">
                    {cookieStatus && (
                      <div className={`flex items-center gap-2 text-xs ${cookieStatus.success ? 'text-green-400 font-semibold' : 'text-red-400'}`}>
                        {cookieStatus.success ? <CheckCircle size={14} /> : <XCircle size={14} />}
                        {cookieStatus.message}
                      </div>
                    )}
                    
                    <button
                      onClick={updateCookies}
                      disabled={cookieStatus?.loading || !manualCookies.cf_clearance || !manualCookies._clrnc}
                      className="w-full bg-white hover:bg-white/90 disabled:bg-white/5 disabled:text-gray-500 text-black font-black py-3.5 rounded-xl text-xs uppercase tracking-widest transition flex items-center justify-center gap-2 active:scale-98"
                    >
                      {cookieStatus?.loading ? <RefreshCw className="animate-spin" size={14} /> : <Cookie size={14} />}
                      Update Database Keys
                    </button>

                    {cookiesData && (
                      <div className="text-[10px] text-gray-500 font-mono text-center">
                        Last DB change: {new Date(cookiesData.updatedAt).toLocaleString()}
                      </div>
                    )}
                  </div>
                </div>

                {/* Bot Automations console */}
                <div className="bg-black/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h2 className="text-sm font-black uppercase text-white tracking-widest flex items-center gap-2">
                        <Terminal size={18} className="accent-text" /> Bot Refresher Console
                      </h2>
                      <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded tracking-wider ${
                        botStatus === 'running' ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 animate-pulse' : 'bg-white/5 text-gray-400 border border-white/10'
                      }`}>
                        {botStatus === 'running' ? 'Active Bot' : 'Bot Idle'}
                      </span>
                    </div>
                    <p className="text-gray-400 text-xs leading-relaxed mb-4 font-medium">
                      Trigger the headless Puppeteer stealth crawler on the server. The bot solves Cloudflare challenges, extracts cookies, validates headers, and saves results automatically.
                    </p>

                    {/* Console Logger box */}
                    <div className="bg-[#050505] border border-white/10 rounded-xl p-4 h-[240px] font-mono text-[10px] overflow-y-auto custom-scroll text-green-500 space-y-1">
                      {botLogs.map((log, idx) => (
                        <div key={idx} className={log.includes('[ERROR]') ? 'text-red-400' : log.includes('[WARN]') ? 'text-yellow-400' : 'text-green-500'}>
                          {log}
                        </div>
                      ))}
                      {botLogs.length === 0 && (
                        <p className="text-gray-600 text-center py-16">Terminal logs inactive. Start process to pipe stdout stream.</p>
                      )}
                    </div>
                  </div>

                  <div className="pt-6 border-t border-white/5 mt-4">
                    <button
                      onClick={runCookieRefresher}
                      disabled={botStatus === 'running'}
                      className="w-full bg-white hover:bg-white/90 disabled:bg-white/5 disabled:text-gray-500 text-black font-black py-3.5 rounded-xl text-xs uppercase tracking-widest transition flex items-center justify-center gap-2 active:scale-98"
                    >
                      <Play size={14} /> Run Headless Bot
                    </button>
                  </div>
                </div>

              </div>
            )}

            {/* STREAM CATALOG MANAGER TAB */}
            {tab === 'streams' && (
              <div className="bg-black/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md space-y-6 tab-transition">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-black uppercase text-white tracking-widest">Stream Catalog Resolutions</h2>
                    <p className="text-gray-400 text-xs mt-0.5 font-medium">Manage stream availability state and CAM quality overrides manually</p>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Quality filter:</label>
                    <select
                      value={streamsFilter}
                      onChange={e => setStreamsFilter(e.target.value)}
                      className="bg-black border border-white/10 text-gray-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-white font-bold"
                    >
                      <option value="all">All Channels</option>
                      <option value="cam">CAM Quality Only</option>
                      <option value="hd">HD Stream Channels</option>
                      <option value="not_available">Not Available</option>
                    </select>
                  </div>
                </div>

                <div className="relative">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input 
                    type="text" 
                    placeholder="Search stream index by TMDB ID..." 
                    value={streamsSearch}
                    onChange={e => setStreamsSearch(e.target.value)}
                    className="bg-black/60 border border-white/10 rounded-xl pl-10 pr-4 py-3 w-full text-xs placeholder-gray-500 focus:outline-none focus:border-white text-white"
                  />
                </div>

                <div className="overflow-x-auto border border-white/5 rounded-xl bg-black/20">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/5 bg-white/2 text-gray-400 uppercase tracking-widest text-[9px] font-bold">
                        <th className="px-4 py-3">TMDB ID</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Format Quality</th>
                        <th className="px-4 py-3">Last Crawled</th>
                        <th className="px-4 py-3 text-right">Override</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-medium font-mono text-[11px]">
                      {streams.map(s => (
                        <tr key={s.tmdb_id} className="hover:bg-white/2 transition-colors">
                          <td className="px-4 py-4 text-white font-semibold">{s.tmdb_id}</td>
                          <td className="px-4 py-4">
                            <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                              s.is_available === 1 ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
                            }`}>
                              {s.is_available === 1 ? 'Available' : 'Broken'}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            {s.is_available === 1 ? (
                              s.is_cam === 1 ? (
                                <span className="bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wider">
                                  CAM Quality
                                </span>
                              ) : (
                                <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wider">
                                  1080P HD
                                </span>
                              )
                            ) : (
                              <span className="text-gray-600">—</span>
                            )}
                          </td>
                          <td className="px-4 py-4 text-gray-400">{formatDateTime(s.last_checked)}</td>
                          <td className="px-4 py-4 text-right">
                            <button
                              onClick={() => {
                                setOverrideStreamForm({
                                  tmdbId: s.tmdb_id,
                                  isAvailable: s.is_available === 1,
                                  isCam: s.is_cam === 1
                                });
                                setSelectedStream(s.tmdb_id);
                              }}
                              className="px-2.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[10px] font-bold text-gray-300 hover:text-white uppercase transition active:scale-95 animate-hover-spin"
                            >
                              Configure
                            </button>
                          </td>
                        </tr>
                      ))}
                      {streams.length === 0 && (
                        <tr>
                          <td colSpan="5" className="px-4 py-8 text-center text-gray-500">No stream channels indexes matched.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

              </div>
            )}

            {/* DATABASE HEALTH & MAINTENANCE TAB */}
            {tab === 'database' && (
              <div className="bg-black/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md space-y-6 tab-transition">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-black uppercase text-white tracking-widest flex items-center gap-2">
                      <Database size={18} className="accent-text" /> Database Health & Diagnostics
                    </h2>
                    <p className="text-gray-400 text-xs mt-0.5 font-medium">Monitor sizes, counts, and execute SQLite optimization pipelines</p>
                  </div>
                  <button
                    onClick={fetchDbHealth}
                    disabled={dbLoading}
                    className="p-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-gray-300 hover:text-white transition active:scale-95 disabled:opacity-30"
                  >
                    <RefreshCw size={14} className={dbLoading ? "animate-spin" : ""} />
                  </button>
                </div>

                {dbHealth && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    
                    {/* Size and parameters */}
                    <div className="md:col-span-1 border border-white/5 bg-white/2 p-5 rounded-2xl space-y-4">
                      <h3 className="text-xs font-black uppercase text-white tracking-widest border-b border-white/5 pb-2">Storage footprint</h3>
                      <div className="space-y-3">
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">Local File Path</span>
                          <span className="text-xs text-white font-mono truncate max-w-full" title={dbHealth.dbPath}>{dbHealth.dbPath}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-400">Total File Size:</span>
                          <span className="font-mono text-white font-bold text-sm bg-white/5 border border-white/10 px-2 py-1 rounded">{dbHealth.dbSize}</span>
                        </div>
                      </div>
                    </div>

                    {/* Table row counts */}
                    <div className="md:col-span-2 border border-white/5 bg-white/2 p-5 rounded-2xl space-y-3">
                      <h3 className="text-xs font-black uppercase text-white tracking-widest border-b border-white/5 pb-2">Record Count Indices</h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {Object.entries(dbHealth.counts).map(([tbl, count]) => (
                          <div key={tbl} className="bg-black/40 border border-white/5 p-3 rounded-xl flex justify-between items-center text-xs">
                            <span className="text-gray-400 font-mono text-[11px] capitalize">{tbl.replace('_', ' ')}</span>
                            <span className="font-mono text-white font-black">{count}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                )}

                {/* Database Actions/Utilities */}
                <div className="space-y-4 pt-2">
                  <h3 className="text-xs font-black uppercase text-white tracking-widest border-b border-white/5 pb-2">Database Maintenance</h3>
                  
                  {dbActionStatus && (
                    <div className={`p-4 rounded-xl border text-xs ${
                      dbActionStatus.loading ? 'bg-yellow-500/10 border-yellow-500/20 text-yellow-400' :
                      dbActionStatus.success ? 'bg-green-500/10 border-green-500/20 text-green-400 font-bold' :
                      'bg-red-500/10 border-red-500/20 text-red-400'
                    }`}>
                      {dbActionStatus.message}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Action Card: Vacuum */}
                    <div className="bg-white/2 border border-white/5 p-5 rounded-2xl flex flex-col justify-between h-[180px]">
                      <div>
                        <h4 className="text-xs font-black uppercase text-white tracking-wider flex items-center gap-1.5">
                          <HardDrive size={14} className="text-blue-400" /> SQLite VACUUM
                        </h4>
                        <p className="text-[11px] text-gray-400 leading-relaxed mt-2 font-medium">
                          Clears unused database storage blocks, rebuilds database files, and optimizes indexes for faster query performance.
                        </p>
                      </div>
                      <button 
                        onClick={() => runDbAction(ADMIN_PREFIX + 'db-vacuum', 'SQLite Vacuum')}
                        className="w-full bg-white hover:bg-white/90 text-black text-[10px] font-black tracking-widest uppercase py-2.5 rounded-xl transition"
                      >
                        Optimize Database
                      </button>
                    </div>

                    {/* Action Card: Prune History */}
                    <div className="bg-white/2 border border-white/5 p-5 rounded-2xl flex flex-col justify-between h-[180px]">
                      <div>
                        <h4 className="text-xs font-black uppercase text-white tracking-wider flex items-center gap-1.5">
                          <Clock size={14} className="text-purple-400" /> Prune Watch History
                        </h4>
                        <p className="text-[11px] text-gray-400 leading-relaxed mt-2 font-medium">
                          Deletes watch histories older than 30 days. Keeps the database lightweight and improves user page load speeds.
                        </p>
                      </div>
                      <button 
                        onClick={() => runDbAction(ADMIN_PREFIX + 'db-prune-history', 'Prune Watch History')}
                        className="w-full bg-white hover:bg-white/90 text-black text-[10px] font-black tracking-widest uppercase py-2.5 rounded-xl transition"
                      >
                        Prune &gt;30D Logs
                      </button>
                    </div>

                    {/* Action Card: Clear active sessions */}
                    <div className="bg-white/2 border border-white/5 p-5 rounded-2xl flex flex-col justify-between h-[180px]">
                      <div>
                        <h4 className="text-xs font-black uppercase text-white tracking-wider flex items-center gap-1.5">
                          <Trash size={14} className="text-red-400" /> Clear Active visitors
                        </h4>
                        <p className="text-[11px] text-gray-400 leading-relaxed mt-2 font-medium">
                          Force clears the in-memory cache of live visitors. Destroys active heartbeat traces immediately.
                        </p>
                      </div>
                      <button 
                        onClick={() => runDbAction(ADMIN_PREFIX + 'db-clear-visitors', 'Clear Active Visitors')}
                        className="w-full bg-red-600 hover:bg-red-500 text-white text-[10px] font-black tracking-widest uppercase py-2.5 rounded-xl transition"
                      >
                        Flush Sessions
                      </button>
                    </div>

                  </div>
                </div>

              </div>
            )}

          </div>

        </div>

      </div>

      {/* ============================================================ */}
      {/* MODAL OVERLAYS */}
      {/* ============================================================ */}

      {/* CREATE USER MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-[#050505]/80 backdrop-blur-sm z-[999] flex items-center justify-center p-4">
          <div className="bg-[#121212] border border-white/10 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-sm font-black uppercase text-white tracking-widest flex items-center gap-2">
                <UserPlus size={18} className="accent-text" /> Add New Member Profile
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-white transition">
                <CloseIcon size={20} />
              </button>
            </div>
            <form onSubmit={handleAddUser} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Member Email Address</label>
                <input 
                  type="email" 
                  required
                  value={addUserForm.email}
                  onChange={e => setAddUserForm({ ...addUserForm, email: e.target.value })}
                  placeholder="name@domain.com"
                  className="w-full bg-black border border-white/10 text-xs text-white rounded-xl px-4 py-3 focus:outline-none focus:border-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Account password</label>
                <input 
                  type="password" 
                  required
                  value={addUserForm.password}
                  onChange={e => setAddUserForm({ ...addUserForm, password: e.target.value })}
                  placeholder="••••••••••••"
                  className="w-full bg-black border border-white/10 text-xs text-white rounded-xl px-4 py-3 focus:outline-none focus:border-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Initial VIP Duration (optional days)</label>
                <input 
                  type="number" 
                  value={addUserForm.vipDays}
                  onChange={e => setAddUserForm({ ...addUserForm, vipDays: e.target.value })}
                  placeholder="e.g. 30"
                  className="w-full bg-black border border-white/10 text-xs text-white rounded-xl px-4 py-3 focus:outline-none focus:border-white"
                />
              </div>
              <button 
                type="submit" 
                className="w-full bg-white hover:bg-white/90 text-black font-black text-xs py-3.5 rounded-xl uppercase tracking-widest transition active:scale-98"
              >
                Create Account
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT USER MODAL */}
      {showEditModal && (
        <div className="fixed inset-0 bg-[#050505]/80 backdrop-blur-sm z-[999] flex items-center justify-center p-4">
          <div className="bg-[#121212] border border-white/10 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-sm font-black uppercase text-white tracking-widest flex items-center gap-2">
                <Edit size={18} className="accent-text" /> Modify Profile Parameters
              </h3>
              <button onClick={() => setShowEditModal(false)} className="text-gray-400 hover:text-white transition">
                <CloseIcon size={20} />
              </button>
            </div>
            <form onSubmit={handleEditUser} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Email Address</label>
                <input 
                  type="email" 
                  required
                  value={editUserForm.email}
                  onChange={e => setEditUserForm({ ...editUserForm, email: e.target.value })}
                  className="w-full bg-black border border-white/10 text-xs text-white rounded-xl px-4 py-3 focus:outline-none focus:border-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Change Password (leave blank to retain)</label>
                <input 
                  type="password" 
                  value={editUserForm.password}
                  onChange={e => setEditUserForm({ ...editUserForm, password: e.target.value })}
                  placeholder="••••••••••••"
                  className="w-full bg-black border border-white/10 text-xs text-white rounded-xl px-4 py-3 focus:outline-none focus:border-white"
                />
              </div>
              
              <div className="border-t border-white/5 pt-4 mt-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-300 font-bold">Premium VIP Subscription</p>
                    <p className="text-[10px] text-gray-500">Toggle active subscriber status</p>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setEditUserForm({ ...editUserForm, hasVip: !editUserForm.hasVip })} 
                    className="focus:outline-none"
                  >
                    {editUserForm.hasVip ? (
                      <ToggleRight size={36} className="text-green-400 fill-green-400/20" />
                    ) : (
                      <ToggleLeft size={36} className="text-gray-500" />
                    )}
                  </button>
                </div>

                {editUserForm.hasVip && (
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Extend VIP access duration (days)</label>
                    <input 
                      type="number" 
                      value={editUserForm.vipDays}
                      onChange={e => setEditUserForm({ ...editUserForm, vipDays: e.target.value })}
                      placeholder="e.g. 30 (adds to current)"
                      className="w-full bg-black border border-white/10 text-xs text-white rounded-xl px-4 py-3 focus:outline-none focus:border-white"
                    />
                    {editUserForm.vipExpiresAt && !editUserForm.vipDays && (
                      <p className="text-[10px] text-yellow-500 font-mono mt-1.5">Currently expires: {formatDate(editUserForm.vipExpiresAt)}</p>
                    )}
                  </div>
                )}
              </div>

              <button 
                type="submit" 
                className="w-full bg-white hover:bg-white/90 text-black font-black text-xs py-3.5 rounded-xl uppercase tracking-widest transition active:scale-98"
              >
                Apply Updates
              </button>
            </form>
          </div>
        </div>
      )}

      {/* DELETE ACCOUNT CONFIRMATION */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-[#050505]/80 backdrop-blur-sm z-[999] flex items-center justify-center p-4">
          <div className="bg-[#121212] border border-red-500/20 rounded-2xl max-w-sm w-full p-6 shadow-2xl text-center">
            <AlertTriangle className="text-red-500 mx-auto mb-4" size={40} />
            <h3 className="text-sm font-black uppercase text-white tracking-widest mb-2">Confirm Delete/Ban</h3>
            <p className="text-gray-400 text-xs leading-relaxed mb-6">
              Are you sure you want to permanently delete account <span className="text-white font-bold">{showDeleteConfirm.email}</span>? This will wipe all associated comments, histories, and chats.
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setShowDeleteConfirm(null)}
                className="flex-1 bg-white/5 border border-white/10 text-gray-300 hover:text-white font-bold py-3 rounded-xl text-xs uppercase tracking-wider transition active:scale-95"
              >
                Cancel
              </button>
              <button 
                onClick={() => handleDeleteUser(showDeleteConfirm.id)}
                className="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold py-3 rounded-xl text-xs uppercase tracking-wider transition active:scale-95 shadow-lg shadow-red-600/20"
              >
                Permanently Ban
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STREAM STATUS OVERRIDE MODAL */}
      {selectedStream && (
        <div className="fixed inset-0 bg-[#050505]/80 backdrop-blur-sm z-[999] flex items-center justify-center p-4">
          <div className="bg-[#121212] border border-white/10 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-sm font-black uppercase text-white tracking-widest flex items-center gap-2">
                <Video size={18} className="accent-text" /> Stream Quality Adjustments
              </h3>
              <button onClick={() => setSelectedStream(null)} className="text-gray-400 hover:text-white transition">
                <CloseIcon size={20} />
              </button>
            </div>
            <form onSubmit={handleUpdateStream} className="space-y-6">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Target TMDB ID</label>
                <input 
                  type="text" 
                  disabled
                  value={overrideStreamForm.tmdbId}
                  className="w-full bg-black/60 border border-white/10 text-xs text-gray-500 rounded-xl px-4 py-3 font-mono"
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-300 font-bold">Stream Channel Availability</p>
                    <p className="text-[10px] text-gray-500">Uncheck to mark link as broken</p>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setOverrideStreamForm({ ...overrideStreamForm, isAvailable: !overrideStreamForm.isAvailable })} 
                    className="focus:outline-none"
                  >
                    {overrideStreamForm.isAvailable ? (
                      <ToggleRight size={36} className="text-green-400 fill-green-400/20" />
                    ) : (
                      <ToggleLeft size={36} className="text-gray-500" />
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-300 font-bold">CAM Quality Rip</p>
                    <p className="text-[10px] text-gray-500">Flag as theater-recorded CAMrip</p>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setOverrideStreamForm({ ...overrideStreamForm, isCam: !overrideStreamForm.isCam })} 
                    className="focus:outline-none"
                  >
                    {overrideStreamForm.isCam ? (
                      <ToggleRight size={36} className="text-yellow-400 fill-yellow-400/20" />
                    ) : (
                      <ToggleLeft size={36} className="text-gray-500" />
                    )}
                  </button>
                </div>
              </div>

              <button 
                type="submit" 
                className="w-full bg-white hover:bg-white/90 text-black font-black text-xs py-3.5 rounded-xl uppercase tracking-widest transition active:scale-98"
              >
                Commit Override
              </button>
            </form>
          </div>
        </div>
      )}
      {/* SESSION REPLAY PLAYER OVERLAY */}
      {playingSessionId && (
        <div className="fixed inset-0 bg-[#050505]/95 z-[10000] flex flex-col p-6 animate-in fade-in duration-300">
          {/* Player Header */}
          <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500/10 border border-green-500/20 text-green-400 rounded-xl">
                <Video size={20} />
              </div>
              <div>
                <h3 className="text-sm font-black uppercase text-white tracking-widest flex items-center gap-2">
                  Session Replay Viewer
                </h3>
                <p className="text-gray-400 text-[10px] font-mono mt-0.5">Session: {playingSessionId}</p>
              </div>
            </div>
            
            <button 
              onClick={() => {
                setPlayingSessionId(null);
                setReplayEvents([]);
                const container = document.getElementById('replay-player-container');
                if (container) container.innerHTML = '';
              }}
              className="flex items-center gap-2 text-[10px] tracking-wider uppercase font-black px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:text-white text-gray-300 rounded-xl transition-all active:scale-95"
            >
              Close Viewer
            </button>
          </div>

          {/* Player Canvas Area */}
          <div className="flex-1 flex items-center justify-center overflow-auto relative">
            {replayLoadingEvents ? (
              <div className="text-center space-y-4">
                <RefreshCw className="animate-spin text-white mx-auto" size={40} />
                <p className="text-gray-400 font-medium tracking-wide uppercase text-xs">Retrieving session event logs...</p>
              </div>
            ) : replayEvents.length === 0 ? (
              <div className="text-center space-y-3">
                <AlertCircle className="text-yellow-500 mx-auto" size={40} />
                <p className="text-gray-300 text-sm font-bold">No Activity Events Found</p>
                <p className="text-gray-500 text-xs max-w-xs leading-relaxed">This session replay is empty. Either the recording just started or no DOM mutations have been captured yet.</p>
              </div>
            ) : (
              <div id="replay-player-container" className="shadow-[0_24px_60px_rgba(0,0,0,0.8)] border border-white/10 rounded-2xl overflow-hidden bg-[#0a0a0a]"></div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}

function StatCard({ icon: Icon, label, value, color, detail }) {
  return (
    <div className="bg-black/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md hover:border-white/10 transition-all duration-300 group flex flex-col justify-between h-[120px]">
      <div className="flex items-center justify-between">
        <Icon className={`${color} group-hover:scale-110 transition-all`} size={20} />
        <span className="text-[9px] text-gray-500 font-mono">Realtime</span>
      </div>
      <div>
        <p className="text-xl font-black text-white font-mono mt-2 tracking-tight">{value}</p>
        <p className="text-[10px] text-gray-400 uppercase tracking-widest font-black mt-0.5">{label}</p>
      </div>
    </div>
  );
}

export default AdminPanel;
