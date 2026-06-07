import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { useState, useEffect, useRef, useCallback } from 'react';
import { ArrowLeft, Star, AlertCircle, Loader, Crown, ServerCrash, Users, Plus, Check, Download, Video, Play, Pause, Info, Maximize2, Minimize2, X, Volume2, VolumeX, Maximize, Minimize, Calendar, Settings, Airplay, PictureInPicture, FastForward, ChevronsLeft, ChevronsRight } from 'lucide-react';
import Hls from 'hls.js';
import { useAuth } from '../context/AuthContext';
import MovieCard from '../components/MovieCard';
import MovieModal from '../components/MovieModal';
import { extractColorPalette, applyMovieTheme, restoreGlobalTheme } from '../utils/themeMatcher';

const _d = s => s.replace(/./g, (c, i) => String.fromCharCode(c.charCodeAt(0) - (i % 3 ? (i % 3 === 1 ? 1 : 4) : 3)));


const appendStartTimeToUrl = (url, seconds) => {
  if (!url || seconds <= 5) return url;
  try {
    const parsedUrl = new URL(url);
    const secs = Math.round(seconds);
    parsedUrl.searchParams.set('startAt', secs);
    parsedUrl.searchParams.set('start', secs);
    parsedUrl.searchParams.set('time', secs);
    parsedUrl.searchParams.set('t', secs);
    return parsedUrl.toString();
  } catch (e) {
    const separator = url.includes('?') ? '&' : '?';
    const secs = Math.round(seconds);
    return `${url}${separator}startAt=${secs}&start=${secs}&time=${secs}&t=${secs}`;
  }
};

function Watch({ type }) {
  const LOCAL_HISTORY_KEY = _d("mgplycopgdmckjwwpv|");
  const { id, season: urlSeason, episode: urlEpisode } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state || {};
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const qualityReportedRef = useRef(false);
  const canvasRef = useRef(null);
  const progressRef = useRef(null);  // tracks video currentTime
  const saveIntervalRef = useRef(null); // setInterval handle for periodic saves
  const lastSaveTimeRef = useRef(0);
  const sourceLoadedTimeRef = useRef(0);
  const receivedEmbedMessageRef = useRef(false);
  const embedPlayStartRef = useRef(0);   // wall-clock ms when embed playback started
  const embedBaseProgressRef = useRef(0); // saved progress at that moment (seconds)
  const seekingRef = useRef(false);

  const season = parseInt(urlSeason) || 1;
  const episode = parseInt(urlEpisode) || 1;

  const { getToken, user, loading: authLoading, isVip, watchHistory, refreshHistory } = useAuth();
  const [downloading, setDownloading] = useState(false);
  const [downloadProgressText, setDownloadProgressText] = useState('');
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
    qualityReportedRef.current = false;
    setInfoLoaded(false);
    setIsReleased(state.isReleased !== false);
    setLoading(state.isReleased !== false);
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
            originCountry: d.originCountry || [],
            originalLanguage: d.originalLanguage || '',
            seasons: d.seasons || prev.seasons,
            episodes: d.episodes || prev.episodes,
            episodeMap: d.episodeMap || {},
            maxEpisodesPerSeason: d.maxEpisodesPerSeason || {},
            title: d.title || prev.title,
            year: d.year || prev.year,
            releaseDate: d.releaseDate || '',
            rating: d.rating || prev.rating,
            backdrop: d.backdrop || prev.backdrop,
            runtime: d.runtime || 0
          }));
          setIsReleased(d.isReleased !== false);
          setIsCam(d.isCam || false);
          setDescription(d.description || '');
          setInfoLoaded(true);
        } else {
          setInfoLoaded(true);
        }
      })
      .catch((err) => {
        console.error(err);
        setInfoLoaded(true);
      });
  }, [id, type]);

  // Movie Mood-Based Theme Matcher
  useEffect(() => {
    const imageUrl = info.backdrop || info.poster;
    if (imageUrl) {
      extractColorPalette(imageUrl).then(palette => {
        if (palette) applyMovieTheme(palette);
      });
    }
    return () => {
      restoreGlobalTheme();
    };
  }, [info.backdrop, info.poster]);

  const [infoLoaded, setInfoLoaded] = useState(false);
  const [source, setSource] = useState(null);
  const [isEmbed, setIsEmbed] = useState(false);
  const [servers, setServers] = useState([]);
  const [currentServerIndex, setCurrentServerIndex] = useState(0);
  const [quality, setQuality] = useState(null);
  const [isReleased, setIsReleased] = useState(state.isReleased !== false);
  const [isCam, setIsCam] = useState(false);
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(state.isReleased !== false);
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
  const [seasonEpisodesMap, setSeasonEpisodesMap] = useState({});
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);
  const [loopKey, setLoopKey] = useState(0);
  const [isMobileFullscreen, setIsMobileFullscreen] = useState(false);
  const [resolvedSource, setResolvedSource] = useState(null); // URL of resolved HLS stream
  const [isResolving, setIsResolving] = useState(false); // Tracking resolution progress
  const [resolvingError, setResolvingError] = useState(null); // Resolver error message
  const [retryTime, setRetryTime] = useState(0); // Timestamp of user-triggered playback retry
  const [retryCount, setRetryCount] = useState(0); // Count of automatic retries to prevent infinite loops
  
  // Custom React Player states
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [bufferedPct, setBufferedPct] = useState(0);
  const [showCenterIcon, setShowCenterIcon] = useState(null); // 'play' | 'pause' | null
  const [showSettings, setShowSettings] = useState(false);
  const [settingsPage, setSettingsPage] = useState('main'); // 'main' | 'subtitles' | 'speed' | 'quality'
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [selectedSubtitleLang, setSelectedSubtitleLang] = useState('off');
  const [airplayAvailable, setAirplayAvailable] = useState(false);

  // New Custom Player UI states
  const [hoverTime, setHoverTime] = useState(null);
  const [hoverX, setHoverX] = useState(0);
  const [rippleType, setRippleType] = useState(null);
  const lastClickTimeRef = useRef(0);
  const clickTimeoutRef = useRef(null);
  const ambientGlowRef = useRef(null);

  const controlsTimeoutRef = useRef(null);

  // Helper for embed determination
  const isEmbedUrl = source ? (source.includes('vidgod.net') || source.includes('vidlink.pro') || source.includes('embed') || (!source.includes('.m3u8') && !source.includes('.mp4') && !source.includes('.txt') && !source.includes('master') && !source.includes('playlist'))) : false;

  // Custom player overlay state
  const [isMuted, setIsMuted] = useState(false);
  const [showPlayerOverlay, setShowPlayerOverlay] = useState(false);
  const embedIframeRef = useRef(null);
  const overlayHideTimerRef = useRef(null);
  const playerContainerRef = useRef(null);

  // Smart Binge-Watching states
  const [showNextEpisodeCountdown, setShowNextEpisodeCountdown] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState(10);
  const [totalPlayDuration, setTotalPlayDuration] = useState(0);
  const countdownIntervalRef = useRef(null);
  const hasTriggeredNextRef = useRef(false);

  // Preview mode: ?preview=full forces the server-full screen
  const preview = new URLSearchParams(location.search).get('preview');

  const abortControllerRef = useRef(null);

  // Cinematic Ident state
  const [showIdent, setShowIdent] = useState(false);
  const [identPlayed, setIdentPlayed] = useState(false);
  const identTimeoutRef = useRef(null);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (identTimeoutRef.current) {
        clearTimeout(identTimeoutRef.current);
      }
    };
  }, []);

  // Custom Video Player Ambient Glow dynamic average color extractor
  useEffect(() => {
    const isTV = document.body.classList.contains('tv-device');
    if (isTV) return;

    const video = videoRef.current;
    if (!video || !resolvedSource) return;
    
    const canvas = document.createElement('canvas');
    canvas.width = 8;
    canvas.height = 8;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    let intervalId;
    
    const updateGlow = () => {
      if (video.paused || video.ended) return;
      try {
        ctx.drawImage(video, 0, 0, 8, 8);
        const imgData = ctx.getImageData(0, 0, 8, 8).data;
        
        let r = 0, g = 0, b = 0;
        const pixelCount = imgData.length / 4;
        for (let i = 0; i < imgData.length; i += 4) {
          r += imgData[i];
          g += imgData[i+1];
          b += imgData[i+2];
        }
        r = Math.floor(r / pixelCount);
        g = Math.floor(g / pixelCount);
        b = Math.floor(b / pixelCount);
        
        // Boost color saturation for ambient backdrop popup effect
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const d = max - min;
        if (d > 10) {
          const factor = 1.3;
          r = Math.min(255, Math.floor(r * factor));
          g = Math.min(255, Math.floor(g * factor));
          b = Math.min(255, Math.floor(b * factor));
        }
        
        if (ambientGlowRef.current) {
          ambientGlowRef.current.style.setProperty('--glow-color', `rgba(${r}, ${g}, ${b}, 0.28)`);
        }
      } catch (e) {
        // Safe try/catch for potential cross-origin draw failures on specific streams
      }
    };
    
    const startGlow = () => {
      intervalId = setInterval(updateGlow, 250); // 4 FPS is more than enough and ultra lightweight
    };
    
    const stopGlow = () => {
      clearInterval(intervalId);
    };
    
    video.addEventListener('play', startGlow);
    video.addEventListener('pause', stopGlow);
    video.addEventListener('ended', stopGlow);
    
    if (!video.paused) {
      startGlow();
    }
    
    return () => {
      clearInterval(intervalId);
      video.removeEventListener('play', startGlow);
      video.removeEventListener('pause', stopGlow);
      video.removeEventListener('ended', stopGlow);
    };
  }, [resolvedSource]);



  const playIdentSound = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime;
      
      // Lowpass filter for warm cinematic bass
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(150, now);
      filter.frequency.exponentialRampToValueAtTime(80, now + 2.5);
      filter.Q.setValueAtTime(1, now);
      filter.connect(ctx.destination);

      // Main bass oscillator (Triangle for sub-bass)
      const osc1 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(55, now); // A1 (55Hz)
      osc1.frequency.linearRampToValueAtTime(45, now + 2.5);

      // Detuned sawtooth oscillator for rich texture
      const osc2 = ctx.createOscillator();
      osc2.type = 'sawtooth';
      osc2.frequency.setValueAtTime(55.5, now);
      osc2.frequency.linearRampToValueAtTime(45.2, now + 2.5);

      // Bass gain envelope
      const bassGain = ctx.createGain();
      bassGain.gain.setValueAtTime(0.001, now);
      bassGain.gain.linearRampToValueAtTime(0.6, now + 0.1); // rapid attack
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 2.5); // smooth decay

      osc1.connect(bassGain);
      osc2.connect(bassGain);
      bassGain.connect(filter);

      // High-pitched soft chime / metallic impact
      const chimeOsc = ctx.createOscillator();
      chimeOsc.type = 'sine';
      chimeOsc.frequency.setValueAtTime(880, now); // A5

      const chimeGain = ctx.createGain();
      chimeGain.gain.setValueAtTime(0.001, now);
      chimeGain.gain.linearRampToValueAtTime(0.15, now + 0.05); // sharp attack
      chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.8); // decay chime

      chimeOsc.connect(chimeGain);
      chimeGain.connect(ctx.destination);

      // Start and stop
      osc1.start(now);
      osc2.start(now);
      chimeOsc.start(now);

      osc1.stop(now + 3.0);
      osc2.stop(now + 3.0);
      chimeOsc.stop(now + 1.0);
    } catch (err) {
      console.warn('Failed to play cinematic ident sound:', err);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (e) {
      return dateStr;
    }
  };

  const loadSeasonEpisodes = async (seasonNum) => {
    if (!id || type !== 'tv') return;
    if (seasonEpisodesMap[seasonNum]) return; // already loaded
    try {
      setLoadingEpisodes(true);
      const token = getToken();
      const res = await fetch(`/api/info/tv/${id}/season/${seasonNum}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setSeasonEpisodesMap(prev => ({
            ...prev,
            [seasonNum]: data.episodes
          }));
        }
      }
    } catch (err) {
      console.error('Error loading season episodes:', err.message);
    } finally {
      setLoadingEpisodes(false);
    }
  };

  const fetchSource = async (s = season, e = episode, useFallback = false) => {
    if (authLoading) return;
    if (preview === 'full') {
      if (!isVip()) {
        setLoading(false);
        setServerFull(true);
        return;
      }
    }
    
    if (useFallback) {
      if (retryCount >= 2) {
        console.warn('[Player] Maximum automatic retries reached. Stopping loop.');
        setError("Playback failed. Please click Retry below to try again.");
        setLoading(false);
        return;
      }
      setRetryCount(prev => prev + 1);
    } else {
      setRetryCount(0);
    }

    qualityReportedRef.current = false;
    
    // Abort any pending requests
    if (abortControllerRef.current) abortControllerRef.current.abort();
    abortControllerRef.current = new AbortController();

    setLoading(true);
    setVipOnly(false);
    setServerFull(false);
    setError(null);
    setSource(null);
    setSubtitles([]);
    setTracks([]);
    setSelectedSubtitle(null);
    setSelectedSubtitleLang('off');
    
    const token = getToken();

    // Check if content is older than 6 months (for movies) or episode is older than 3 months (for TV shows)
    let isOldContent = false;
    let customVipMessage = 'Content older than 6 months requires VIP access to support server costs.';

    if (type === 'tv') {
      const episodesList = seasonEpisodesMap[s] || [];
      const epData = episodesList.find(ep => ep.episode_number === parseInt(e));
      const airDateStr = epData ? epData.air_date : null;
      if (airDateStr) {
        const airDate = new Date(airDateStr);
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
        isOldContent = airDate < threeMonthsAgo;
      } else {
        // Fallback: if episode air date is not in map yet, use the show's overall release date with 3 months check
        if (info.releaseDate) {
          const releaseDate = new Date(info.releaseDate);
          const threeMonthsAgo = new Date();
          threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
          isOldContent = releaseDate < threeMonthsAgo;
        }
      }
      customVipMessage = 'Episodes older than 3 months require VIP access to support server costs.';
    } else {
      // Movie
      if (info.releaseDate) {
        const releaseDate = new Date(info.releaseDate);
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
        isOldContent = releaseDate < sixMonthsAgo;
      } else if (info.year) {
        const releaseYear = parseInt(info.year);
        const currentYear = new Date().getFullYear();
        isOldContent = (currentYear - releaseYear > 1) || 
                       (currentYear - releaseYear === 1 && new Date().getMonth() > 5);
      }
    }

    if (isOldContent) {
      if (!isVip()) {
        setVipOnly(true);
        setVipErrorMessage(customVipMessage);
        setRequiresLogin(!user);
        setLoading(false);
        return;
      }
    }

    try {
      console.log(`[Watch] Fetching source for TMDB ID ${id} S${s}E${e}...`);
      const qs = new URLSearchParams({ season: s, episode: e });
      if (useFallback) {
        qs.append('fallback', 'true');
      }
      const res = await fetch(_d("2btl0wrvvff3") + `${type}/${id}?${qs}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        signal: abortControllerRef.current.signal
      });
      const data = await res.json();
      
      if (data.success && data.data?.file) {
        // Find saved progress to append to embed urls immediately
        let initialProgress = 0;
        if (type === 'tv') {
          const existing = watchHistory.find(h => 
            String(h.content_id) === String(id) && 
            h.content_type === 'tv' && 
            h.season === s && 
            h.episode === e
          );
          if (existing) {
            initialProgress = existing.progress;
          } else {
            try {
              const localHistory = JSON.parse(localStorage.getItem(LOCAL_HISTORY_KEY) || '[]');
              const localEx = localHistory.find(h => 
                String(h.content_id) === String(id) && 
                h.content_type === 'tv' && 
                h.season === s && 
                h.episode === e
              );
              if (localEx) initialProgress = localEx.progress;
            } catch (err) {}
          }
        } else {
          const existing = watchHistory.find(h => 
            String(h.content_id) === String(id) && 
            h.content_type === 'movie'
          );
          if (existing) {
            initialProgress = existing.progress;
          } else {
            try {
              const localHistory = JSON.parse(localStorage.getItem(LOCAL_HISTORY_KEY) || '[]');
              const localEx = localHistory.find(h => 
                String(h.content_id) === String(id) && 
                h.content_type === 'movie'
              );
              if (localEx) initialProgress = localEx.progress;
            } catch (err) {}
          }
        }

        const isEmbedSource = data.data.embed || false;
        let finalFileUrl = data.data.file;
        let finalServers = data.data.servers || [];

        if (isEmbedSource && initialProgress > 5) {
          finalFileUrl = appendStartTimeToUrl(data.data.file, initialProgress);
          finalServers = finalServers.map(srv => ({
            ...srv,
            url: appendStartTimeToUrl(srv.url, initialProgress)
          }));
        }

        console.log(`[Watch] Source loaded successfully! Start time: ${initialProgress}s`);
        setServers(finalServers);
        setCurrentServerIndex(0);
        
        // Reset our refs for a new source stream load
        sourceLoadedTimeRef.current = Date.now();
        receivedEmbedMessageRef.current = false;
        // Reset to 0 so saveProgress will snapshot embedProgressRef on first call
        // (embedProgressRef gets the real saved position from the history effect, which runs after this)
        embedPlayStartRef.current = 0;
        embedBaseProgressRef.current = 0;
        
        setSource(finalFileUrl);
        setIsEmbed(isEmbedSource);
        setLoading(false);
        
        // Fetch subtitles
        fetchSubtitles(s, e);
      } else {
        if (data.error === 'server_full') {
          setServerFull(true);
        } else if (data.error === 'vip_only') {
          setVipOnly(true);
          setVipErrorMessage(data.message || 'Content older than 6 months requires VIP access to support server costs.');
          setRequiresLogin(!user);
        } else {
          setError(data.error || 'Could not load video source.');
        }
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
      const res = await fetch(_d("2btl0wxcxlupht3") + `${type}/${id}?${qs}`);
      const data = await res.json();
      if (data.success && data.subtitles) {
        setSubtitles(data.subtitles);
        if (data.subtitles.length > 0) {
          const defaultSub = data.subtitles.find(sub => sub.langCode === 'en') || data.subtitles[0];
          setSelectedSubtitle(defaultSub);
          setSelectedSubtitleLang(defaultSub.langCode);
          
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
    if (!infoLoaded) return;
    if (!isReleased) {
      setLoading(false);
      return;
    }
    setRetryTime(0);
    fetchSource(season, episode); 
    return () => { if (abortControllerRef.current) abortControllerRef.current.abort(); } 
  }, [id, type, season, episode, authLoading, infoLoaded, isReleased]);

  useEffect(() => {
    if (type === 'tv' && expandedSeason) {
      loadSeasonEpisodes(expandedSeason);
    }
  }, [expandedSeason, id, type]);

  useEffect(() => {
    if (type === 'tv') {
      setExpandedSeason(season);
    }
  }, [season, type]);

  const infoRef = useRef(info);
  useEffect(() => {
    infoRef.current = info;
  }, [info]);

  const embedProgressRef = useRef(0);
  const lastLoadedContentRef = useRef(null);
  const [embedPct, setEmbedPct] = useState(0);

  // Initialize/reset embedProgressRef whenever content changes
  useEffect(() => {
    const currentKey = `${id}-${type}-${season || 1}-${episode || 1}`;
    if (lastLoadedContentRef.current === currentKey) {
      return; // Already initialized for this content, do not overwrite our local tracking
    }

    let initialProgress = 0;
    if (type === 'tv') {
      const existing = watchHistory.find(h => 
        String(h.content_id) === String(id) && 
        h.content_type === 'tv' && 
        h.season === season && 
        h.episode === episode
      );
      if (existing) {
        initialProgress = existing.progress;
      } else {
        try {
          const localHistory = JSON.parse(localStorage.getItem(LOCAL_HISTORY_KEY) || '[]');
          const localEx = localHistory.find(h => 
            String(h.content_id) === String(id) && 
            h.content_type === 'tv' && 
            h.season === season && 
            h.episode === episode
          );
          if (localEx) initialProgress = localEx.progress;
        } catch (e) {}
      }
    } else {
      const existing = watchHistory.find(h => 
        String(h.content_id) === String(id) && 
        h.content_type === 'movie'
      );
      if (existing) {
        initialProgress = existing.progress;
      } else {
        try {
          const localHistory = JSON.parse(localStorage.getItem(LOCAL_HISTORY_KEY) || '[]');
          const localEx = localHistory.find(h => 
            String(h.content_id) === String(id) && 
            h.content_type === 'movie'
          );
          if (localEx) initialProgress = localEx.progress;
        } catch (e) {}
      }
    }
    // Start from saved position, or 0 for brand new content
    embedProgressRef.current = initialProgress > 0 ? initialProgress : 0;

    const dur = infoRef.current.runtime ? infoRef.current.runtime * 60 : 7200;
    setEmbedPct(Math.round((embedProgressRef.current / dur) * 100));

    // Mark as loaded if we got a valid history or if watchHistory has finished loading on mount
    if (initialProgress > 0 || watchHistory.length > 0 || authLoading === false) {
      lastLoadedContentRef.current = currentKey;
    }
  }, [id, type, season, episode, watchHistory, authLoading]);

  const saveProgress = useCallback((force = false) => {
    if (!source) return;
    
    // Safety check: Do not save progress until the initial progress has been successfully loaded!
    const currentKey = `${id}-${type}-${season || 1}-${episode || 1}`;
    if (lastLoadedContentRef.current !== currentKey) {
      return;
    }
    
    const v = videoRef.current;
    let progress = 0;
    let duration = 0;
    
    if (resolvedSource) {
      if (!v || !v.duration) return;
      progress = v.currentTime;
      duration = v.duration;
    } else if (isEmbed) {
      duration = infoRef.current.runtime ? infoRef.current.runtime * 60 : 7200;

      if (receivedEmbedMessageRef.current) {
        // Use real progress from postMessage events (most accurate)
        progress = embedProgressRef.current;
        // Keep base in sync so if postMessage stops, wall-clock picks up from here
        embedBaseProgressRef.current = progress;
        embedPlayStartRef.current = Date.now();
      } else {
        // No postMessage — use wall-clock elapsed time from first saveProgress call
        if (embedPlayStartRef.current === 0) {
          // First call: snapshot current embedProgressRef as base
          // (history effect has already set embedProgressRef to the real saved position)
          embedPlayStartRef.current = Date.now();
          embedBaseProgressRef.current = embedProgressRef.current > 0 ? embedProgressRef.current : 0;
        }
        const elapsedSecs = (Date.now() - embedPlayStartRef.current) / 1000;
        progress = Math.min(embedBaseProgressRef.current + elapsedSecs, duration);
        embedProgressRef.current = progress;
      }

      setEmbedPct(Math.round((progress / duration) * 100));
    } else {
      if (!v || !v.duration) return;
      progress = v.currentTime;
      duration = v.duration;
    }

    setCurrentTime(progress);
    setTotalPlayDuration(duration);

    // Throttle database/localstorage saving to at most once every 5 seconds unless forced
    const now = Date.now();
    if (!force && now - lastSaveTimeRef.current < 5000) {
      return; // Skip writing to disk/db to prevent network and db spam
    }
    lastSaveTimeRef.current = now;

    const currentInfo = infoRef.current;

    // 1. Save to LocalStorage immediately as guest fallback and real-time cache
    try {
      const localHistory = JSON.parse(localStorage.getItem(LOCAL_HISTORY_KEY) || '[]');
      
      let category = 'general';
      const genres = currentInfo.genres || [];
      const originCountry = currentInfo.originCountry || [];
      const originalLanguage = currentInfo.originalLanguage || '';
      
      const isAnime = genres.includes('Animation') && (
        originCountry.includes('JP') || 
        originCountry.includes('CN') || 
        originCountry.includes('TW') || 
        originalLanguage === 'ja' || 
        originalLanguage === 'zh'
      );
      
      if (isAnime) {
        category = 'anime';
      } else if (originCountry.includes('KR') || originalLanguage === 'ko') {
        category = 'kdrama';
      }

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
        timestamp: Math.floor(Date.now() / 1000),
        category
      };
      // Filter out same item
      const filtered = localHistory.filter(h => 
        !(String(h.content_id) === String(id) && h.content_type === type && h.season === newItem.season && h.episode === newItem.episode)
      );
      filtered.unshift(newItem);
      localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(filtered.slice(0, 14)));
      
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
          category
        }),
      }).then(() => refreshHistory()).catch(() => {});
    } catch (e) {
      console.error('[History Save] Error:', e);
    }
  }, [id, type, season, episode, source, isEmbed, getToken, refreshHistory]);

  const saveProgressRef = useRef(saveProgress);
  useEffect(() => {
    saveProgressRef.current = saveProgress;
  }, [saveProgress]);

  // Save progress every 10s
  useEffect(() => {
    if (!source) return;
    
    // Save immediately and start interval (use force=true for mount/unmount to guarantee write)
    saveProgressRef.current(true);
    saveIntervalRef.current = setInterval(() => {
      if (saveProgressRef.current) {
        saveProgressRef.current();
      }
    }, 10000);
    return () => { 
      if (saveProgressRef.current) {
        saveProgressRef.current(true); 
      }
      clearInterval(saveIntervalRef.current); 
    };
  }, [source]);

  // Save progress immediately when user switches tabs or minimizes the window
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && saveProgressRef.current) {
        saveProgressRef.current(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);




  // Real-time canvas ambient glow
  useEffect(() => {
    const isTV = document.body.classList.contains('tv-device');
    if (isTV) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !resolvedSource) return;

    let ctx = canvas.getContext('2d', { willReadFrequently: false });
    let animationId;

    canvas.width = 64;
    canvas.height = 36;

    const updateGlow = () => {
      if (video.paused || video.ended) return;
      try {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      } catch (e) {
        // Ignore cross-origin canvas draw errors and stop the rendering loop to prevent CPU lockup/stuttering
        console.warn('[Watch] Ambient glow canvas is tainted or failed. Stopping real-time draw loop.');
        return;
      }
      animationId = requestAnimationFrame(updateGlow);
    };

    const handlePlay = () => {
      cancelAnimationFrame(animationId);
      updateGlow();
    };

    const handlePause = () => {
      cancelAnimationFrame(animationId);
    };

    video.addEventListener('play', handlePlay);
    video.addEventListener('playing', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('ended', handlePause);
    
    if (!video.paused) {
      updateGlow();
    }

    return () => {
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('playing', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('ended', handlePause);
      cancelAnimationFrame(animationId);
    };
  }, [resolvedSource]);

  // Listen for progress updates emitted by third-party iframe players via postMessage
  useEffect(() => {
    const handleMessage = (event) => {
      if (!event.data) return;
      
      let data = event.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch (e) {
          // Check if string contains key-value pattern like "timeupdate" or "currentTime"
          if (data.includes('currentTime') || data.includes('timeupdate') || data.includes('progress') || data.includes('watched_time')) {
            const timeMatch = data.match(/"(currentTime|time|progress|watched_time|seconds|position)"\s*:\s*([0-9.]+)/);
            const durationMatch = data.match(/"(duration|totalTime|total_time|length)"\s*:\s*([0-9.]+)/);
            if (timeMatch) {
              const time = parseFloat(timeMatch[2]);
              const duration = durationMatch ? parseFloat(durationMatch[2]) : (infoRef.current.runtime ? infoRef.current.runtime * 60 : 7200);
              
              // Ignore early low progress updates from iframe to prevent overwriting saved progress
              const timeSinceLoad = Date.now() - sourceLoadedTimeRef.current;
              if (timeSinceLoad < 8000 && time < 10 && embedProgressRef.current > 30) {
                console.log(`[Watch] Ignoring early low progress string update (${time}s) to prevent overwriting saved progress (${embedProgressRef.current}s)`);
                return;
              }

              receivedEmbedMessageRef.current = true;
              embedProgressRef.current = time;
              setEmbedPct(Math.round((time / duration) * 100));
              setCurrentTime(time);
              setTotalPlayDuration(duration);
              saveProgress(); // Throttled internally
            }
          }
          return;
        }
      }

      // Recursive scanner to find progress/currentTime and duration in any nested object!
      let foundTime = null;
      let foundDuration = null;

      const scanObject = (obj) => {
        if (!obj || typeof obj !== 'object') return;
        
        const timeKeys = ['currentTime', 'watched_time', 'time', 'progress', 'seconds', 'position'];
        const durationKeys = ['duration', 'totalTime', 'total_time', 'length'];
        
        for (const key of Object.keys(obj)) {
          const val = obj[key];
          
          if (timeKeys.includes(key) && typeof val === 'number') {
            foundTime = val;
          } else if (durationKeys.includes(key) && typeof val === 'number') {
            foundDuration = val;
          } else if (typeof val === 'object') {
            scanObject(val);
          }
        }
      };

      scanObject(data);

      if (foundTime !== null) {
        const duration = foundDuration || (infoRef.current.runtime ? infoRef.current.runtime * 60 : 7200);
        
        // Ignore early low progress updates from iframe to prevent overwriting saved progress
        const timeSinceLoad = Date.now() - sourceLoadedTimeRef.current;
        if (timeSinceLoad < 8000 && foundTime < 10 && embedProgressRef.current > 30) {
          console.log(`[Watch] Ignoring early low progress object update (${foundTime}s) to prevent overwriting saved progress (${embedProgressRef.current}s)`);
          return;
        }

        receivedEmbedMessageRef.current = true;
        embedProgressRef.current = foundTime;
        const pct = Math.round((foundTime / duration) * 100);
        setEmbedPct(pct);
        setCurrentTime(foundTime);
        setTotalPlayDuration(duration);
        saveProgress(); // Throttled internally
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [saveProgress]);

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
    if (!resolvedSource || !videoRef.current) return;
    
    console.log(`[HLS] Setting up player with source: ${resolvedSource.substring(0, 50)}...`);
    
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

    const handleWebkitEndFullscreen = () => {
      setIsFullscreen(false);
    };
    v.addEventListener('webkitendfullscreen', handleWebkitEndFullscreen);

    // Muted autoplay fallback wrapper to guarantee playback starts on all browsers
    const attemptAutoPlay = (errorMsgPrefix) => {
      v.play().catch(err => {
        console.warn(`[Player] ${errorMsgPrefix} failed, retrying muted...`, err.message);
        v.muted = true;
        setIsMuted(true);
        v.play().catch(mutedErr => {
          console.error(`[Player] ${errorMsgPrefix} muted retry failed:`, mutedErr.message);
          setLoading(false);
          const startPlayback = () => {
            v.play().catch(e => console.error(`[Player] ${errorMsgPrefix} click-to-play failed:`, e.message));
            v.removeEventListener('click', startPlayback);
          };
          v.addEventListener('click', startPlayback, { once: true });
        });
      });
    };

    // Native error listener for iOS/Safari native HLS and MP4 streams
    const handleNativeError = (e) => {
      // Ignore native error events if HLS.js is active, or if video src is empty/aborted
      if (hlsRef.current) return;
      if (!v.src && !v.currentSrc) return;

      console.error('[Player] Native video error event fired:', v.error);
      setRetryTime(Date.now()); // Force refresh resolved cache on next attempt
      setError("Video loading failed. Trying alternative server...");
      fetchSource(season, episode, true);
    };
    v.addEventListener('error', handleNativeError);

    const resumeProgress = () => {
      // 1. Check location.state first (from Continue Watching click) — instant, no network needed
      const stateProgress = location.state?.resumeProgress;
      if (stateProgress > 5 && v) {
        console.log(`[HLS] Resuming from location state: ${stateProgress}s`);
        v.currentTime = stateProgress;
        return;
      }

      // 2. Check localStorage next — quick local lookup
      const localProgressKey = `jfilms_progress_${type}_${id}`;
      const localItem = JSON.parse(localStorage.getItem(localProgressKey) || 'null');
      if (localItem && localItem.progress > 5 && (Date.now() - localItem.timestamp < 7 * 86400 * 1000)) {
        console.log(`[HLS] Resuming from localStorage: ${localItem.progress}s`);
        v.currentTime = localItem.progress;
        return;
      }

      // 3. Fallback to API call — async network delay, query last saved database progress
      const token = localStorage.getItem('jflix_token');
      if (!token) return;
      
      const qs = type === 'tv' ? `?season=${season}&episode=${episode}` : '';
      fetch(`/api/history/progress/${type}/${id}${qs}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(r => r.json())
        .then(d => {
          if (d.success && d.progress > 5) {
            console.log(`[HLS] Resuming from API: ${d.progress}s`);
            v.currentTime = d.progress;
          }
        }).catch(() => {});
    };

    const isMp4 = resolvedSource && (resolvedSource.toLowerCase().includes('.mp4') || resolvedSource.toLowerCase().includes('.m4v') || resolvedSource.toLowerCase().includes('.mov') || resolvedSource.toLowerCase().includes('.webm'));

    if (isMp4) {
      console.log('[Player] Using native HTML5 video for MP4 playback');
      v.src = resolvedSource;
      v.addEventListener('loadedmetadata', () => {
        resumeProgress();
        if (!identPlayed) {
          setShowIdent(true);
          playIdentSound();
          identTimeoutRef.current = setTimeout(() => {
            setShowIdent(false);
            setIdentPlayed(true);
            attemptAutoPlay('Native MP4 play after ident');
          }, 3000);
        } else {
          attemptAutoPlay('Native MP4 play');
        }
      }, { once: true });
    } else if (Hls.isSupported()) {
      console.log('[HLS] Using HLS.js for playback');
      const hls = new Hls({
        // Buffer tuning — buffer up to 90s ahead to prevent stuttering on fluctuating connections
        maxBufferLength: 90,          // keep up to 90s ahead (was 60)
        maxMaxBufferLength: 120,      // hard cap at 120s (was 90)
        maxBufferSize: 200 * 1024 * 1024, // 200MB max buffer (was 80MB) to allow storing large 1080p chunks
        maxBufferHole: 2.0,          // tolerate larger gaps when seeking without stalling
        highBufferWatchdogPeriod: 2, // recover from stall faster
        nudgeMaxRetry: 10,           // try to nudge past stalls more times (was 8)
        nudgeDelay: 0.15,            // nudge delay in seconds (was 0.2)
        enableWorker: true,          // use Web Worker for demuxing (off = main thread blocking)
        lowLatencyMode: false,
        capLevelToPlayerSize: false, // disable capping to container size to prevent black screens
        abrBandwidthFactor: 0.85,    // conservative bandwidth scaling to prevent choosing bitrates that are too high
        abrBandwidthUpFactor: 0.7,   // scale up factor
        startLevel: -1,              // auto quality level selection at start
        abrEwmaDefaultEstimate: 500000, // 500kbps initial bandwidth guess
        // Retry settings
        manifestLoadingMaxRetry: 8,
        levelLoadingMaxRetry: 8,
        fragLoadingMaxRetry: 10,
        fragLoadingRetryDelay: 500,  // wait 0.5s before retrying failed chunks (was 1s)
        // Follow redirects (our proxy does 302 for segments)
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
                setRetryTime(Date.now()); // Force refresh resolved cache on next attempt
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
              setRetryTime(Date.now()); // Force refresh resolved cache on next attempt
              setError("Video loading failed. Trying alternative server...");
              fetchSource(season, episode, true);
              break;
          }
        } else {
          // Handle non-fatal buffer stalls visually
          if (data.details === 'bufferStalledError') {
            console.warn('[HLS] Non-fatal buffer stall detected, showing loading state');
            setLoading(true);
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
        
        if (!identPlayed) {
          setShowIdent(true);
          playIdentSound();
          identTimeoutRef.current = setTimeout(() => {
            setShowIdent(false);
            setIdentPlayed(true);
            attemptAutoPlay('HLS play after ident');
          }, 3000);
        } else {
          attemptAutoPlay('HLS play');
        }
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_, data) => {
        console.log(`[HLS] Switched to quality level ${data.level}`);
        setCurrentLevel(data.level);
      });

      hls.attachMedia(v);
      hls.loadSource(resolvedSource);
      hlsRef.current = hls;
    } else if (v.canPlayType('application/vnd.apple.mpegurl')) {
      console.log('[HLS] Using native HLS playback');
      v.src = resolvedSource;
      v.addEventListener('loadedmetadata', () => {
        resumeProgress();
        if (!identPlayed) {
          setShowIdent(true);
          playIdentSound();
          identTimeoutRef.current = setTimeout(() => {
            setShowIdent(false);
            setIdentPlayed(true);
            attemptAutoPlay('Native HLS play after ident');
          }, 3000);
        } else {
          attemptAutoPlay('Native HLS play');
        }
      }, { once: true });
    } else {
      console.error('[HLS] No HLS support detected');
      setError('Your browser does not support HLS playback');
    }

    return () => {
      v.removeEventListener('webkitendfullscreen', handleWebkitEndFullscreen);
      v.removeEventListener('error', handleNativeError);
      if (hlsRef.current) {
        hlsRef.current.detachMedia();
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [resolvedSource, season, episode]);

  // Resolve direct stream from embed URL
  useEffect(() => {
    if (!source) {
      setResolvedSource(null);
      setIsResolving(false);
      setResolvingError(null);
      return;
    }

    if (!isEmbedUrl) {
      const shouldProxy = source && (source.includes('.m3u8') || source.includes('.txt') || source.includes('master') || source.includes('playlist')) && !source.startsWith('/uploads');
      setResolvedSource(shouldProxy ? _d("2btl0lot1vuvhbqBvvo>") + encodeURIComponent(btoa(source)) : source);
      return;
    }

    let active = true;
    const fetchResolvedStream = async () => {
      try {
        setIsResolving(true);
        setResolvingError(null);
        console.log('[Stream Resolver] Requesting stream resolution for:', source);
        const token = getToken();
        let resolveUrl = _d("2btl0vhtsowi0txufep@yumA") + encodeURIComponent(source);
        if (retryTime > 0) {
          resolveUrl += '&refresh=true';
        }
        const res = await fetch(resolveUrl, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        if (!res.ok) throw new Error(`HTTP status ${res.status}`);
        const data = await res.json();
        if (!active) return;

        if (data.success && data.url) {
          console.log('[Stream Resolver] Decoded direct stream URL:', data.url);
          const shouldProxy = (data.url.includes('.m3u8') || data.url.includes('.txt') || data.url.includes('master') || data.url.includes('playlist')) && !data.url.startsWith('/uploads');
          setResolvedSource(shouldProxy ? _d("2btl0lot1vuvhbqBvvo>") + encodeURIComponent(btoa(data.url)) : data.url);
          if (data.isCam !== undefined) {
            setIsCam(data.isCam);
          }
        } else {
          throw new Error(data.error || 'Failed to extract stream.');
        }
      } catch (err) {
        if (!active) return;
        console.error('[Stream Resolver] Error:', err.message);
        setResolvingError(err.message);
        setResolvedSource(null);
        if (type === 'tv') {
          // Remove from local episodes map so it disappears in real-time
          setSeasonEpisodesMap(prev => {
            const currentList = prev[season] || [];
            return {
              ...prev,
              [season]: currentList.filter(ep => ep.episode_number !== episode)
            };
          });
        }
      } finally {
        if (active) setIsResolving(false);
      }
    };

    fetchResolvedStream();

    return () => {
      active = false;
    };
  }, [source, id, season, episode, isEmbedUrl, retryTime]);

  const handleSkipIntro = useCallback(() => {
    const v = videoRef.current;
    if (v) {
      const targetTime = type === 'tv' ? 90 : 30;
      console.log(`[Watch] Skipping intro from ${v.currentTime}s to ${targetTime}s`);
      v.currentTime = targetTime;
      setCurrentTime(targetTime);
      saveProgress(true);
    }
  }, [type, saveProgress]);

  // Custom Video Player Controls Handlers
  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(console.error);
      setIsPlaying(true);
      setShowCenterIcon('play');
    } else {
      v.pause();
      setIsPlaying(false);
      setShowCenterIcon('pause');
    }
  }, []);

  // Click handler delegation for single-click (play/pause) and double-click (10s seek)
  const handlePlayerClick = useCallback((e) => {
    // Exclude clicks on controls, settings, or overlay buttons
    if (e.target.closest('.player-controls-container') || e.target.closest('.settings-menu-container') || e.target.closest('.skip-intro-btn') || e.target.closest('.ident-logo-img')) {
      return;
    }
    
    const currentTimeStamp = Date.now();
    const timeDiff = currentTimeStamp - lastClickTimeRef.current;
    
    if (timeDiff < 300) {
      // Double tap/click
      clearTimeout(clickTimeoutRef.current);
      
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const isLeft = x < rect.width / 2;
      const v = videoRef.current;
      
      if (v) {
        if (isLeft) {
          v.currentTime = Math.max(0, v.currentTime - 10);
          setCurrentTime(v.currentTime);
          setRippleType('back');
          setTimeout(() => setRippleType(null), 800);
        } else {
          v.currentTime = Math.min(v.duration || duration, v.currentTime + 10);
          setCurrentTime(v.currentTime);
          setRippleType('forward');
          setTimeout(() => setRippleType(null), 800);
        }
      }
    } else {
      // Single tap/click (delayed slightly to verify no double tap)
      clickTimeoutRef.current = setTimeout(() => {
        togglePlay();
      }, 300);
    }
    lastClickTimeRef.current = currentTimeStamp;
  }, [togglePlay, duration]);

  // Clear center icon animation after 800ms
  useEffect(() => {
    if (showCenterIcon) {
      const timer = setTimeout(() => setShowCenterIcon(null), 800);
      return () => clearTimeout(timer);
    }
  }, [showCenterIcon]);

  const handleVolumeChange = useCallback((val) => {
    const v = videoRef.current;
    if (!v) return;
    const newVol = Math.max(0, Math.min(1, val));
    v.volume = newVol;
    setVolume(newVol);
    if (newVol > 0 && isMuted) {
      v.muted = false;
      setIsMuted(false);
    }
  }, [isMuted]);

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    const newMuted = !isMuted;
    v.muted = newMuted;
    setIsMuted(newMuted);
  }, [isMuted]);

  const handleSeek = useCallback((time) => {
    const v = videoRef.current;
    if (!v) return;
    const newTime = Math.max(0, Math.min(v.duration || 0, time));
    v.currentTime = newTime;
    setCurrentTime(newTime);
  }, []);

  const handleTimelineMouseMove = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, x / rect.width));
    const time = percentage * (duration || 0);
    setHoverTime(time);
    setHoverX(x);
  }, [duration]);

  const handleTimelineMouseLeave = useCallback(() => {
    setHoverTime(null);
  }, []);

  const handleTimeUpdate = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    const time = v.currentTime;
    setCurrentTime(time);
    progressRef.current = time;
  }, []);

  const handleProgress = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.buffered.length > 0) {
      const bufferedEnd = v.buffered.end(v.buffered.length - 1);
      const duration = v.duration || 0;
      if (duration > 0) {
        setBufferedPct((bufferedEnd / duration) * 100);
      }
    }
  }, []);

  const handleDurationChange = useCallback((e) => {
    const dur = e.target.duration;
    setDuration(dur);
    setTotalPlayDuration(dur);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const container = playerContainerRef.current;
    const video = videoRef.current;
    if (!container) return;
    
    // Check if standard fullscreen is supported on the container element
    if (container.requestFullscreen) {
      if (!document.fullscreenElement) {
        container.requestFullscreen().then(() => {
          setIsFullscreen(true);
        }).catch(err => {
          console.error('Fullscreen request failed:', err);
        });
      } else {
        document.exitFullscreen().then(() => {
          setIsFullscreen(false);
        }).catch(err => {
          console.error('Exit fullscreen failed:', err);
        });
      }
    } 
    // iOS iPhone fallback: standard requestFullscreen is missing, use native webkitEnterFullscreen on video tag
    else if (video && video.webkitEnterFullscreen) {
      try {
        video.webkitEnterFullscreen();
      } catch (err) {
        console.error('webkitEnterFullscreen failed:', err);
      }
    } 
    else {
      // Toggle custom CSS classes as a pseudo-fullscreen fallback for older mobile devices
      setIsMobileFullscreen(prev => !prev);
    }
  }, []);

  // Listen for fullscreen change event to sync state (e.g. if user exits via Escape or native controls)
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(
        !!(document.fullscreenElement || 
           document.webkitFullscreenElement || 
           document.mozFullScreenElement || 
           document.msFullscreenElement)
      );
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);
    
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, []);

  // Sync selected subtitle track with native textTracks API
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !v.textTracks) return;

    for (let i = 0; i < v.textTracks.length; i++) {
      const track = v.textTracks[i];
      const isSelected = (selectedSubtitleLang === 'off') ? false : (
        track.language === selectedSubtitleLang ||
        track.label === selectedSubtitleLang ||
        `native-${i}` === selectedSubtitleLang ||
        (selectedSubtitleLang.startsWith('native-') && parseInt(selectedSubtitleLang.split('-')[1]) === i)
      );
      track.mode = isSelected ? 'showing' : 'disabled';
    }
  }, [selectedSubtitleLang, subtitles]);

  // Automatically discover and import native HLS subtitles from the video element
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !v.textTracks) return;

    const syncNativeTracks = () => {
      const textTracks = v.textTracks;
      const discovered = [];
      for (let i = 0; i < textTracks.length; i++) {
        const track = textTracks[i];
        if (track.kind === 'subtitles' || track.kind === 'captions') {
          const label = track.label || track.language || `Subtitle Track ${i + 1}`;
          discovered.push({
            language: label,
            langCode: `native-${i}`
          });
        }
      }
      
      if (discovered.length > 0) {
        setSubtitles(prev => {
          const merged = [...prev];
          discovered.forEach(item => {
            // Avoid adding duplicate languages
            if (!merged.some(m => m.language.toLowerCase() === item.language.toLowerCase() || m.langCode === item.langCode)) {
              merged.push(item);
            }
          });
          return merged;
        });
      }
    };

    v.textTracks.addEventListener('addtrack', syncNativeTracks);
    v.textTracks.addEventListener('removetrack', syncNativeTracks);
    
    // Check immediately (in case tracks are already loaded)
    syncNativeTracks();

    return () => {
      if (v && v.textTracks) {
        v.textTracks.removeEventListener('addtrack', syncNativeTracks);
        v.textTracks.removeEventListener('removetrack', syncNativeTracks);
      }
    };
  }, [resolvedSource]);

  const triggerAirPlay = useCallback(() => {
    const v = videoRef.current;
    if (v && v.webkitShowPlaybackTargetPicker) {
      v.webkitShowPlaybackTargetPicker();
    } else {
      alert("AirPlay casting is supported natively in Apple Safari on macOS, iOS, and iPadOS devices.");
    }
  }, []);

  // Keyboard Shortcuts Hook
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') {
        return;
      }
      
      const v = videoRef.current;
      if (!v) return;

      switch (e.key.toLowerCase()) {
        case ' ':
          e.preventDefault();
          togglePlay();
          break;
        case 'arrowleft':
          e.preventDefault();
          handleSeek(v.currentTime - 10);
          break;
        case 'arrowright':
          e.preventDefault();
          handleSeek(v.currentTime + 10);
          break;
        case 'arrowup':
          e.preventDefault();
          handleVolumeChange(v.volume + 0.1);
          break;
        case 'arrowdown':
          e.preventDefault();
          handleVolumeChange(v.volume - 0.1);
          break;
        case 'f':
          e.preventDefault();
          toggleFullscreen();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay, handleSeek, handleVolumeChange, toggleFullscreen]);

  // Controls Visibility Timer Hook (MouseMove listener)
  const handleMouseMove = useCallback(() => {
    setShowControls(true);
    clearTimeout(controlsTimeoutRef.current);
    
    const v = videoRef.current;
    if (v && !v.paused) {
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3000);
    }
  }, []);

  useEffect(() => {
    return () => clearTimeout(controlsTimeoutRef.current);
  }, []);

  // Helper to format time format
  const formatTime = (seconds) => {
    if (isNaN(seconds) || seconds === null) return '00:00';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    const format = (num) => String(num).padStart(2, '0');
    if (h > 0) {
      return `${h}:${format(m)}:${format(s)}`;
    }
    return `${format(m)}:${format(s)}`;
  };

  const setQualityLevel = (level) => {
    if (!hlsRef.current) return;
    hlsRef.current.currentLevel = level;
    setCurrentLevel(level);
  };

  const handleEpisodeChange = (s, e) => {
    navigate(`/watch/tv/${id}/${s}/${e}`, { replace: true, state });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    const lastCatalogPage = sessionStorage.getItem('lastCatalogPage');
    if (lastCatalogPage) {
      navigate(lastCatalogPage);
      return;
    }

    if (type === 'movie') {
      navigate('/movies');
    } else {
      const isAnime = info.genres?.some(g => g.toLowerCase().includes('animation')) && 
                      (info.originCountry?.includes('JP') || info.originCountry?.includes('KR') || info.originCountry?.includes('CN'));
      navigate(isAnime ? '/anime' : '/tvshows');
    }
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

  // Update document title for active watcher tracking
  useEffect(() => {
    if (info.title) {
      if (type === 'tv') {
        document.title = `JFilms - Watching ${info.title} S${season}E${episode}`;
      } else {
        document.title = `JFilms - Watching ${info.title}`;
      }
    }
    return () => {
      document.title = 'JFilms - Watch Free Movies & TV Shows in HD';
    };
  }, [info.title, type, season, episode]);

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
    fetch(_d("2btl0vhdspniqeewjsqt3") + `${type}/${id}?${params}`).then(r => r.json())
      .then(d => setRecommendations(d.results || []))
      .catch(() => setRecommendations([]))
      .finally(() => setRecsLoading(false));
  }, [id, type, info.title, info.year, info.genres, info.description]);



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
    fetch(_d("2btl0grnqhoxv0") + `${type}/${id}`).then(r => r.json())
      .then(d => setComments(d.comments || [])).catch(() => {});
  };
  useEffect(() => { fetchComments(); }, [id, type]);

  const submitComment = async (e) => {
    e.preventDefault();
    const token = getToken();
    if (!token) return navigate('/login');
    if (!commentText.trim() && !selectedReaction) return;
    await fetch(_d("2btl0grnqhoxv0") + `${type}/${id}`, {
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
    await fetch(_d("2btl0grnqhoxv0") + `${commentId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    fetchComments();
  };

  const REACTIONS = ['🔥', '❤️', '😂', '😱', '👏', '💯'];

  const handleDownload = async (s = season, e = episode) => {
    const token = getToken();
    if (!token) return navigate('/login');
    
    setDownloading(true);
    setDownloadProgressText('Preparing...');

    const poll = async () => {
      try {
        const params = new URLSearchParams({
          token,
          title: info.title || '',
          json: 'true',
          ...(type === 'tv' ? { season: s, episode: e } : {})
        });
        
        const res = await fetch(`/api/download/${type}/${id}?${params.toString()}`);
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || `HTTP error ${res.status}`);
        }
        
        const data = await res.json();
        if (!data.success) {
          throw new Error(data.error || 'Failed to resolve download.');
        }

        if (data.type === 'processing') {
          setDownloadProgressText(`Processing: ${data.progress}%`);
          setTimeout(poll, 2000);
        } else if (data.type === 'ready') {
          setDownloadProgressText('Starting...');
          setTimeout(() => {
            setDownloading(false);
            setDownloadProgressText('');
          }, 3000);

          const a = document.createElement('a');
          a.href = data.url;
          const fileExtension = data.url.split('.').pop().split('?')[0] || 'mp4';
          const cleanTitle = info.title.replace(/[^a-zA-Z0-9\s-_]/g, '').trim() || 'video';
          const downloadFilename = type === 'tv' 
            ? `${cleanTitle}_S${s}E${e}.${fileExtension}` 
            : `${cleanTitle}.${fileExtension}`;
          
          a.download = downloadFilename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }
      } catch (err) {
        alert(`Download failed: ${err.message}`);
        setDownloading(false);
        setDownloadProgressText('');
      }
    };

    poll();
  };

  // Reset binge watcher trigger flags when content changes
  useEffect(() => {
    setShowNextEpisodeCountdown(false);
    hasTriggeredNextRef.current = false;
    clearTimeout(countdownIntervalRef.current);
  }, [id, season, episode]);

  // Monitor playback time to trigger next episode countdown
  useEffect(() => {
    // Next Episode Countdown Trigger (Within final 35s of series episode)
    if (type === 'tv' && totalPlayDuration > 60 && currentTime >= totalPlayDuration - 35) {
      if (!showNextEpisodeCountdown && !hasTriggeredNextRef.current) {
        setShowNextEpisodeCountdown(true);
        setCountdownSeconds(10);
        hasTriggeredNextRef.current = true;
      }
    }
  }, [currentTime, totalPlayDuration, type, showNextEpisodeCountdown]);

  // Countdown timer for next episode trigger
  useEffect(() => {
    if (showNextEpisodeCountdown && countdownSeconds > 0) {
      countdownIntervalRef.current = setTimeout(() => {
        setCountdownSeconds(prev => prev - 1);
      }, 1000);
    } else if (showNextEpisodeCountdown && countdownSeconds === 0) {
      handleTriggerNextEpisode();
    }
    return () => clearTimeout(countdownIntervalRef.current);
  }, [showNextEpisodeCountdown, countdownSeconds]);



  const handleTriggerNextEpisode = () => {
    setShowNextEpisodeCountdown(false);
    clearTimeout(countdownIntervalRef.current);
    
    const nextEpisode = episode + 1;
    const maxInCurrent = info?.maxEpisodesPerSeason?.[season] || 0;
    
    if (nextEpisode <= maxInCurrent) {
      handleEpisodeChange(season, nextEpisode);
    } else {
      // Try next season
      const seasons = Object.keys(info?.maxEpisodesPerSeason || {}).map(Number).sort((a,b) => a - b);
      const nextSeason = seasons.find(s => s > season);
      if (nextSeason !== undefined) {
        handleEpisodeChange(nextSeason, 1);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] pb-20">
      <div className="max-w-[1600px] mx-auto px-6 lg:px-12 py-8">
        {/* Back Button */}
        <button 
          onClick={handleBack} 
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
                <img src={info.poster} alt={info.title} className="w-full h-full object-cover" loading="lazy" />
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
              <button onClick={() => handleDownload()} disabled={downloading}
                className="flex-1 lg:flex-none flex items-center justify-center gap-3 px-6 lg:px-8 py-3 lg:py-4 rounded-full font-bold bg-white/5 text-white border border-white/10 hover:bg-white/10 transition-all disabled:opacity-50">
                <Download size={20} /> {downloading ? (downloadProgressText || 'Downloading...') : 'Download'}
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
            {/* Notice for Pre-released / CAM version */}
            {isCam && (
              <div className="bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 p-5 rounded-[2rem] flex items-start gap-4 text-sm font-semibold mb-6 animate-in slide-in-from-top-4 duration-300">
                <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-black uppercase tracking-wide text-xs mb-1">Pre-Recorded Theatrical Version</h4>
                  <p className="text-yellow-400/80 font-medium text-xs leading-relaxed">This is currently a pre-released theatrical version (CAM). It is not the official HD version yet. As soon as a high-quality digital release is available, our servers will automatically update to the official HD stream.</p>
                </div>
              </div>
            )}

            {/* Ambient Cinema Glow Backlight Wrapper */}
            <div className="relative w-full">
              {!isMobileFullscreen && !document.body.classList.contains('tv-device') && (
                <div className="absolute inset-0 z-0 scale-x-[1.15] scale-y-[1.08] transition-all duration-1000 blur-[40px] md:blur-[60px] pointer-events-none">
                  {/* Dynamic pulsing ambient color glow fallback (extremely vibrant and premium!) */}
                  <div 
                    className="absolute inset-0 opacity-80 transition-all duration-1000"
                    style={{
                      background: 'radial-gradient(circle, rgba(var(--accent, 255, 255, 255), 0.6) 0%, rgba(var(--accent, 255, 255, 255), 0.15) 50%, transparent 70%)',
                      animation: 'pulseGlow 8s ease-in-out infinite'
                    }}
                  />
                  {info.backdrop && (
                    <div 
                      className="absolute inset-0 opacity-20 bg-center bg-cover transition-opacity duration-1000"
                      style={{ backgroundImage: `url(${info.backdrop})` }}
                    />
                  )}
                  <canvas 
                    ref={canvasRef}
                    className="absolute inset-0 w-full h-full object-cover opacity-50"
                  />
                </div>
              )}
              {/* Video Player Container with custom pseudo-fullscreen fallback for mobile web browsers */}
              <div 
                ref={playerContainerRef}
                onMouseMove={handleMouseMove}
                onMouseLeave={() => { if (isPlaying) setShowControls(false); }}
                className={`transition-all duration-300 ${
                  isMobileFullscreen 
                    ? 'fixed inset-0 z-[9999] w-screen h-screen rounded-none border-none bg-black flex items-center justify-center' 
                    : 'relative z-10 aspect-video w-full bg-black rounded-2xl lg:rounded-[2rem] overflow-hidden shadow-2xl border border-white/5'
                }`}
              >
                {!isReleased && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0a0a0a] z-30 text-center px-6">
                    <Calendar className="text-white mb-4" size={64} />
                    <h2 className="text-3xl font-black text-white uppercase tracking-tighter mb-2">
                      {type === 'movie' ? 'Movie Not Available' : 'Content Not Available'}
                    </h2>
                    <p className="text-gray-400 max-w-md mx-auto font-semibold text-sm">
                      There is no release version of this content yet. Once there is, we will update it.
                    </p>
                  </div>
                )}
                
                {loading && !resolvedSource && !isEmbed && (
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
                      <button onClick={() => { setRetryTime(Date.now()); fetchSource(season, episode); }} className="bg-white/10 hover:bg-white/20 text-white font-bold px-6 py-3 rounded-full border border-white/10">Retry</button>
                      <Link to="/vip" className="bg-white text-black font-bold px-6 py-3 rounded-full shadow-lg shadow-white/20 flex items-center gap-2"><Crown size={16} /> Skip Wait with VIP</Link>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0a0a0a] text-center px-8 z-20">
                    <AlertCircle className="text-yellow-500/90 mb-4" size={48} />
                    <h2 className="text-white text-2xl font-black uppercase tracking-tighter mb-2">
                      {error.includes('Authentication') || error.includes('sign in')
                        ? 'Authentication Required'
                        : (error.toLowerCase().includes('source') || error.toLowerCase().includes('video') || error.toLowerCase().includes('available')
                          ? 'Releasing Soon'
                          : (type === 'movie' ? 'Movie Not Available' : 'Content Not Available'))}
                    </h2>
                    <p className="text-gray-400 text-sm mb-8 max-w-md font-semibold">
                      {error.includes('Authentication') || error.includes('sign in')
                        ? 'Please sign in to watch this content.'
                        : (error.toLowerCase().includes('source') || error.toLowerCase().includes('video') || error.toLowerCase().includes('available')
                          ? 'Releasing a version soon, please wait'
                          : error)}
                    </p>
                    {error.includes('Authentication') || error.includes('sign in') ? (
                      <button onClick={() => navigate('/login')} className="bg-white hover:bg-gray-100 text-black font-black uppercase tracking-widest py-3 px-8 rounded-full shadow-[0_4px_20px_rgba(255,255,255,0.15)] text-xs transition-all active:scale-95">
                        Sign In
                      </button>
                    ) : (
                      <button onClick={() => { setRetryTime(Date.now()); fetchSource(season, episode); }} className="bg-white/10 hover:bg-white/20 text-white font-bold px-6 py-3 rounded-full border border-white/10 active:scale-95 transition-all">
                        Retry
                      </button>
                    )}
                  </div>
                )}

                {!vipOnly && !serverFull && !error && (
                  <div 
                    className={`relative w-full h-full group bg-black select-none overflow-hidden rounded-2xl ${isPlaying ? 'video-container-playing' : ''} video-container-active`}
                    onClick={handlePlayerClick}
                  >
                    {resolvedSource ? (
                      <>
                        {/* Dynamic Ambient Glow Backlight */}
                        <div ref={ambientGlowRef} className="player-glow-backdrop" />

                        {/* JFilms Tudum Ident Overlay */}
                        {showIdent && (
                          <div className="absolute inset-0 z-50 bg-[#050505] flex flex-col items-center justify-center pointer-events-auto overflow-hidden animate-ident-overlay">
                            <div className="relative flex flex-col items-center justify-center h-full w-full">
                              {/* 3D Logo */}
                              <div className="h-[40%] md:h-[45%] max-w-[85vw] aspect-[682/979] relative select-none animate-ident-logo flex items-center justify-center">
                                <img src="/logo.png?v=8" alt="JFilms Logo" className="h-full w-auto object-contain ident-logo-img" />
                              </div>
                            </div>
                          </div>
                        )}

                        <video 
                          key={`${id}-${season}-${episode}`}
                          ref={videoRef} 
                          className="w-full h-full object-contain cursor-pointer"
                          playsInline 
                          webkit-playsinline="true"
                          crossOrigin="anonymous"
                          disablePictureInPicture={false}
                          autoPlay
                          muted={isMuted}
                          onPlay={() => { setIsPlaying(true); setLoading(false); }}
                          onPause={() => { setIsPlaying(false); setLoading(false); }}
                          onPlaying={() => setLoading(false)}
                          onCanPlay={() => setLoading(false)}
                          onCanPlayThrough={() => setLoading(false)}
                          onTimeUpdate={handleTimeUpdate}
                          onDurationChange={handleDurationChange}
                          onProgress={handleProgress}
                          onEnded={handleVideoEnded}
                          onWaiting={() => {
                            const v = videoRef.current;
                            if (seekingRef.current || (v && !v.paused)) {
                              setLoading(true);
                            }
                          }}
                          onSeeking={() => {
                            seekingRef.current = true;
                            setLoading(true);
                          }}
                          onSeeked={(e) => {
                            seekingRef.current = false;
                            setLoading(false);
                            saveProgress(e);
                          }}
                          loop={type === 'movie'}
                        >
                          {tracks.map((t, i) => (
                            <track key={i} kind={t.kind || 'subtitles'} src={t.src || t.file} label={t.label || 'Subtitle'} srcLang={t.srclang} default={t.default} />
                          ))}
                        </video>

                        {/* Buffer / Seek Loading Spinner (While video is active) */}
                        {loading && !showIdent && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-20 pointer-events-none">
                            <Loader className="animate-spin text-white" size={48} />
                          </div>
                        )}

                        {/* Persistent play button when paused or autoplay blocked */}
                        {!isPlaying && !loading && !showIdent && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/30 cursor-pointer z-10">
                            <div className="bg-black/60 hover:bg-black/85 p-6 rounded-full border border-white/10 transition-all transform hover:scale-110 active:scale-95 shadow-2xl">
                              <Play size={44} className="text-white fill-white ml-1" />
                            </div>
                          </div>
                        )}

                        {/* Custom video player controls overlay (Center Ripple) */}
                        {showCenterIcon && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                            <div className="relative flex items-center justify-center">
                              {/* Fading Ripple Ring */}
                              <div className="absolute w-24 h-24 rounded-full border-2 border-white/40 animate-center-ripple-ring" />
                              {/* Center Icon Container with scale zoom */}
                              <div className="bg-black/50 backdrop-blur-md p-6 rounded-full border border-white/10 shadow-2xl animate-center-ripple-icon">
                                {showCenterIcon === 'play' ? (
                                  <Play size={36} className="text-white fill-white stroke-none ml-1" />
                                ) : (
                                  <Pause size={36} className="text-white fill-white stroke-none" />
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Double-tap Seek Overlays */}
                        {rippleType === 'back' && (
                          <div className="absolute inset-y-0 left-0 w-1/3 flex items-center justify-center bg-gradient-to-r from-black/40 to-transparent pointer-events-none animate-fade-out z-30">
                            <div className="flex flex-col items-center gap-2 text-white">
                              <div className="flex gap-1 animate-seek-left">
                                <ChevronsLeft size={36} className="fill-white stroke-none" />
                              </div>
                              <span className="text-[10px] font-black uppercase tracking-widest">-10s</span>
                            </div>
                          </div>
                        )}
                        {rippleType === 'forward' && (
                          <div className="absolute inset-y-0 right-0 w-1/3 flex items-center justify-center bg-gradient-to-l from-black/40 to-transparent pointer-events-none animate-fade-out z-30">
                            <div className="flex flex-col items-center gap-2 text-white">
                              <div className="flex gap-1 animate-seek-right">
                                <ChevronsRight size={36} className="fill-white stroke-none" />
                              </div>
                              <span className="text-[10px] font-black uppercase tracking-widest">+10s</span>
                            </div>
                          </div>
                        )}

                        {/* Skip Intro Button Overlay */}
                        {currentTime >= 5 && currentTime <= (type === 'tv' ? 90 : 30) && (
                          <button
                            onClick={handleSkipIntro}
                            className="absolute bottom-[80px] right-2 md:bottom-32 md:right-8 z-30 flex items-center gap-2 bg-black/60 hover:bg-black/85 text-white font-black uppercase tracking-wider text-[10px] px-4 py-2.5 md:px-5 md:py-3 rounded-full border border-white/10 backdrop-blur-md transition-all duration-300 active:scale-95 shadow-[0_4px_20px_rgba(0,0,0,0.5)] animate-in fade-in zoom-in-95 duration-300"
                            title="Skip Intro"
                          >
                            <FastForward size={12} className="text-white fill-white stroke-none" />
                            <span>Skip Intro</span>
                          </button>
                        )}

                        {/* Settings Fly-Out Menu Panel */}
                        {showSettings && showControls && (
                          <div 
                            className="absolute bottom-[75px] right-2 md:bottom-28 md:right-6 w-60 md:w-64 bg-[#0c0c0e]/95 backdrop-blur-2xl border border-white/10 rounded-xl md:rounded-2xl p-3 md:p-4 z-30 shadow-[0_20px_50px_rgba(0,0,0,0.85)] flex flex-col gap-2 md:gap-3 text-xs transition-all duration-300 animate-in fade-in slide-in-from-bottom-2"
                            style={{
                              borderColor: 'rgba(255, 255, 255, 0.08)',
                              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.85), 0 0 30px rgba(245, 158, 11, 0.03)'
                            }}
                          >
                            {settingsPage === 'main' && (
                              <>
                                <div className="text-gray-400 font-bold uppercase tracking-wider text-[9px] mb-0.5 pb-2 border-b border-white/5">Player Settings</div>
                                
                                {qualityLevels.length > 0 && (
                                  <button 
                                    onClick={() => setSettingsPage('quality')}
                                    className="flex items-center justify-between py-2.5 px-3 rounded-xl hover:bg-white/5 text-white/80 hover:text-white transition-all text-left active:scale-[0.98]"
                                  >
                                    <span className="font-semibold">Quality</span>
                                    <span className="text-gray-400 text-[11px]">{currentLevel === -1 ? 'Auto' : `${qualityLevels[currentLevel]?.height}p`} ›</span>
                                  </button>
                                )}

                                <button 
                                  onClick={() => setSettingsPage('subtitles')}
                                  className="flex items-center justify-between py-2.5 px-3 rounded-xl hover:bg-white/5 text-white/80 hover:text-white transition-all text-left active:scale-[0.98]"
                                >
                                  <span className="font-semibold">Subtitles</span>
                                  <span className="text-gray-400 text-[11px]">
                                    {selectedSubtitleLang === 'off' 
                                      ? 'Off' 
                                      : subtitles.find(s => s.langCode === selectedSubtitleLang)?.language || 'Off'} ›
                                  </span>
                                </button>

                                <button 
                                  onClick={() => setSettingsPage('speed')}
                                  className="flex items-center justify-between py-2.5 px-3 rounded-xl hover:bg-white/5 text-white/80 hover:text-white transition-all text-left active:scale-[0.98]"
                                >
                                  <span className="font-semibold">Playback Speed</span>
                                  <span className="text-gray-400 text-[11px]">{playbackSpeed === 1 ? 'Normal' : `${playbackSpeed}x`} ›</span>
                                </button>
                              </>
                            )}

                            {settingsPage === 'subtitles' && (
                              <>
                                <button 
                                  onClick={() => setSettingsPage('main')}
                                  className="text-left font-bold uppercase tracking-wider text-[9px] text-gray-400 hover:text-white mb-2 transition-all"
                                >
                                  ‹ Back to Settings
                                </button>
                                <div className="flex flex-col gap-1 max-h-48 overflow-y-auto pr-1">
                                  <button 
                                    onClick={() => { setSelectedSubtitleLang('off'); setSettingsPage('main'); }}
                                    className={`text-left px-3 py-2 rounded-xl transition-all border ${selectedSubtitleLang === 'off' ? 'font-bold' : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'}`}
                                    style={selectedSubtitleLang === 'off' ? { 
                                      backgroundColor: 'rgba(var(--accent, 245, 158, 11), 0.12)', 
                                      borderColor: 'rgba(var(--accent, 245, 158, 11), 0.3)', 
                                      color: 'var(--accent-hex, #f59e0b)',
                                      borderWidth: '1px'
                                    } : {}}
                                  >
                                    Off
                                  </button>
                                  {subtitles.map((sub) => (
                                    <button 
                                      key={sub.langCode}
                                      onClick={() => { setSelectedSubtitleLang(sub.langCode); setSettingsPage('main'); }}
                                      className={`text-left px-3 py-2 rounded-xl transition-all border ${selectedSubtitleLang === sub.langCode ? 'font-bold' : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'}`}
                                      style={selectedSubtitleLang === sub.langCode ? { 
                                        backgroundColor: 'rgba(var(--accent, 245, 158, 11), 0.12)', 
                                        borderColor: 'rgba(var(--accent, 245, 158, 11), 0.3)', 
                                        color: 'var(--accent-hex, #f59e0b)',
                                        borderWidth: '1px'
                                      } : {}}
                                    >
                                      {sub.language}
                                    </button>
                                  ))}
                                  {subtitles.length === 0 && (
                                    <div className="text-[11px] text-gray-500 px-3 py-2 leading-relaxed italic border-t border-white/5 mt-1">
                                      No subtitles available yet. (Recent theatrical/CAM releases typically lack subtitle files).
                                    </div>
                                  )}
                                </div>
                              </>
                            )}

                            {settingsPage === 'speed' && (
                              <>
                                <button 
                                  onClick={() => setSettingsPage('main')}
                                  className="text-left font-bold uppercase tracking-wider text-[9px] text-gray-400 hover:text-white mb-2 transition-all"
                                >
                                  ‹ Back to Settings
                                </button>
                                <div className="flex flex-col gap-1">
                                  {[0.5, 0.75, 1, 1.25, 1.5, 2].map((spd) => (
                                    <button 
                                      key={spd}
                                      onClick={() => { 
                                        const v = videoRef.current;
                                        if (v) v.playbackRate = spd;
                                        setPlaybackSpeed(spd);
                                        setSettingsPage('main');
                                      }}
                                      className={`text-left px-3 py-2 rounded-xl transition-all border ${playbackSpeed === spd ? 'font-bold' : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'}`}
                                      style={playbackSpeed === spd ? { 
                                        backgroundColor: 'rgba(var(--accent, 245, 158, 11), 0.12)', 
                                        borderColor: 'rgba(var(--accent, 245, 158, 11), 0.3)', 
                                        color: 'var(--accent-hex, #f59e0b)',
                                        borderWidth: '1px'
                                      } : {}}
                                    >
                                      {spd === 1 ? 'Normal' : `${spd}x`}
                                    </button>
                                  ))}
                                </div>
                              </>
                            )}

                            {settingsPage === 'quality' && (
                              <>
                                <button 
                                  onClick={() => setSettingsPage('main')}
                                  className="text-left font-bold uppercase tracking-wider text-[9px] text-gray-400 hover:text-white mb-2 transition-all"
                                >
                                  ‹ Back to Settings
                                </button>
                                <div className="flex flex-col gap-1 max-h-48 overflow-y-auto pr-1">
                                  <button 
                                    onClick={() => { setQualityLevel(-1); setSettingsPage('main'); }}
                                    className={`text-left px-3 py-2 rounded-xl transition-all border ${currentLevel === -1 ? 'font-bold' : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'}`}
                                    style={currentLevel === -1 ? { 
                                      backgroundColor: 'rgba(var(--accent, 245, 158, 11), 0.12)', 
                                      borderColor: 'rgba(var(--accent, 245, 158, 11), 0.3)', 
                                      color: 'var(--accent-hex, #f59e0b)',
                                      borderWidth: '1px'
                                    } : {}}
                                  >
                                    Auto
                                  </button>
                                  {qualityLevels.map((lvl) => (
                                    <button 
                                      key={lvl.index}
                                      onClick={() => { setQualityLevel(lvl.index); setSettingsPage('main'); }}
                                      className={`text-left px-3 py-2 rounded-xl transition-all border ${currentLevel === lvl.index ? 'font-bold' : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'}`}
                                      style={currentLevel === lvl.index ? { 
                                        backgroundColor: 'rgba(var(--accent, 245, 158, 11), 0.12)', 
                                        borderColor: 'rgba(var(--accent, 245, 158, 11), 0.3)', 
                                        color: 'var(--accent-hex, #f59e0b)',
                                        borderWidth: '1px'
                                      } : {}}
                                    >
                                      {lvl.label}
                                    </button>
                                  ))}
                                </div>
                              </>
                            )}
                          </div>
                        )}

                        <div 
                          className={`absolute bottom-2 left-2 right-2 md:bottom-6 md:left-6 md:right-6 p-2.5 md:p-4 bg-[#0a0a0c]/70 backdrop-blur-2xl border border-white/10 rounded-xl md:rounded-2xl flex flex-col transition-all duration-300 shadow-[0_12px_40px_rgba(0,0,0,0.85)] player-controls-container z-20 ${
                            showControls ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-4 scale-95 pointer-events-none'
                          }`}
                          style={{
                            borderColor: 'rgba(255, 255, 255, 0.08)',
                            boxShadow: '0 12px 40px rgba(0, 0, 0, 0.75), 0 0 30px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
                          }}
                        >
                          {/* Seek Timeline */}
                          <div 
                            className="relative w-full h-4 group/seek flex items-center cursor-pointer mb-3 select-none"
                            onMouseMove={handleTimelineMouseMove}
                            onMouseLeave={handleTimelineMouseLeave}
                          >
                            {/* Background Track */}
                            <div className="absolute left-0 right-0 h-[3px] group-hover/seek:bg-white/15 group-hover/seek:h-[5px] bg-white/10 rounded-full transition-all duration-200" />
                            
                            {/* Buffered Progress */}
                            <div 
                              className="absolute top-1/2 -translate-y-1/2 left-0 h-[3px] group-hover/seek:h-[5px] bg-white/20 rounded-full pointer-events-none transition-all duration-200" 
                              style={{ width: `${bufferedPct}%` }}
                            />
                            
                            {/* Played Progress */}
                            <div 
                              className="absolute top-1/2 -translate-y-1/2 left-0 h-[3px] group-hover/seek:h-[5px] rounded-full pointer-events-none transition-all duration-200" 
                              style={{ 
                                width: `${duration ? (currentTime / duration) * 100 : 0}%`,
                                backgroundColor: 'var(--accent-hex)',
                                boxShadow: '0 0 12px var(--accent-hex)'
                              }}
                            />
                            
                            {/* Native range input overlay (transparent) */}
                            <input 
                              type="range"
                              min={0}
                              max={duration || 100}
                              step={0.1}
                              value={currentTime}
                              onChange={(e) => handleSeek(parseFloat(e.target.value))}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                            />
                            
                            {/* Thumb (visible on hover) */}
                            <div 
                              className="absolute w-3.5 h-3.5 rounded-full -ml-1.75 opacity-0 group-hover/seek:opacity-100 scale-75 group-hover/seek:scale-100 transition-all duration-200 pointer-events-none shadow-lg z-30"
                              style={{ 
                                left: `${duration ? (currentTime / duration) * 100 : 0}%`,
                                backgroundColor: '#ffffff',
                                border: '2.5px solid var(--accent-hex)',
                                boxShadow: '0 0 12px var(--accent-hex)'
                              }}
                            />

                            {/* Hover Tooltip */}
                            {hoverTime !== null && (
                              <div 
                                className="absolute bottom-7 -translate-x-1/2 bg-[#0c0c0e]/95 backdrop-blur-md border border-[var(--accent-hex)]/35 px-3 py-1 rounded-full text-[10px] font-bold text-[var(--accent-hex)] pointer-events-none shadow-[0_4px_12px_rgba(0,0,0,0.5)] transition-all duration-100 z-30"
                                style={{ left: `${hoverX}px` }}
                              >
                                {formatTime(hoverTime)}
                              </div>
                            )}
                          </div>

                          {/* Controls Row */}
                          <div className="flex items-center justify-between">
                            {/* Left group */}
                            <div className="flex items-center gap-3 md:gap-5">
                              <button 
                                onClick={togglePlay} 
                                className="text-white hover:text-[var(--accent-hex)] hover:scale-110 active:scale-95 transition-all duration-200"
                              >
                                {isPlaying ? <Pause size={18} className="fill-current stroke-none" /> : <Play size={18} className="fill-current stroke-none ml-0.5" />}
                              </button>

                              {/* Volume with hover slide-out */}
                              <div className="flex items-center gap-2.5 group/volume">
                                <button 
                                  onClick={toggleMute} 
                                  className="text-white hover:text-[var(--accent-hex)] hover:scale-110 active:scale-95 transition-all duration-200"
                                >
                                  {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
                                </button>
                                <div className="w-0 group-hover/volume:w-24 transition-all duration-300 overflow-hidden flex items-center h-5">
                                  <input 
                                    type="range"
                                    min={0}
                                    max={1}
                                    step={0.05}
                                    value={isMuted ? 0 : volume}
                                    onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                                    className="w-20 h-1 rounded-full appearance-none cursor-pointer timeline-input-range"
                                    style={{
                                      background: 'linear-gradient(to right, var(--accent-hex) ' + (isMuted ? 0 : volume * 100) + '%, rgba(255, 255, 255, 0.2) ' + (isMuted ? 0 : volume * 100) + '%)'
                                    }}
                                  />
                                </div>
                              </div>

                              {/* Time Display */}
                              <div className="text-gray-300 text-[11px] font-bold tracking-wide select-none tabular-nums flex items-center">
                                <span>{formatTime(currentTime)}</span>
                                <span className="text-white/20 mx-1.5 font-normal">/</span>
                                <span className="text-gray-400 font-medium">{formatTime(duration)}</span>
                              </div>
                            </div>

                            {/* Middle Brand Badge */}
                            <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/5 text-[9px] font-bold text-gray-400 uppercase tracking-[0.2em] select-none hover:border-[var(--accent-hex)]/20 hover:text-[var(--accent-hex)] hover:bg-[var(--accent-hex)]/5 transition-all duration-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" style={{ backgroundColor: 'var(--accent-hex)' }} />
                              JFilms.net Server
                            </div>

                            {/* Right group */}
                            <div className="flex items-center gap-3 md:gap-5">
                              {/* AirPlay Button */}
                              <button 
                                onClick={triggerAirPlay}
                                className="text-white/80 hover:text-[var(--accent-hex)] hover:scale-110 active:scale-95 transition-all duration-200"
                                title="AirPlay"
                              >
                                <Airplay size={18} />
                              </button>

                              {/* PiP Button */}
                              <button 
                                onClick={togglePiP}
                                className="text-white/80 hover:text-[var(--accent-hex)] hover:scale-110 active:scale-95 transition-all duration-200"
                                title="Picture in Picture"
                              >
                                <PictureInPicture size={18} />
                              </button>

                              {/* Settings Gear Button */}
                              <button 
                                onClick={() => { 
                                  setSettingsPage('main');
                                  setShowSettings(!showSettings);
                                }}
                                className={`text-white/80 hover:text-[var(--accent-hex)] hover:scale-110 active:scale-95 transition-all duration-200 ${showSettings ? 'rotate-45 text-[var(--accent-hex)]' : ''}`}
                                title="Settings"
                              >
                                <Settings size={18} />
                              </button>

                              {/* Fullscreen Button */}
                              <button 
                                onClick={toggleFullscreen}
                                className="text-white/80 hover:text-[var(--accent-hex)] hover:scale-110 active:scale-95 transition-all duration-200"
                                title="Toggle Fullscreen"
                              >
                                {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
                              </button>
                            </div>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#050505] z-10">
                        {isResolving ? (
                          <div className="flex flex-col items-center gap-4">
                            <div className="relative w-12 h-12">
                              <div className="absolute inset-0 rounded-full border-2 border-white/5"></div>
                              <div className="absolute inset-0 rounded-full border-2 border-t-white border-r-transparent border-b-transparent border-l-transparent animate-spin"></div>
                            </div>
                            <span className="text-gray-400 text-[10px] font-black uppercase tracking-[0.25em] animate-pulse">Loading Player...</span>
                          </div>
                        ) : resolvingError ? (
                          <div className="flex flex-col items-center gap-4 px-6 text-center max-w-md animate-in fade-in duration-300">
                            <AlertCircle className="text-yellow-500/90 mb-1" size={44} />
                            <h3 className="text-white text-base font-black uppercase tracking-tight">
                              {resolvingError.toLowerCase().includes('source') || resolvingError.toLowerCase().includes('video') || resolvingError.toLowerCase().includes('available') || resolvingError.toLowerCase().includes('extract') || resolvingError.toLowerCase().includes('timeout') || resolvingError.toLowerCase().includes('timed out')
                                ? 'Releasing Soon'
                                : 'Playback Error'}
                            </h3>
                            <p className="text-gray-400 text-xs font-semibold leading-relaxed">
                              {resolvingError.toLowerCase().includes('source') || resolvingError.toLowerCase().includes('video') || resolvingError.toLowerCase().includes('available') || resolvingError.toLowerCase().includes('extract') || resolvingError.toLowerCase().includes('timeout') || resolvingError.toLowerCase().includes('timed out')
                                ? 'Releasing a version soon, please wait'
                                : resolvingError}
                            </p>
                            <button 
                              onClick={() => {
                                setResolvingError(null);
                                setRetryTime(Date.now());
                                fetchSource(season, episode);
                              }} 
                              className="mt-2 bg-white/10 hover:bg-white/20 text-white font-bold px-6 py-2.5 rounded-full border border-white/10 active:scale-95 transition-all text-xs"
                            >
                              Retry Playback
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-4 px-6 text-center max-w-md animate-in fade-in duration-300">
                            <AlertCircle className="text-yellow-500/90 mb-1" size={44} />
                            <h3 className="text-white text-base font-black uppercase tracking-tight">
                              {type === 'movie' ? 'Movie Not Available' : 'Content Not Available'}
                            </h3>
                            <p className="text-gray-400 text-xs font-semibold leading-relaxed">
                              There is no release version of this content yet. Once there is, we will update it.
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Next Episode Binge Countdown Card */}
                {showNextEpisodeCountdown && type === 'tv' && (
                  <div className="absolute bottom-2 right-2 md:bottom-6 md:right-6 z-40 bg-[#0a0a0a]/90 backdrop-blur-3xl border border-white/10 p-4 md:p-5 rounded-[1.5rem] md:rounded-[2rem] w-[calc(100%-16px)] sm:w-80 shadow-[0_10px_50px_rgba(0,0,0,0.8)] animate-in slide-in-from-bottom-4 duration-300 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500 text-[9px] font-black uppercase tracking-widest">Next Episode</span>
                      <button 
                        onClick={() => { setShowNextEpisodeCountdown(false); clearTimeout(countdownIntervalRef.current); }}
                        className="text-gray-500 hover:text-white text-[10px] font-black uppercase tracking-widest"
                      >
                        Cancel
                      </button>
                    </div>
                    
                    <div className="flex items-center gap-3.5">
                      {info?.poster ? (
                        <img src={info.poster} alt="" className="w-10 h-14 object-cover rounded-xl shadow-lg border border-white/5" />
                      ) : (
                        <div className="w-10 h-14 bg-white/5 rounded-xl" />
                      )}
                      <div className="min-w-0">
                        <h4 className="text-white text-xs font-black uppercase tracking-tight truncate leading-tight">
                          {info?.title || 'Up Next'}
                        </h4>
                        <p className="text-gray-500 text-[9px] font-black uppercase tracking-widest mt-1">
                          S{season} E{episode + 1}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 mt-1">
                      <button 
                        onClick={handleTriggerNextEpisode}
                        className="flex-1 bg-white hover:bg-white/90 text-black text-[10px] font-black uppercase tracking-widest py-3 rounded-xl transition-all active:scale-95 shadow-md flex items-center justify-center gap-2"
                      >
                        <Play size={12} className="fill-black stroke-black" />
                        <span>Watch Now</span>
                      </button>

                      {/* Circular SVG Ring Countdown */}
                      <div className="relative w-9 h-9 flex items-center justify-center flex-shrink-0">
                        <svg className="w-full h-full transform -rotate-90">
                          <circle cx="18" cy="18" r="14" stroke="rgba(255,255,255,0.05)" strokeWidth="2.5" fill="transparent" />
                          <circle 
                            cx="18" 
                            cy="18" 
                            r="14" 
                            stroke="var(--accent-hex)" 
                            strokeWidth="2.5" 
                            fill="transparent" 
                            strokeDasharray={2 * Math.PI * 14}
                            strokeDashoffset={(2 * Math.PI * 14) * (1 - countdownSeconds / 10)}
                            strokeLinecap="round"
                            className="transition-all duration-1000 ease-linear"
                          />
                        </svg>
                        <span className="absolute text-[10px] font-black text-white">{countdownSeconds}</span>
                      </div>
                    </div>
                  </div>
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
              </div>
            </div>



            {/* JFilms Server Selector */}
            {servers.length > 1 && (
              <div className="flex flex-wrap items-center gap-4 animate-in fade-in duration-500">
                <span className="text-gray-500 text-[10px] font-black uppercase tracking-widest">Select Server:</span>
                <div className="flex flex-wrap items-center gap-2 p-1 bg-[#1a1a1a] rounded-full border border-white/5">
                  {servers.map((server, idx) => (
                    <button 
                      key={server.name}
                      onClick={() => {
                        const updatedUrl = appendStartTimeToUrl(server.url, embedProgressRef.current);
                        sourceLoadedTimeRef.current = Date.now();
                        receivedEmbedMessageRef.current = false;
                        setSource(updatedUrl);
                        setLoopKey(prev => prev + 1); // Force iframe recreation on server switch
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
                          
                          {/* Right Side - Thumbnail */}
                          <div className="w-16 h-12 rounded-lg bg-[#0a0a0a] ml-4 flex-shrink-0 overflow-hidden border border-white/5">
                            <img src={info.backdrop || info.poster} alt="" className="w-full h-full object-cover opacity-50" />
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
                                  {(() => {
                                    const episodesList = seasonEpisodesMap[seasonNum] || Array.from({ length: episodeCount }, (_, i) => ({
                                      episode_number: i + 1,
                                      name: `Episode ${i + 1}`,
                                      air_date: null,
                                      still_path: null,
                                      overview: ''
                                    }));

                                    return episodesList.map((epData) => {
                                      const e = epData.episode_number;
                                      const progress = getEpisodeProgress(seasonNum, e);
                                      const isActive = season === seasonNum && episode === e;
                                      const epImage = epData.still_path || info.backdrop || info.poster;
                                      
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
                                                onClick={(evt) => { evt.stopPropagation(); if (!isActive) handleEpisodeChange(seasonNum, e); }}
                                                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all group"
                                              >
                                                <Play size={14} className="fill-white text-white group-hover:scale-110 transition-transform" />
                                              </button>
                                              <span className="text-white text-sm font-medium">{epData.name}</span>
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
                                            <span className="text-gray-500 text-xs">
                                              {epData.air_date ? formatDate(epData.air_date) : `Jun ${e + 15}, 2019`}
                                            </span>
                                          </td>
                                          <td className="p-4 text-center hidden lg:table-cell">
                                            {isVip() && (
                                              <button 
                                                onClick={(evt) => {
                                                  evt.stopPropagation();
                                                  handleDownload(seasonNum, e);
                                                }}
                                                className="text-gray-500 hover:text-white transition-all"
                                                title="Download this episode"
                                              >
                                                <Download size={16} />
                                              </button>
                                            )}
                                          </td>
                                          <td className="p-4 text-center hidden lg:table-cell">
                                            <button 
                                              onClick={(evt) => evt.stopPropagation()}
                                              className="text-gray-500 hover:text-primary transition-all"
                                              title={epData.overview || "No description available"}
                                            >
                                              <Info size={16} />
                                            </button>
                                          </td>
                                          <td className="p-4 hidden xl:table-cell">
                                            <div className="w-20 h-12 rounded-lg bg-[#0a0a0a] overflow-hidden border border-white/5 mx-auto">
                                              <img src={epImage} alt="" className="w-full h-full object-cover opacity-80 hover:opacity-100 transition-opacity duration-300" />
                                            </div>
                                          </td>
                                        </tr>
                                      );
                                    });
                                  })()}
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
                  <div className="h-4 skeleton-shimmer rounded-full w-full" />
                  <div className="h-4 skeleton-shimmer rounded-full w-5/6" />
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
                    <div key={i} className="flex items-center gap-5">
                      <div className="w-24 lg:w-32 aspect-video rounded-2xl skeleton-shimmer flex-shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 skeleton-shimmer rounded-full w-3/4" />
                        <div className="h-3 skeleton-shimmer rounded-full w-1/2" />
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
                        <img src={item.backdrop || item.poster} alt={item.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" loading="lazy" />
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
