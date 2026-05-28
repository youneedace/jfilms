import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Star, AlertCircle, Loader, Crown, ServerCrash, Users } from 'lucide-react';
import Hls from 'hls.js';
import { useAuth } from '../context/AuthContext';

function Watch({ type }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state || {};
  const videoRef = useRef(null);
  const hlsRef = useRef(null);

  const { getToken } = useAuth();
  const [info] = useState({ title: state.title, year: state.year, rating: state.rating, poster: state.poster });
  const [source, setSource] = useState(null);
  const [quality, setQuality] = useState(null);
  const [loading, setLoading] = useState(true);
  const [vipOnly, setVipOnly] = useState(false);
  const [requiresLogin, setRequiresLogin] = useState(false);
  const [serverFull, setServerFull] = useState(false);
  const [error, setError] = useState(null);

  // Preview mode: ?preview=full forces the server-full screen
  const preview = new URLSearchParams(location.search).get('preview');
  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);
  const [tracks, setTracks] = useState([]);

  const fetchSource = async (s = season, e = episode) => {
    if (preview === 'full') { setLoading(false); setServerFull(true); return; }
    setLoading(true);
    setVipOnly(false);
    setRequiresLogin(false);
    setServerFull(false);
    setError(null);
    try {
      const qs = new URLSearchParams({ ...(type === 'tv' ? { season: s, episode: e } : {}), ...(state.year ? { year: state.year } : {}) });
      const token = getToken();
      const res = await fetch(`/api/source/${type}/${id}?${qs}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (data.serverFull) { setServerFull(true); return; }
      if (data.vipOnly) { setVipOnly(true); setRequiresLogin(!!data.requiresLogin); return; }
      if (data.success && data.data?.file) {
        const proxied = `/proxy-stream?url=${encodeURIComponent(data.data.file)}`;
        setSource(proxied);
        setTracks(data.data.tracks || []);
        setQuality(data.data.bestQuality || null);
      } else {
        setError('Could not load video source.');
      }
    } catch (err) {
      setError('Server error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSource(); }, [id, type]);

  useEffect(() => {
    if (!source || !videoRef.current) return;
    if (hlsRef.current) { hlsRef.current.destroy(); hlsRef.current = null; }
    if (Hls.isSupported()) {
      const hls = new Hls();
      hls.loadSource(source);
      hls.attachMedia(videoRef.current);
      hls.on(Hls.Events.MANIFEST_PARSED, () => videoRef.current?.play().catch(() => {}));
      hlsRef.current = hls;
    } else if (videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
      videoRef.current.src = source;
      videoRef.current.play().catch(() => {});
    }
    return () => { if (hlsRef.current) hlsRef.current.destroy(); };
  }, [source]);

  const handleEpisodeChange = (s, e) => {
    setSeason(s);
    setEpisode(e);
    fetchSource(s, e);
  };

  return (
    <div className="min-h-screen bg-dark">
      <div className="max-w-7xl mx-auto px-4 py-6">
        <button onClick={() => navigate(-1)} className="flex items-center space-x-2 text-gray-400 hover:text-white mb-5 transition">
          <ArrowLeft size={18} />
          <span className="text-sm">Back</span>
        </button>

        <div className="aspect-video w-full bg-black rounded-xl overflow-hidden mb-4 shadow-2xl relative">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black">
              <Loader className="animate-spin text-primary" size={40} />
            </div>
          )}
          {serverFull && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black text-center px-8">
              <div className="relative mb-6">
                <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center mx-auto">
                  <ServerCrash className="text-red-400" size={40} />
                </div>
                <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-red-500 flex items-center justify-center">
                  <span className="text-white text-xs font-bold">!</span>
                </div>
              </div>
              <h2 className="text-white text-2xl font-bold mb-2">Server Is Full</h2>
              <p className="text-gray-400 text-sm mb-2 max-w-sm">
                All free streaming slots are currently taken.
              </p>
              <p className="text-gray-500 text-xs mb-8 max-w-sm flex items-center justify-center gap-1">
                <Users size={12} /> JFilms VIP members always get instant access with no wait.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <button onClick={() => fetchSource(season, episode)}
                  className="bg-gray-700 hover:bg-gray-600 text-white font-semibold px-6 py-2.5 rounded-lg text-sm transition">
                  Try Again
                </button>
                <Link to="/vip"
                  className="bg-yellow-400 hover:bg-yellow-300 text-black font-bold px-6 py-2.5 rounded-lg text-sm transition flex items-center justify-center gap-2">
                  <Crown size={14} /> Get VIP — Skip the Queue
                </Link>
              </div>
            </div>
          )}
          {vipOnly && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black text-center px-8">
              <Crown className="text-yellow-400 mb-4" size={48} />
              <h2 className="text-white text-xl font-bold mb-2">VIP Required</h2>
              <p className="text-gray-400 text-sm mb-6">
                This content is older than 6 months and requires a JFilms VIP subscription.
              </p>
              {requiresLogin ? (
                <div className="flex flex-col sm:flex-row gap-3">
                  <Link to="/login" state={{ from: location.pathname }} className="bg-primary hover:bg-teal-600 text-white font-bold px-6 py-2.5 rounded-lg text-sm transition">
                    Sign In
                  </Link>
                  <Link to="/vip" className="bg-yellow-400 hover:bg-yellow-300 text-black font-bold px-6 py-2.5 rounded-lg text-sm transition flex items-center gap-2">
                    <Crown size={14} /> Get VIP — from $10
                  </Link>
                </div>
              ) : (
                <Link to="/vip" className="bg-yellow-400 hover:bg-yellow-300 text-black font-bold px-8 py-2.5 rounded-lg text-sm transition flex items-center gap-2">
                  <Crown size={14} /> Upgrade to VIP — from $10
                </Link>
              )}
            </div>
          )}
          {error && !vipOnly && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black text-center px-8">
              <AlertCircle className="text-red-400 mb-4" size={48} />
              <p className="text-gray-300 text-sm">{error}</p>
              <button onClick={() => fetchSource()} className="mt-4 bg-primary text-white px-4 py-2 rounded text-sm">Retry</button>
            </div>
          )}
          {!loading && !vipOnly && !serverFull && !error && (
            <video
              ref={videoRef}
              className="w-full h-full"
              controls
              playsInline
            >
              {tracks.map((t, i) => (
                <track key={i} kind={t.kind || 'subtitles'} src={t.file} label={t.label || 'Subtitle'} />
              ))}
            </video>
          )}
        </div>

        {type === 'tv' && (
          <div className="flex flex-wrap gap-2 mb-6">
            {[1,2,3,4,5,6,7,8,9,10].map(s => (
              <button key={s} onClick={() => handleEpisodeChange(s, 1)}
                className={`px-3 py-1 rounded text-xs font-bold border transition ${season === s ? 'bg-primary border-primary text-white' : 'border-gray-700 text-gray-400 hover:border-primary'}`}>
                S{s}
              </button>
            ))}
            <span className="w-full h-px bg-gray-800 my-1" />
            {Array.from({ length: 20 }, (_, i) => i + 1).map(e => (
              <button key={e} onClick={() => handleEpisodeChange(season, e)}
                className={`px-3 py-1 rounded text-xs font-bold border transition ${episode === e ? 'bg-primary border-primary text-white' : 'border-gray-700 text-gray-400 hover:border-primary'}`}>
                E{e}
              </button>
            ))}
          </div>
        )}

        <div className="flex gap-5 mt-4">
          {info.poster && <img src={info.poster} alt={info.title} className="w-32 rounded-lg hidden md:block flex-shrink-0 object-cover" />}
          <div>
            <h1 className="text-2xl font-bold text-white mb-1">{info.title || 'Loading...'}</h1>
            <div className="flex items-center space-x-3 text-sm">
              {info.rating && <span className="flex items-center gap-1 text-yellow-400 font-semibold"><Star size={13} className="fill-yellow-400" />{info.rating}</span>}
              {info.year && <span className="text-gray-400">{info.year}</span>}
              <span className="text-gray-600 text-xs uppercase border border-gray-700 px-2 py-0.5 rounded">{type}</span>
              {quality && (
                <span className={`text-xs font-bold px-2 py-0.5 rounded border ${
                  quality === '1080p' || quality === '2160p' ? 'border-green-600 text-green-400' :
                  quality === '720p' ? 'border-blue-600 text-blue-400' :
                  'border-orange-600 text-orange-400'
                }`}>{quality}</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Watch;
