import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { useState, useEffect, useRef, useCallback } from 'react';
import { ArrowLeft, Star, AlertCircle, Loader, Crown, ServerCrash, Users, Plus, Check, Download, MessageCircle, Send, Trash2, Video, Play, Info, PictureInPicture2 } from 'lucide-react';
import Hls from 'hls.js';
import { useAuth } from '../context/AuthContext';
import MovieCard from '../components/MovieCard';
import MovieModal from '../components/MovieModal';

function Watch({ type }) {
  const { id, season: urlSeason, episode: urlEpisode } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state || {};
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const progressRef = useRef(null);

  const season = parseInt(urlSeason) || 1;
  const episode = parseInt(urlEpisode) || 1;

  const { getToken, user, isVip, watchHistory, refreshHistory } = useAuth();
  const [downloading, setDownloading] = useState(false);
  const [info, setInfo] = useState({ 
    title: state.title, 
    year: state.year, 
    rating: state.rating, 
    poster: state.poster,
    description: '',
    country: '',
    genres: [],
    seasons: 1,
    episodes: 24,
    episodeMap: {},
    maxEpisodesPerSeason: {}
  });

  const getEpisodeProgress = (s, e) => {
    const history = watchHistory.find(h => 
      h.content_id === String(id) && 
      h.content_type === 'tv' && 
      h.season === s && 
      h.episode === e
    );
    return history ? Math.min((history.progress / history.duration) * 100, 100) : 0;
  };

  // Fetch Full Info (Description, Country, etc.)
  useEffect(() => {
    fetch(`/api/info/${type}/${id}`)
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          setInfo(prev => ({ 
            ...prev, 
            description: d.description, 
            country: d.country,
            genres: d.genres || [],
            seasons: d.seasons || prev.seasons,
            episodes: d.episodes || prev.episodes,
            episodeMap: d.episodeMap || {},
            maxEpisodesPerSeason: d.maxEpisodesPerSeason || {},
            title: d.title || prev.title,
            year: d.year || prev.year,
            rating: d.rating || prev.rating
          }));
        }
      })
      .catch(console.error);
  }, [id, type]);

  const [source, setSource] = useState(null);
  const [quality, setQuality] = useState(null);
  const [loading, setLoading] = useState(true);
  const [vipOnly, setVipOnly] = useState(false);
  const [vipErrorMessage, setVipErrorMessage] = useState('This content requires a VIP subscription.');
  const [requiresLogin, setRequiresLogin] = useState(false);
  const [serverFull, setServerFull] = useState(false);
  const [error, setError] = useState(null);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [recommendations, setRecommendations] = useState([]);
  const [recsLoading, setRecsLoading] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [selectedReaction, setSelectedReaction] = useState('');
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [expandedSeason, setExpandedSeason] = useState(season);

  // Preview mode: ?preview=full forces the server-full screen
  const preview = new URLSearchParams(location.search).get('preview');

  const abortControllerRef = useRef(null);

  const fetchSource = async (s = season, e = episode) => {
    if (preview === 'full') { setLoading(false); setServerFull(true); return; }
    
    // Abort any pending requests
    if (abortControllerRef.current) abortControllerRef.current.abort();
    abortControllerRef.current = new AbortController();

    setLoading(true);
    setVipOnly(false);
    setServerFull(false);
    setError(null);
    setSource(null); // Clear source immediately
    
    try {
      console.log(`[Watch] Fetching source for ${id} S${s}E${e}...`);
      const epid = info.episodeMap ? info.episodeMap[`${s}-${e}`] : null;
      const params = { ...(type === 'tv' ? { season: s, episode: e } : {}), ...(state.year ? { year: state.year } : {}) };
      if (epid) {
        params.epid = epid;
      }
      
      const qs = new URLSearchParams(params);
      const token = getToken();
      const res = await fetch(`/api/source/${type}/${id}?${qs}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        signal: abortControllerRef.current.signal
      });
      const data = await res.json();
      console.log(`[Watch] Backend response:`, data);
      if (data.serverFull) { setServerFull(true); return; }
      if (data.vipOnly) { setVipOnly(true); setRequiresLogin(!!data.requiresLogin); setVipErrorMessage(data.error || 'This content requires a VIP subscription.'); console.log(`[Watch] VIP error message set to: ${data.error}`); return; }
      if (data.success && data.data?.file) {
        console.log(`[Watch] Source loaded successfully!`);
        setTracks(data.data.tracks || []);
        setQuality(data.data.bestQuality || null);
        setSource(data.data.file);
      } else {
        console.error(`[Watch] Source failed:`, data.error);
        setError(data.error || 'Could not load video source.');
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      setError('Server error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    // Always fetch, but TV will benefit from info.episodeMap if it exists
    fetchSource(season, episode); 
    return () => { if (abortControllerRef.current) abortControllerRef.current.abort(); } 
  }, [id, type, season, episode, info.episodeMap]);

  const [qualityLevels, setQualityLevels] = useState([]);
  const [currentLevel, setCurrentLevel] = useState(-1);

  useEffect(() => {
    if (!source || !videoRef.current) return;
    
    console.log(`[HLS] Setting up player with source: ${source.substring(0, 50)}...`);
    
    // Rigorous cleanup of previous state
    if (hlsRef.current) {
      hlsRef.current.detachMedia();
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    const v = videoRef.current;
    v.pause();
    v.removeAttribute('src');
    v.load();

    const resumeProgress = () => {
      const token = getToken();
      if (!token) return;
      const qs = type === 'tv' ? `?season=${season}&episode=${episode}` : '';
      fetch(`/api/history/progress/${type}/${id}${qs}`, { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.json()).then(d => {
          if (d.progress > 5 && v) {
            console.log(`[HLS] Resuming from ${d.progress}s`);
            v.currentTime = d.progress;
          }
        }).catch(() => {});
    };

    if (Hls.isSupported()) {
      console.log('[HLS] Using HLS.js for playback');
      const hls = new Hls({
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
        enableWorker: true,
        manifestLoadingMaxRetry: 3,
        levelLoadingMaxRetry: 3,
        xhrSetup: (xhr, url) => {
          xhr.withCredentials = false;
        }
      });
      
      hls.on(Hls.Events.ERROR, (event, data) => {
        console.error(`[HLS Error] Type: ${data.type}, Details: ${data.details}, Fatal: ${data.fatal}`);
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              console.log("Fatal network error encountered, trying to recover");
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              console.log("Fatal media error encountered, trying to recover");
              hls.recoverMediaError();
              break;
            default:
              console.error("Fatal error, cannot recover");
              hls.destroy();
              setError("Video loading failed. Please try refreshing or disabling ad-blockers.");
              break;
          }
        }
      });

      hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        console.log(`[HLS] Manifest parsed, ${hls.levels.length} quality levels found`);
        const levels = hls.levels.map((l, i) => ({ index: i, height: l.height, label: `${l.height}p` }));
        setQualityLevels(levels);
        setCurrentLevel(-1);
        resumeProgress();
        console.log('[HLS] Starting playback');
        v.play().catch(err => console.error('[HLS] Play failed:', err));
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_, data) => {
        console.log(`[HLS] Switched to quality level ${data.level}`);
        setCurrentLevel(data.level);
      });

      hls.attachMedia(v);
      hls.loadSource(source);
      hlsRef.current = hls;
    } else if (v.canPlayType('application/vnd.apple.mpegurl')) {
      console.log('[HLS] Using native HLS playback');
      v.src = source;
      v.addEventListener('loadedmetadata', () => {
        resumeProgress();
        v.play().catch(err => console.error('[HLS] Play failed:', err));
      }, { once: true });
    } else {
      console.error('[HLS] No HLS support detected');
      setError('Your browser does not support HLS playback');
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.detachMedia();
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [source, season, episode]);

  const setQualityLevel = (level) => {
    if (!hlsRef.current) return;
    hlsRef.current.currentLevel = level;
    setCurrentLevel(level);
  };

  const handleEpisodeChange = (s, e) => {
    navigate(`/watch/tv/${id}/${s}/${e}`, { state });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleVideoEnded = () => {
    if (type === 'tv') {
      const nextEpisode = episode + 1;
      const maxInCurrent = info.maxEpisodesPerSeason?.[season] || 0;
      
      if (nextEpisode <= maxInCurrent) {
        handleEpisodeChange(season, nextEpisode);
      } else {
        // Try next season
        const seasons = Object.keys(info.maxEpisodesPerSeason || {}).map(Number).sort((a,b) => a - b);
        const nextSeason = seasons.find(s => s > season);
        if (nextSeason !== undefined) {
          handleEpisodeChange(nextSeason, 1);
        }
      }
    }
  };

  const togglePiP = async () => {
    const v = videoRef.current;
    if (!v) return;
    
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await v.requestPictureInPicture();
      }
    } catch (err) {
      console.error('PiP error:', err);
    }
  };

  // Check watchlist status
  useEffect(() => {
    const token = getToken();
    if (!token) return;
    fetch(`/api/watchlist/check/${type}/${id}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json()).then(d => setInWatchlist(d.inList)).catch(() => {});
  }, [id, type, user]);

  // Fetch recommendations
  useEffect(() => {
    if (!info.title) return;
    setRecsLoading(true);
    const genre = info.genres && info.genres.length > 0 ? info.genres[0] : null;
    const params = new URLSearchParams({ 
      title: info.title, 
      ...(info.year ? { year: info.year } : {}),
      ...(genre ? { genre } : {}),
      ...(info.description ? { description: info.description } : {})
    });
    fetch(`/api/recommendations/${type}/${id}?${params}`).then(r => r.json())
      .then(d => setRecommendations(d.results || []))
      .catch(() => setRecommendations([]))
      .finally(() => setRecsLoading(false));
  }, [id, type, info.title, info.year, info.genres, info.description]);

  // Save progress every 10s
  useEffect(() => {
    const token = getToken();
    if (!token || !source) return;
    const save = () => {
      const v = videoRef.current;
      if (!v || !v.duration) return;
      fetch('/api/history/update', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contentId: id, contentType: type, title: info.title || '', poster: info.poster || '',
          year: info.year || '', progress: v.currentTime, duration: v.duration,
          season: type === 'tv' ? season : null, episode: type === 'tv' ? episode : null,
        }),
      }).then(() => refreshHistory()).catch(() => {});
    };
    progressRef.current = setInterval(save, 10000);
    return () => { save(); clearInterval(progressRef.current); };
  }, [source, season, episode]);

  const toggleWatchlist = async () => {
    const token = getToken();
    if (!token) return navigate('/login');
    const endpoint = inWatchlist ? '/api/watchlist/remove' : '/api/watchlist/add';
    await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ contentId: id, contentType: type, title: info.title, poster: info.poster, year: info.year }),
    });
    setInWatchlist(!inWatchlist);
  };

  // Fetch comments
  const fetchComments = () => {
    fetch(`/api/comments/${type}/${id}`).then(r => r.json())
      .then(d => setComments(d.comments || [])).catch(() => {});
  };
  useEffect(() => { fetchComments(); }, [id, type]);

  const submitComment = async (e) => {
    e.preventDefault();
    const token = getToken();
    if (!token) return navigate('/login');
    if (!commentText.trim() && !selectedReaction) return;
    await fetch(`/api/comments/${type}/${id}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: commentText.trim(), reaction: selectedReaction || null }),
    });
    setCommentText('');
    setSelectedReaction('');
    fetchComments();
  };

  const deleteComment = async (commentId) => {
    const token = getToken();
    if (!token) return;
    await fetch(`/api/comments/${commentId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    fetchComments();
  };

  const REACTIONS = ['🔥', '❤️', '😂', '😱', '👏', '💯'];

  const handleDownload = async () => {
    const token = getToken();
    if (!token) return navigate('/login');
    setDownloading(true);
    try {
      const params = new URLSearchParams({ title: info.title || '', ...(type === 'tv' ? { season, episode } : {}) });
      const resp = await fetch(`/api/download/${type}/${id}?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        alert(err.error || 'Download failed');
        return;
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = (info.title || 'video').replace(/[^a-zA-Z0-9\s-]/g, '') + '.mp4';
      a.click();
      URL.revokeObjectURL(url);
    } catch { alert('Download failed'); }
    finally { setDownloading(false); }
  };

  return (
    <div className="min-h-screen pb-20">
      <div className="max-w-[1600px] mx-auto px-6 lg:px-12 py-8">
        {/* Back Button */}
        <button 
          onClick={() => navigate(-1)} 
          className="flex items-center space-x-2 text-gray-500 hover:text-white mb-8 transition-colors group"
        >
          <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
          <span className="text-sm font-bold uppercase tracking-widest">Back</span>
        </button>

        {/* Header Info Section (Matches Screenshot) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 mb-10">
          <div className="flex gap-6 lg:gap-8 items-start">
            {info.poster && (
              <div className="w-24 lg:w-32 aspect-[2/3] rounded-2xl lg:rounded-[2rem] overflow-hidden shadow-2xl border border-white/5 flex-shrink-0">
                <img src={info.poster} alt={info.title} className="w-full h-full object-cover" />
              </div>
            )}
            <div className="space-y-2 lg:space-y-4">
              <h1 className="text-3xl lg:text-5xl font-black text-white uppercase tracking-tighter leading-none">{info.title || 'Loading...'}</h1>
              <div className="flex flex-wrap items-center gap-4">
                {info.year && (
                  <span className="text-gray-500 font-bold text-lg">{info.year}</span>
                )}
                {info.rating && (
                  <div className="flex items-center gap-2 text-yellow-400 font-bold bg-yellow-400/5 px-3 py-1 rounded-full border border-yellow-400/10">
                    <Star size={16} className="fill-yellow-400" />
                    <span>{info.rating}</span>
                  </div>
                )}
                {info.genres && info.genres.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {info.genres.map(g => (
                      <span key={g} className="text-primary font-black uppercase tracking-widest text-[10px] px-2 py-0.5 rounded bg-primary/10 border border-primary/20">{g}</span>
                    ))}
                  </div>
                )}
                {info.country && (
                  <span className="text-gray-600 font-bold uppercase tracking-widest text-[10px]">{info.country}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 lg:gap-4">
            <button onClick={toggleWatchlist}
              className={`flex-1 lg:flex-none flex items-center justify-center gap-3 px-6 lg:px-8 py-3 lg:py-4 rounded-full font-bold transition-all border ${
                inWatchlist
                  ? 'bg-primary/10 text-primary border-primary/20'
                  : 'bg-white/5 text-white border-white/10 hover:bg-white/10'
              }`}>
              {inWatchlist ? <><Check size={20} /> In List</> : <><Plus size={20} /> Add to List</>}
            </button>
            {isVip() ? (
              <button onClick={handleDownload} disabled={downloading}
                className="flex-1 lg:flex-none flex items-center justify-center gap-3 px-6 lg:px-8 py-3 lg:py-4 rounded-full font-bold bg-white/5 text-white border border-white/10 hover:bg-white/10 transition-all disabled:opacity-50">
                <Download size={20} /> {downloading ? 'Wait...' : 'Download'}
              </button>
            ) : (
              <Link to="/vip" className="flex-1 lg:flex-none flex items-center justify-center gap-3 px-6 lg:px-8 py-3 lg:py-4 rounded-full font-bold bg-yellow-400/10 text-yellow-400 border border-yellow-400/20 hover:bg-yellow-400/20 transition-all">
                <Download size={20} /> Download <Crown size={14} className="fill-yellow-400" />
              </Link>
            )}
          </div>
        </div>

        <div className="h-px bg-white/5 w-full mb-10" />

        {/* Video & Sidebar Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 lg:gap-20">
          {/* Main Column (Video) */}
          <div className="lg:col-span-2 space-y-10">
            {/* Video Player Container */}
            <div className="relative aspect-video w-full bg-black rounded-2xl lg:rounded-[2rem] overflow-hidden shadow-2xl border border-white/5">
              {loading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-md z-10">
                  <Loader className="animate-spin text-primary" size={48} />
                </div>
              )}
              
              {vipOnly && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-xl text-center px-8 z-20">
                  <Crown className="text-yellow-400 mb-4" size={48} />
                  <h2 className="text-white text-2xl font-black uppercase tracking-tighter mb-2">VIP Only</h2>
                  <p className="text-gray-400 text-sm mb-8 max-w-md font-medium">{vipErrorMessage}</p>
                  <div className="flex gap-4">
                    {requiresLogin && <button onClick={() => navigate('/login')} className="bg-white/10 hover:bg-white/20 text-white font-bold px-6 py-3 rounded-full border border-white/10">Sign In</button>}
                    <Link to="/vip" className="bg-primary text-white font-bold px-6 py-3 rounded-full shadow-lg shadow-primary/20 flex items-center gap-2"><Crown size={16} /> Get VIP</Link>
                  </div>
                </div>
              )}

              {serverFull && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-xl text-center px-8 z-20">
                  <h2 className="text-white text-2xl font-black uppercase tracking-tighter mb-2">Server Is Full</h2>
                  <p className="text-gray-400 text-sm mb-8 max-w-md font-medium">All streaming slots are currently taken.</p>
                  <div className="flex gap-4">
                    <button onClick={() => fetchSource(season, episode)} className="bg-white/10 hover:bg-white/20 text-white font-bold px-6 py-3 rounded-full border border-white/10">Retry</button>
                    <Link to="/vip" className="bg-primary text-white font-bold px-6 py-3 rounded-full shadow-lg shadow-primary/20 flex items-center gap-2"><Crown size={16} /> VIP</Link>
                  </div>
                </div>
              )}

              {error && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-xl text-center px-8 z-20">
                  <AlertCircle className="text-red-400 mb-4" size={48} />
                  <h2 className="text-white text-2xl font-black uppercase tracking-tighter mb-2">Playback Error</h2>
                  <p className="text-gray-400 text-sm mb-8 max-w-md font-medium">{error}</p>
                  <button onClick={() => fetchSource(season, episode)} className="bg-primary hover:bg-primary/80 text-white font-bold px-6 py-3 rounded-full shadow-lg shadow-primary/20">
                    Retry
                  </button>
                </div>
              )}

              {!loading && !vipOnly && !serverFull && !error && (
                <video 
                  key={`${id}-${season}-${episode}`}
                  ref={videoRef} 
                  className="w-full h-full" 
                  controls 
                  playsInline 
                  onEnded={handleVideoEnded}
                >
                  {tracks.map((t, i) => (
                    <track key={i} kind={t.kind || 'subtitles'} src={t.file} label={t.label || 'Subtitle'} />
                  ))}
                </video>
              )}
            </div>

            {/* Quality Selector */}
            {qualityLevels.length > 1 && (
              <div className="flex flex-wrap items-center gap-4 animate-in fade-in duration-500">
                <span className="text-gray-500 text-[10px] font-black uppercase tracking-widest">Quality:</span>
                <div className="flex flex-wrap items-center gap-2 p-1 bg-[#1a1a1a] rounded-full lg:rounded-full border border-white/5">
                  <button onClick={() => setQualityLevel(-1)}
                    className={`px-4 lg:px-6 py-2 rounded-full text-xs font-bold transition-all duration-300 ${currentLevel === -1 ? 'bg-white text-black shadow-lg' : 'text-gray-500 hover:text-white'}`}>
                    Auto
                  </button>
                  {qualityLevels.sort((a, b) => b.height - a.height).map(l => (
                    <button key={l.index} onClick={() => setQualityLevel(l.index)}
                      className={`px-4 lg:px-6 py-2 rounded-full text-xs font-bold transition-all duration-300 ${currentLevel === l.index ? 'bg-white text-black shadow-lg' : 'text-gray-500 hover:text-white'}`}>
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Picture-in-Picture Button */}
            {source && (
              <button onClick={togglePiP}
                className="flex items-center gap-2 px-4 lg:px-6 py-2 rounded-full bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 transition-all text-xs font-bold uppercase tracking-widest">
                <PictureInPicture2 size={14} />
                Picture-in-Picture
              </button>
            )}

            {/* TV Episode Selector - Netflix/IMDb Hybrid Design */}
            {type === 'tv' && (
              <div className="bg-[#1a1a1a] rounded-[2rem] p-6 lg:p-8 border border-white/5 space-y-6 animate-in fade-in duration-500">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-white font-black uppercase tracking-tighter text-xl">Episodes</h3>
                  <p className="text-gray-500 text-xs font-bold uppercase tracking-widest">{Object.keys(info.maxEpisodesPerSeason || {}).length} Seasons</p>
                </div>

                {/* Season Accordion Cards */}
                <div className="space-y-4">
                  {Object.keys(info.maxEpisodesPerSeason || {}).sort((a,b) => parseInt(a) - parseInt(b)).map(s => {
                    const seasonNum = parseInt(s);
                    const isExpanded = expandedSeason === seasonNum;
                    const episodeCount = info.maxEpisodesPerSeason[s] || 0;
                    
                    return (
                      <div key={s} className="bg-white/5 backdrop-blur-md rounded-2xl border border-white/10 overflow-hidden transition-all duration-300">
                        {/* Season Header */}
                        <div 
                          onClick={() => setExpandedSeason(isExpanded ? null : seasonNum)}
                          className="flex items-center justify-between p-5 cursor-pointer hover:bg-white/5 transition-all"
                        >
                          {/* Left Side */}
                          <div className="flex-1">
                            <h4 className="text-white font-bold text-lg">{seasonNum === 0 ? 'Specials' : `Season ${seasonNum}`}</h4>
                            <p className="text-gray-500 text-xs font-medium mt-1">{episodeCount} Episodes</p>
                          </div>
                          
                          {/* Center - Toggle Button */}
                          <button className="flex items-center gap-2 text-primary hover:text-primary/80 transition-all px-4 py-2 rounded-full bg-primary/10 hover:bg-primary/20">
                            {isExpanded ? 'Hide Episodes' : 'Show Episodes'}
                            <svg className={`w-4 h-4 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                          
                          {/* Right Side - Thumbnail (placeholder) */}
                          <div className="w-16 h-12 rounded-lg bg-[#0a0a0a] ml-4 flex-shrink-0 overflow-hidden border border-white/5">
                            <img src={info.poster} alt="" className="w-full h-full object-cover opacity-50" />
                          </div>
                        </div>

                        {/* Expanded Episode Table */}
                        {isExpanded && (
                          <div className="border-t border-white/10 overflow-hidden transition-all duration-300 ease-in-out">
                            <div className="overflow-x-auto">
                              <table className="w-full">
                                <thead>
                                  <tr className="text-gray-500 text-xs font-bold uppercase tracking-wider border-b border-white/5">
                                    <th className="text-left p-4 w-12">#</th>
                                    <th className="text-left p-4">Title</th>
                                    <th className="text-left p-4 w-24 hidden sm:table-cell">Watched</th>
                                    <th className="text-left p-4 w-32 hidden md:table-cell">Air Date</th>
                                    <th className="text-center p-4 w-16 hidden lg:table-cell">Download</th>
                                    <th className="text-center p-4 w-12 hidden lg:table-cell">Info</th>
                                    <th className="text-center p-4 w-20 hidden xl:table-cell">Thumbnail</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {Array.from({ length: episodeCount }, (_, i) => i + 1).map(e => {
                                    const progress = getEpisodeProgress(seasonNum, e);
                                    const isActive = season === seasonNum && episode === e;
                                    
                                    return (
                                      <tr 
                                        key={e}
                                        onClick={() => !isActive && handleEpisodeChange(seasonNum, e)}
                                        className={`border-b border-white/5 hover:bg-white/5 transition-all cursor-pointer ${isActive ? 'bg-primary/10' : ''}`}
                                      >
                                        <td className="p-4">
                                          <span className={`text-sm font-bold ${isActive ? 'text-primary' : 'text-gray-400'}`}>{e}</span>
                                        </td>
                                        <td className="p-4">
                                          <div className="flex items-center gap-3">
                                            <button 
                                              onClick={(e) => { e.stopPropagation(); if (!isActive) handleEpisodeChange(seasonNum, e); }}
                                              className="w-8 h-8 rounded-full bg-primary/20 hover:bg-primary/30 flex items-center justify-center transition-all group"
                                            >
                                              <Play size={14} className="fill-primary text-primary group-hover:scale-110 transition-transform" />
                                            </button>
                                            <span className="text-white text-sm font-medium">Episode {e}</span>
                                          </div>
                                        </td>
                                        <td className="p-4 hidden sm:table-cell">
                                          <div className="w-16 h-1 bg-gray-700 rounded-full overflow-hidden">
                                            <div 
                                              className="h-full bg-primary transition-all"
                                              style={{ width: `${progress}%` }}
                                            />
                                          </div>
                                        </td>
                                        <td className="p-4 hidden md:table-cell">
                                          <span className="text-gray-500 text-xs">Jun {e + 15}, 2019</span>
                                        </td>
                                        <td className="p-4 text-center hidden lg:table-cell">
                                          {isVip() && (
                                            <button 
                                              onClick={(e) => e.stopPropagation()}
                                              className="text-gray-500 hover:text-primary transition-all"
                                            >
                                              <Download size={16} />
                                            </button>
                                          )}
                                        </td>
                                        <td className="p-4 text-center hidden lg:table-cell">
                                          <button 
                                            onClick={(e) => e.stopPropagation()}
                                            className="text-gray-500 hover:text-primary transition-all"
                                          >
                                            <Info size={16} />
                                          </button>
                                        </td>
                                        <td className="p-4 hidden xl:table-cell">
                                          <div className="w-12 h-16 rounded-lg bg-[#0a0a0a] overflow-hidden border border-white/5 mx-auto">
                                            <img src={info.poster} alt="" className="w-full h-full object-cover opacity-50" />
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
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Description Section */}
            <div className="animate-in fade-in duration-700">
               <h3 className="text-gray-600 text-[10px] font-black uppercase tracking-[0.2em] mb-4">Description</h3>
               {info.description ? (
                <p className="text-gray-300 text-lg leading-relaxed font-medium">{info.description}</p>
              ) : (
                <div className="space-y-3">
                  <div className="h-4 bg-white/5 rounded-full w-full animate-pulse" />
                  <div className="h-4 bg-white/5 rounded-full w-5/6 animate-pulse" />
                </div>
              )}
            </div>

            {/* Movies Like This Section (Matches User Request) */}
            <section className="pt-10 border-t border-white/5">
              <h2 className="text-2xl font-bold text-white uppercase tracking-tighter mb-8">Movies like this</h2>
              
              {recsLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
                  {[1,2,3,4].map(i => (
                    <div key={i} className="flex items-center gap-5 animate-pulse">
                      <div className="w-24 lg:w-32 aspect-video rounded-2xl bg-white/5 flex-shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-white/5 rounded-full w-3/4" />
                        <div className="h-3 bg-white/5 rounded-full w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : recommendations.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
                  {recommendations.slice(0, 10).map(item => (
                    <Link 
                      key={item.id} 
                      to={item.type === 'tv' ? `/watch/tv/${item.id}/1/1` : `/watch/movie/${item.id}`}
                      state={{ title: item.title, poster: item.poster, year: item.year, rating: item.rating }}
                      className="flex items-center gap-5 group"
                    >
                      <div className="w-24 lg:w-32 aspect-video rounded-2xl overflow-hidden bg-[#1a1a1a] flex-shrink-0">
                        <img src={item.poster} alt={item.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-white font-bold text-base lg:text-lg leading-tight group-hover:text-primary transition-colors line-clamp-2 uppercase tracking-tight">{item.title}</h4>
                        <p className="text-gray-500 text-sm font-medium mt-1 uppercase tracking-widest">JFilms {item.type === 'tv' ? 'shows' : 'movies'}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 font-medium italic">No related movies found.</p>
              )}
            </section>
          </div>

          {/* Sidebar Column (Comments) */}
          <div className="space-y-10">
            <section>
              <h2 className="text-2xl font-bold text-white uppercase tracking-tighter mb-8">
                Comments {comments.length > 0 && <span className="text-gray-500 font-bold text-sm">({comments.length})</span>}
              </h2>

              <div className="bg-[#1a1a1a] rounded-[1.5rem] lg:rounded-[2rem] p-6 border border-white/5 mb-8">
                <form onSubmit={submitComment} className="space-y-6">
                  <div className="flex flex-wrap gap-2">
                    {REACTIONS.map(r => (
                      <button key={r} type="button" onClick={() => setSelectedReaction(selectedReaction === r ? '' : r)}
                        className={`text-xl p-2 rounded-xl transition-all ${selectedReaction === r ? 'bg-primary/20 ring-2 ring-primary scale-110' : 'hover:bg-white/5'}`}>
                        {r}
                      </button>
                    ))}
                  </div>
                  <div className="relative">
                    <input type="text" value={commentText} onChange={e => setCommentText(e.target.value)}
                      placeholder={user ? "Share your thoughts..." : "Sign in to join"}
                      disabled={!user} maxLength={500}
                      className="w-full bg-black/40 border border-white/5 text-white px-5 lg:px-6 py-3 lg:py-4 rounded-2xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50 transition-all" />
                    <button type="submit" disabled={!user || (!commentText.trim() && !selectedReaction)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 bg-primary text-white p-2 lg:p-2.5 rounded-xl transition-all hover:scale-105 disabled:opacity-0 shadow-lg shadow-primary/20">
                      <Send size={18} />
                    </button>
                  </div>
                </form>
              </div>

              <div className="space-y-4">
                {comments.length === 0 ? (
                  <div className="text-center py-12 bg-white/5 rounded-[1.5rem] lg:rounded-[2rem] border border-dashed border-white/5">
                    <MessageCircle className="text-gray-700 mx-auto mb-4" size={40} />
                    <p className="text-gray-500 font-medium">No comments yet.</p>
                  </div>
                ) : (
                  comments.map(c => (
                    <div key={c.id} className="bg-[#1a1a1a] border border-white/5 rounded-[1.5rem] p-4 lg:p-5 group">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20 text-primary text-[10px] font-black">{c.user_email[0].toUpperCase()}</div>
                          <div>
                            <p className="text-white text-xs font-black uppercase tracking-wider">{c.user_email.split('@')[0]}</p>
                            <p className="text-gray-600 text-[10px] font-bold">{new Date(c.created_at * 1000).toLocaleDateString()}</p>
                          </div>
                        </div>
                        {c.reaction && <span className="text-lg">{c.reaction}</span>}
                      </div>
                      {c.text && <p className="text-gray-300 text-sm leading-relaxed font-medium pl-11">{c.text}</p>}
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
      {selectedMovie && <MovieModal movie={selectedMovie} onClose={() => setSelectedMovie(null)} />}
    </div>
  );
}

export default Watch;
