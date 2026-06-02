import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { useState, useEffect, useRef, useCallback } from 'react';
import { ArrowLeft, Star, AlertCircle, Loader, Crown, ServerCrash, Users, Plus, Check, Download, Video, Play, Info, Maximize2, X } from 'lucide-react';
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

  const { getToken, user, loading: authLoading, isVip, watchHistory, refreshHistory } = useAuth();
  const [downloading, setDownloading] = useState(false);
  const [info, setInfo] = useState({ 
    title: state?.title || '', 
    year: state?.year || '', 
    rating: state?.rating || '', 
    poster: state?.poster || '',
    backdrop: state?.backdrop || null,
    tmdbId: null,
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

  useEffect(() => {
    if (!id) return;
    fetch(`/api/info/${type}/${id}`)
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          setInfo(prev => ({ 
            ...prev, 
            description: d.description, 
            country: d.country,
            tmdbId: d.tmdbId,
            genres: d.genres || [],
            seasons: d.seasons || prev.seasons,
            episodes: d.episodes || prev.episodes,
            episodeMap: d.episodeMap || {},
            maxEpisodesPerSeason: d.maxEpisodesPerSeason || {},
            title: d.title || prev.title,
            year: d.year || prev.year,
            rating: d.rating || prev.rating,
            backdrop: d.backdrop || prev.backdrop,
            runtime: d.runtime || 0
          }));
          setIsReleased(d.isReleased !== false);
          setDescription(d.description || '');
        }
      })
      .catch(console.error);
  }, [id, type]);

  const [source, setSource] = useState(null);
  const [isEmbed, setIsEmbed] = useState(false);
  const [servers, setServers] = useState([]);
  const [currentServerIndex, setCurrentServerIndex] = useState(0);
  const [quality, setQuality] = useState(null);
  const [isReleased, setIsReleased] = useState(true);
  const [description, setDescription] = useState('');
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
  const [subtitles, setSubtitles] = useState([]);
  const [selectedSubtitle, setSelectedSubtitle] = useState(null);
  const [expandedSeason, setExpandedSeason] = useState(season);
  const [loopKey, setLoopKey] = useState(0);
  const [isMobileFullscreen, setIsMobileFullscreen] = useState(false);
  const [useFluidPlayer, setUseFluidPlayer] = useState(false); // Toggle for testing Fluid Player
  const fluidPlayerRef = useRef(null); // Ref for Fluid Player video element

  // Preview mode: ?preview=full forces the server-full screen
  const preview = new URLSearchParams(location.search).get('preview');

  const abortControllerRef = useRef(null);

  const fetchSource = async (s = season, e = episode) => {
    if (authLoading) return;
    if (preview === 'full') { setLoading(false); setServerFull(true); return; }
    
    // Abort any pending requests
    if (abortControllerRef.current) abortControllerRef.current.abort();
    abortControllerRef.current = new AbortController();

    setLoading(true);
    setVipOnly(false);
    setServerFull(false);
    setError(null);
    setSource(null);
    
    const token = getToken();
    const userInfo = token ? JSON.parse(atob(token.split('.')[1])) : null;

    // Check if content is older than 6 months
    if (info.year) {
      const releaseYear = parseInt(info.year);
      const currentYear = new Date().getFullYear();
      const currentMonth = new Date().getMonth();
      
      // If the movie is from a previous year, or more than 6 months old in current year
      const isOldContent = (currentYear - releaseYear > 1) || 
                          (currentYear - releaseYear === 1 && currentMonth > 0) ||
                          (currentYear === releaseYear && false); // Not possible if we only check year

      if (releaseYear < currentYear || (releaseYear === currentYear && currentMonth > 6)) {
        if (!isVip()) {
          setVipOnly(true);
          setVipErrorMessage('Content older than 6 months requires VIP access to support server costs.');
          setRequiresLogin(!user);
          setLoading(false);
          return;
        }
      }
    }

    try {
      console.log(`[Watch] Fetching source for TMDB ID ${id} S${s}E${e}...`);
      const qs = new URLSearchParams({ season: s, episode: e });
      const res = await fetch(`/api/source/${type}/${id}?${qs}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        signal: abortControllerRef.current.signal
      });
      const data = await res.json();
      
      if (data.success && data.data?.file) {
        console.log(`[Watch] Source loaded successfully!`);
        setServers(data.data.servers || []);
        setCurrentServerIndex(0);
        setSource(data.data.file);
        setIsEmbed(data.data.embed || false);
        setLoading(false);
        
        // Fetch subtitles
        fetchSubtitles(s, e);
      } else {
        setError(data.error || 'Could not load video source.');
        setLoading(false);
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      setError('Server error: ' + err.message);
      setLoading(false);
    }
  };

  const fetchSubtitles = async (s = season, e = episode) => {
    try {
      const qs = new URLSearchParams({ season: s, episode: e, language: 'en' });
      const res = await fetch(`/api/subtitles/${type}/${id}?${qs}`);
      const data = await res.json();
      if (data.success && data.subtitles) {
        setSubtitles(data.subtitles);
        if (data.subtitles.length > 0) {
          const defaultSub = data.subtitles.find(sub => sub.langCode === 'en') || data.subtitles[0];
          setSelectedSubtitle(defaultSub);
          
          // Add all subtitles as tracks
          const newTracks = data.subtitles.map(sub => ({
            kind: 'subtitles',
            src: sub.url,
            label: sub.language,
            srclang: sub.langCode,
            default: sub === defaultSub
          }));
          setTracks(newTracks);
        }
      }
    } catch (err) {
      console.error('Subtitle fetch error:', err);
    }
  };

  useEffect(() => { 
    fetchSource(season, episode); 
    return () => { if (abortControllerRef.current) abortControllerRef.current.abort(); } 
  }, [id, type, season, episode, authLoading]);

  // Track video progress and handle auto-restart for iframes
  useEffect(() => {
    if (!source || !isEmbed || type !== 'movie') return;
    
    // Use the movie duration from TMDB (in minutes)
    // Default to 120 minutes if missing or 0
    const movieRuntime = info.runtime > 0 ? info.runtime : 120;
    const durationInSeconds = movieRuntime * 60;
    
    // We set the timer to trigger 30 seconds before the movie ends to be safe
    const refreshTime = (durationInSeconds - 30) * 1000;
    
    console.log(`[Auto-Restart] Movie: ${info.title}, Duration: ${movieRuntime} mins. Looping in ${refreshTime/1000}s`);
    
    const timer = setTimeout(() => {
      console.log(`[Auto-Restart] Looping movie: ${info.title}`);
      // Incrementing loopKey forces React to destroy and re-create the iframe
      setLoopKey(prev => prev + 1);
    }, refreshTime);
    
    return () => {
      console.log(`[Auto-Restart] Clearing loop timer for: ${info.title}`);
      clearTimeout(timer);
    };
  }, [source, isEmbed, type, info.runtime, id, info.title]);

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
        maxBufferLength: 120,
        maxMaxBufferLength: 300,
        maxBufferSize: 60 * 1024 * 1024,
        enableWorker: false,
        manifestLoadingMaxRetry: 5,
        levelLoadingMaxRetry: 5,
        fragLoadingMaxRetry: 5,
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
              if (data.details === 'manifestLoadError' || data.details === 'manifestParsingError') {
                console.log("[HLS] Manifest error, trying fallback to VidSrc...");
                hls.destroy();
                // Trigger fallback by setting source to null and calling fetchSource with a forced fallback hint
                setSource(null);
                fetchSource(season, episode, true); 
                return;
              }
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              console.log("Fatal media error encountered, trying to recover");
              hls.recoverMediaError();
              break;
            default:
              console.error("Fatal error, cannot recover");
              hls.destroy();
              setError("Video loading failed. Trying alternative server...");
              fetchSource(season, episode, true);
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
        v.play().catch(err => {
          console.error('[HLS] Play failed:', err);
          // Add a click listener to start playback on user interaction
          const startPlayback = () => {
            v.play().catch(e => console.error('[HLS] Click-to-play failed:', e));
            v.removeEventListener('click', startPlayback);
          };
          v.addEventListener('click', startPlayback, { once: true });
        });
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
        v.play().catch(err => {
          console.error('[HLS] Native play failed:', err);
          // Add a click listener to start playback on user interaction
          const startPlayback = () => {
            v.play().catch(e => console.error('[HLS] Native click-to-play failed:', e));
            v.removeEventListener('click', startPlayback);
          };
          v.addEventListener('click', startPlayback, { once: true });
        });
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

  // Fluid Player initialization for testing
  useEffect(() => {
    console.log('[Fluid Player] useEffect triggered, useFluidPlayer:', useFluidPlayer, 'source:', !!source);
    
    if (!useFluidPlayer || !source) return;
    
    // Small delay to ensure DOM is updated with the video element
    const timer = setTimeout(() => {
      console.log('[Fluid Player] Timeout fired, checking ref...');
      const videoElement = fluidPlayerRef.current;
      
      console.log('[Fluid Player] fluidPlayerRef.current:', videoElement);
      
      if (!videoElement) {
        console.error('[Fluid Player] Video element ref not found after delay');
        return;
      }
      
      console.log('[Fluid Player] Initializing with source:', source);
      
      try {
        // Initialize Fluid Player with video source
        const fluidPlayer = new fluidPlayer(videoElement, {
          layoutControls: {
            primaryColor: '#ffffff',
            secondaryColor: '#000000',
            controlBar: {
              autoHide: true,
              autoHideTimeout: 3,
              animated: true
            },
            timelinePreview: {},
            htmlOnPauseBlock: {
              html: `<div style="background: rgba(0,0,0,0.8); width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: white; font-family: sans-serif;">Paused</div>`,
              height: '100%',
              width: '100%'
            },
            autoPlay: false,
            mute: false,
            allowTheatre: true,
            allowDownload: false,
            playbackRateEnabled: true,
            subtitlesEnabled: true,
          }
        });
        
        // Set the video source
        fluidPlayer.attachSource(source);
        
        fluidPlayer.on('play', () => console.log('[Fluid Player] Play'));
        fluidPlayer.on('pause', () => console.log('[Fluid Player] Pause'));
        fluidPlayer.on('error', (error) => console.error('[Fluid Player] Error:', error));
        
        console.log('[Fluid Player] Successfully initialized');
      } catch (error) {
        console.error('[Fluid Player] Initialization error:', error);
      }
    }, 500);
    
    return () => {
      clearTimeout(timer);
    };
  }, [useFluidPlayer, source, id, season, episode]);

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
    } else {
      // Auto-restart movies when they finish
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.play();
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
        // Ensure video is playing before requesting PiP
        if (v.paused) {
          await v.play();
        }
        await v.requestPictureInPicture();
      }
    } catch (err) {
      console.error('PiP error:', err);
      alert('Picture-in-Picture is not supported or failed to activate. Try using Chrome, Edge, or Safari.');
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

  const infoRef = useRef(info);
  useEffect(() => {
    infoRef.current = info;
  }, [info]);

  // Save progress every 10s
  useEffect(() => {
    if (!source) return;
    
    const save = () => {
      const v = videoRef.current;
      if (!v || !v.duration) return;
      
      const currentInfo = infoRef.current;
      const progress = v.currentTime;
      const duration = v.duration;

      // 1. Save to LocalStorage immediately as guest fallback and real-time cache
      try {
        const localHistory = JSON.parse(localStorage.getItem('jflix_local_history') || '[]');
        const newItem = {
          id: `local-${id}-${type}-${type === 'tv' ? `${season}-${episode}` : 'movie'}`,
          content_id: id,
          content_type: type,
          title: currentInfo.title || '',
          poster: currentInfo.poster || '',
          backdrop: currentInfo.backdrop || '',
          year: currentInfo.year || '',
          progress,
          duration,
          season: type === 'tv' ? season : null,
          episode: type === 'tv' ? episode : null,
          timestamp: Math.floor(Date.now() / 1000)
        };
        // Filter out same item
        const filtered = localHistory.filter(h => 
          !(h.content_id === id && h.content_type === type && h.season === newItem.season && h.episode === newItem.episode)
        );
        filtered.unshift(newItem);
        localStorage.setItem('jflix_local_history', JSON.stringify(filtered.slice(0, 14)));
      } catch (e) {
        console.error('[Local History Save] Error:', e);
      }

      // 2. Save to DB if logged in
      const token = getToken();
      if (!token) return;

      fetch('/api/history/update', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contentId: id, contentType: type, title: currentInfo.title || '', poster: currentInfo.poster || '',
          backdrop: currentInfo.backdrop || '',
          year: currentInfo.year || '', progress, duration,
          season: type === 'tv' ? season : null, episode: type === 'tv' ? episode : null,
        }),
      }).then(() => refreshHistory()).catch(() => {});
    };

    // Save immediately and start interval
    save();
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
      
      const data = await resp.json();
      
      if (!resp.ok) {
        alert(data.error || 'Download failed');
        return;
      }
      
      if (data.url) {
        // Inform user about JFilms Premium Downloader
        alert('Opening JFilms Premium Downloader. Please click the download button on the page that opens.');
        window.open(data.url, '_blank');
      } else {
        alert('Could not find a valid download link');
      }
    } catch (err) { 
      console.error('Download error:', err);
      alert('Download failed. Please try again later.'); 
    } finally { 
      setDownloading(false); 
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] pb-20">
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
                      <span key={g} className="text-white font-black uppercase tracking-widest text-[10px] px-2 py-0.5 rounded bg-white/5 border border-white/10">{g}</span>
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
                  ? 'bg-white/10 text-white border-white/20'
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
        <div className="w-full space-y-10 animate-in fade-in duration-500">
          {/* Main Content Area */}
          <div className="w-full space-y-10">
            {/* Video Player Container with custom pseudo-fullscreen fallback for mobile web browsers */}
            <div className={`transition-all duration-300 ${
              isMobileFullscreen 
                ? 'fixed inset-0 z-[9999] w-screen h-screen rounded-none border-none bg-black flex items-center justify-center' 
                : 'relative aspect-video w-full bg-black rounded-2xl lg:rounded-[2rem] overflow-hidden shadow-2xl border border-white/5'
            }`}>
              {!isReleased && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0a0a0a] z-30 text-center px-6">
                  <Calendar className="text-white mb-4" size={64} />
                  <h2 className="text-3xl font-black text-white uppercase tracking-tighter mb-2">Coming Soon</h2>
                  <p className="text-gray-400 max-w-md mx-auto">This content has not been released yet. Please check back later or try an alternative server if available.</p>
                </div>
              )}
              
              {loading && !isEmbed && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-md z-10">
                  <Loader className="animate-spin text-white" size={48} />
                </div>
              )}
              
              {vipOnly && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-xl text-center px-8 z-20">
                  <Crown className="text-yellow-400 mb-4" size={48} />
                  <h2 className="text-white text-2xl font-black uppercase tracking-tighter mb-2">VIP Only</h2>
                  <p className="text-gray-400 text-sm mb-8 max-w-md font-medium">{vipErrorMessage}</p>
                  <div className="flex gap-4">
                    {requiresLogin && <button onClick={() => navigate('/login')} className="bg-white/10 hover:bg-white/20 text-white font-bold px-6 py-3 rounded-full border border-white/10">Sign In</button>}
                    <Link to="/vip" className="bg-white text-black font-bold px-6 py-3 rounded-full shadow-lg shadow-white/20 flex items-center gap-2"><Crown size={16} /> Get VIP</Link>
                  </div>
                </div>
              )}

              {serverFull && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-xl text-center px-8 z-20">
                  <h2 className="text-white text-2xl font-black uppercase tracking-tighter mb-2">Server Is Full</h2>
                  <p className="text-gray-400 text-sm mb-8 max-w-md font-medium">All streaming slots are currently taken. VIP users can skip the wait and watch immediately.</p>
                  <div className="flex gap-4">
                    <button onClick={() => fetchSource(season, episode)} className="bg-white/10 hover:bg-white/20 text-white font-bold px-6 py-3 rounded-full border border-white/10">Retry</button>
                    <Link to="/vip" className="bg-white text-black font-bold px-6 py-3 rounded-full shadow-lg shadow-white/20 flex items-center gap-2"><Crown size={16} /> Skip Wait with VIP</Link>
                  </div>
                </div>
              )}

              {error && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-xl text-center px-8 z-20">
                  <AlertCircle className="text-red-400 mb-4" size={48} />
                  <h2 className="text-white text-2xl font-black uppercase tracking-tighter mb-2">Playback Error</h2>
                  <p className="text-gray-400 text-sm mb-8 max-w-md font-medium">{error}</p>
                  <button onClick={() => fetchSource(season, episode)} className="bg-white text-black font-bold px-6 py-3 rounded-full shadow-lg shadow-white/20">
                    Retry
                  </button>
                </div>
              )}

              {console.log('[Video Render] Conditions - loading:', loading, 'vipOnly:', vipOnly, 'serverFull:', serverFull, 'error:', error, 'isEmbed:', isEmbed, 'useFluidPlayer:', useFluidPlayer)}
              {!loading && !vipOnly && !serverFull && !error && (
                <>
                  {console.log('[Video Render] Passed loading/vipOnly/serverFull/error checks')}
                  {isEmbed ? (
                    <div className="relative w-full h-full">
                      {console.log('[Video Render] Rendering iframe')}
                      <iframe
                        key={`${id}-${season}-${episode}-${loopKey}`}
                        src={source}
                        className="w-full h-full"
                        allowFullScreen={true}
                        webkitallowfullscreen="true"
                        mozallowfullscreen="true"
                        oallowfullscreen="true"
                        msallowfullscreen="true"
                        allow="autoplay; fullscreen; picture-in-picture; xr-spatial-tracking; encrypted-media; gyroscope; accelerometer; clipboard-write; webkit-fullscreen; moz-fullscreen; o-fullscreen; ms-fullscreen"
                        playsInline
                        webkit-playsinline="true"
                        frameBorder="0"
                      />
                    </div>
                  ) : (
                    useFluidPlayer ? (
                      <div className="relative w-full h-full">
                        {console.log('[Fluid Player] Rendering video element, ref:', fluidPlayerRef)}
                        <video
                          ref={fluidPlayerRef}
                          className="w-full h-full"
                          crossOrigin="anonymous"
                          playsInline
                          webkit-playsinline="true"
                        />
                      </div>
                    ) : (
                      <video 
                        key={`${id}-${season}-${episode}`}
                        ref={videoRef} 
                        className="w-full h-full" 
                        controls 
                        playsInline 
                        webkit-playsinline="true"
                        crossOrigin="anonymous"
                        disablePictureInPicture={false}
                        onEnded={handleVideoEnded}
                        loop={type === 'movie'}
                      >
                        {tracks.map((t, i) => (
                          <track key={i} kind={t.kind || 'subtitles'} src={t.file} label={t.label || 'Subtitle'} />
                        ))}
                      </video>
                    )
                  )}
                </>
              )}

              {/* Close Fullscreen Overlay Button (visible only in mobile fullscreen) */}
              {isMobileFullscreen && (
                <button 
                  onClick={() => setIsMobileFullscreen(false)} 
                  className="absolute top-4 right-4 z-[10000] bg-black/60 text-white p-3 rounded-full border border-white/10 backdrop-blur-md hover:bg-black/80 active:scale-95 transition-all"
                  title="Exit Fullscreen"
                >
                  <X size={24} />
                </button>
              )}

              {/* Enter Fullscreen Fallback Button (visible only on mobile, when not loading/error and player is visible) */}
              {!isMobileFullscreen && !loading && !vipOnly && !serverFull && !error && (
                <button 
                  onClick={() => setIsMobileFullscreen(true)}
                  className="absolute bottom-4 right-4 z-40 bg-black/60 hover:bg-black/80 text-white p-2.5 rounded-full border border-white/10 backdrop-blur-md transition-all active:scale-95 lg:hidden shadow-lg shadow-black/20"
                  title="Enter Fullscreen"
                >
                  <Maximize2 size={16} />
                </button>
              )}
            </div>

            {/* JFilms Server Selector */}
            {servers.length > 0 && (
              <div className="flex flex-wrap items-center gap-4 animate-in fade-in duration-500">
                <span className="text-gray-500 text-[10px] font-black uppercase tracking-widest">Select Server:</span>
                <div className="flex flex-wrap items-center gap-2 p-1 bg-[#1a1a1a] rounded-full border border-white/5">
                  {servers.map((server, idx) => (
                    <button 
                      key={server.name}
                      onClick={() => {
                        setSource(server.url);
                        setCurrentServerIndex(idx);
                      }}
                      className={`px-4 lg:px-6 py-2 rounded-full text-xs font-bold transition-all duration-300 ${currentServerIndex === idx ? 'bg-white text-black shadow-lg shadow-white/20' : 'text-gray-500 hover:text-white'}`}
                    >
                      {server.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quality Selector */}
            {qualityLevels.length > 1 && (
              <div className="flex flex-wrap items-center gap-4 animate-in fade-in duration-500">
                <span className="text-gray-500 text-[10px] font-black uppercase tracking-widest">Quality:</span>
                <div className="flex flex-wrap items-center gap-2 p-1 bg-[#1a1a1a] rounded-full lg:rounded-full border border-white/5">
                  <button onClick={() => setQualityLevel(-1)}
                    className={`px-4 lg:px-6 py-2 rounded-full text-xs font-bold transition-all duration-300 ${currentLevel === -1 ? 'bg-white text-black shadow-lg' : 'text-gray-500 hover:text-white'}`}>
                    Auto
                  </button>
                  {qualityLevels.map((level, idx) => (
                    <button key={idx} onClick={() => setQualityLevel(idx)}
                      className={`px-4 lg:px-6 py-2 rounded-full text-xs font-bold transition-all duration-300 ${currentLevel === idx ? 'bg-white text-black shadow-lg' : 'text-gray-500 hover:text-white'}`}>
                      {level.height}p
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Player Toggle for Testing - only show when not using embed */}
            {!isEmbed && (
              <div className="flex flex-wrap items-center gap-4 animate-in fade-in duration-500">
                <span className="text-gray-500 text-[10px] font-black uppercase tracking-widest">Player:</span>
                <div className="flex flex-wrap items-center gap-2 p-1 bg-[#1a1a1a] rounded-full border border-white/5">
                  <button
                    onClick={() => {
                      console.log('[Player Toggle] Switching to Native');
                      setUseFluidPlayer(false);
                    }}
                    className={`px-4 lg:px-6 py-2 rounded-full text-xs font-bold transition-all duration-300 ${!useFluidPlayer ? 'bg-white text-black shadow-lg' : 'text-gray-500 hover:text-white'}`}
                  >
                    Native
                  </button>
                  <button
                    onClick={() => {
                      console.log('[Player Toggle] Switching to Fluid Player, current state:', useFluidPlayer);
                      setUseFluidPlayer(true);
                    }}
                    className={`px-4 lg:px-6 py-2 rounded-full text-xs font-bold transition-all duration-300 ${useFluidPlayer ? 'bg-white text-black shadow-lg' : 'text-gray-500 hover:text-white'}`}
                  >
                    Fluid Player
                  </button>
                </div>
              </div>
            )}

            {/* Subtitle Selector */}
            {subtitles.length > 0 && (
              <div className="flex flex-wrap items-center gap-4 animate-in fade-in duration-500">
                <span className="text-gray-500 text-[10px] font-black uppercase tracking-widest">Subtitles:</span>
                <div className="flex flex-wrap items-center gap-2 p-1 bg-[#1a1a1a] rounded-full border border-white/5">
                  <button onClick={() => { setSelectedSubtitle(null); setTracks([]); }}
                    className={`px-4 lg:px-6 py-2 rounded-full text-xs font-bold transition-all duration-300 ${!selectedSubtitle ? 'bg-white text-black shadow-lg' : 'text-gray-500 hover:text-white'}`}>
                    Off
                  </button>
                  {subtitles.map((sub, idx) => (
                    <button key={idx} onClick={() => { setSelectedSubtitle(sub); setTracks([{ kind: 'subtitles', src: sub.url, label: sub.language, srclang: 'en' }]); }}
                      className={`px-4 lg:px-6 py-2 rounded-full text-xs font-bold transition-all duration-300 ${selectedSubtitle === sub ? 'bg-white text-black shadow-lg' : 'text-gray-500 hover:text-white'}`}>
                      {sub.language}
                    </button>
                  ))}
                </div>
              </div>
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
                          <button className="flex items-center gap-2 text-white hover:text-gray-300 transition-all px-4 py-2 rounded-full bg-white/5 hover:bg-white/10">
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
                                        className={`border-b border-white/5 hover:bg-white/5 transition-all cursor-pointer ${isActive ? 'bg-white/10' : ''}`}
                                      >
                                        <td className="p-4">
                                          <span className={`text-sm font-bold ${isActive ? 'text-white' : 'text-gray-400'}`}>{e}</span>
                                        </td>
                                        <td className="p-4">
                                          <div className="flex items-center gap-3">
                                            <button 
                                              onClick={(e) => { e.stopPropagation(); if (!isActive) handleEpisodeChange(seasonNum, e); }}
                                              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all group"
                                            >
                                              <Play size={14} className="fill-white text-white group-hover:scale-110 transition-transform" />
                                            </button>
                                            <span className="text-white text-sm font-medium">Episode {e}</span>
                                          </div>
                                        </td>
                                        <td className="p-4 hidden sm:table-cell">
                                          <div className="w-16 h-1 bg-gray-700 rounded-full overflow-hidden">
                                            <div 
                                              className="h-full bg-white transition-all"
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
                                              className="text-gray-500 hover:text-white transition-all"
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
               {loading && !description ? (
                <div className="space-y-3">
                  <div className="h-4 bg-white/5 rounded-full w-full animate-pulse" />
                  <div className="h-4 bg-white/5 rounded-full w-5/6 animate-pulse" />
                </div>
              ) : description ? (
                <p className="text-gray-300 text-lg leading-relaxed font-medium">{description}</p>
              ) : (
                <p className="text-gray-600 italic font-medium">No description available.</p>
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
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                  {recommendations.slice(0, 9).map(item => (
                    <Link 
                      key={item.id} 
                      to={item.type === 'tv' ? `/watch/tv/${item.id}/1/1` : `/watch/movie/${item.id}`}
                      state={{ title: item.title, poster: item.poster, year: item.year, rating: item.rating }}
                      className="flex items-center gap-5 group"
                    >
                      <div className="w-28 lg:w-36 aspect-video rounded-2xl overflow-hidden bg-[#1a1a1a] flex-shrink-0 border border-white/5 group-hover:border-white/20 transition-all shadow-md">
                        <img src={item.backdrop || item.poster} alt={item.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-white font-bold text-base leading-tight group-hover:text-white/80 transition-colors line-clamp-2 uppercase tracking-tight">{item.title}</h4>
                        <p className="text-gray-500 text-xs font-bold mt-1 uppercase tracking-widest">JFilms {item.type === 'tv' ? 'shows' : 'movies'}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 font-medium italic">No related movies found.</p>
              )}
            </section>
          </div>
        </div>
      </div>
      {selectedMovie && <MovieModal movie={selectedMovie} onClose={() => setSelectedMovie(null)} />}
    </div>
  );
}

export default Watch;
