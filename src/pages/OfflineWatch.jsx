import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, Play, Pause, Volume2, VolumeX, Maximize, Settings, 
  Upload, FileText, WifiOff, Sparkles, Loader, Info, PictureInPicture, 
  Crown, Download, HelpCircle, HardDrive
} from 'lucide-react';

export default function OfflineWatch() {
  const navigate = useNavigate();

  // Video & Subtitle Source States
  const [videoUrl, setVideoUrl] = useState(null);
  const [videoName, setVideoName] = useState('');
  const [subtitleUrl, setSubtitleUrl] = useState(null);
  const [subtitleName, setSubtitleName] = useState('');

  // Player Control States
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPct, setBufferedPct] = useState(0);
  
  // Custom Controls Overlay UI
  const [showControls, setShowControls] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsPage, setSettingsPage] = useState('main'); // 'main' | 'subtitles' | 'speed'
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isSubtitlesOn, setIsSubtitlesOn] = useState(true);
  
  // Tooltip & Seek states
  const [hoverTime, setHoverTime] = useState(null);
  const [hoverX, setHoverX] = useState(0);

  // Drag-and-drop feedback
  const [isVideoDragging, setIsVideoDragging] = useState(false);
  const [isSubDragging, setIsSubDragging] = useState(false);

  // Refs
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const ambientGlowRef = useRef(null);
  const playerContainerRef = useRef(null);
  const controlsTimeoutRef = useRef(null);
  const seekingRef = useRef(false);

  // -------------------------------------------------------------
  // File Loading Logic
  // -------------------------------------------------------------

  const handleVideoFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      alert('Please select a valid video file (e.g. .mp4, .mkv, .webm)');
      return;
    }
    const url = URL.createObjectURL(file);
    
    // Revoke old URL if exists
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
    }

    setVideoUrl(url);
    setVideoName(file.name);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  };

  const handleSubtitleFile = async (file) => {
    if (!file) return;
    const name = file.name;
    const isSrt = name.toLowerCase().endsWith('.srt');
    const isVtt = name.toLowerCase().endsWith('.vtt');

    if (!isSrt && !isVtt) {
      alert('Please select a valid subtitle file (.srt or .vtt)');
      return;
    }

    // Revoke old subtitle URL
    if (subtitleUrl) {
      URL.revokeObjectURL(subtitleUrl);
    }

    try {
      if (isVtt) {
        const url = URL.createObjectURL(file);
        setSubtitleUrl(url);
        setSubtitleName(name);
        setIsSubtitlesOn(true);
      } else {
        // Convert SRT to VTT in memory
        const reader = new FileReader();
        reader.onload = (e) => {
          const srtText = e.target.result;
          const vttText = srtToVtt(srtText);
          const blob = new Blob([vttText], { type: 'text/vtt' });
          const url = URL.createObjectURL(blob);
          setSubtitleUrl(url);
          setSubtitleName(name);
          setIsSubtitlesOn(true);
        };
        reader.readAsText(file);
      }
    } catch (err) {
      console.error('Error loading subtitles:', err);
      alert('Failed to parse subtitle file.');
    }
  };

  // Convert SRT subtitles to WEB VTT format
  const srtToVtt = (srtText) => {
    let vtt = "WEBVTT\n\n";
    const lines = srtText.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      let line = lines[i];
      // SRT timings use commas instead of dots for milliseconds (e.g. 00:00:01,200)
      if (line.includes('-->')) {
        line = line.replace(/,/g, '.');
      }
      vtt += line + '\n';
    }
    return vtt;
  };

  const handleClearVideo = () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    if (subtitleUrl) URL.revokeObjectURL(subtitleUrl);
    setVideoUrl(null);
    setVideoName('');
    setSubtitleUrl(null);
    setSubtitleName('');
  };

  // -------------------------------------------------------------
  // Player Controls Logic
  // -------------------------------------------------------------

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().then(() => setIsPlaying(true)).catch(e => console.error(e));
    } else {
      v.pause();
      setIsPlaying(false);
    }
  }, []);

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setIsMuted(v.muted);
  }, []);

  const handleVolumeChange = useCallback((val) => {
    const v = videoRef.current;
    if (!v) return;
    const clamped = Math.max(0, Math.min(1, val));
    v.volume = clamped;
    setVolume(clamped);
    if (clamped > 0 && isMuted) {
      v.muted = false;
      setIsMuted(false);
    }
  }, [isMuted]);

  const handleSeek = useCallback((time) => {
    const v = videoRef.current;
    if (!v) return;
    const clamped = Math.max(0, Math.min(duration, time));
    v.currentTime = clamped;
    setCurrentTime(clamped);
  }, [duration]);

  const toggleFullscreen = useCallback(() => {
    const container = playerContainerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      container.requestFullscreen().catch(err => {
        console.error('Fullscreen request failed:', err);
      });
    } else {
      document.exitFullscreen();
    }
  }, []);

  const togglePiP = async () => {
    const v = videoRef.current;
    if (!v) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        if (v.paused) await v.play();
        await v.requestPictureInPicture();
      }
    } catch (err) {
      console.error('PiP error:', err);
      alert('Picture-in-Picture failed to activate.');
    }
  };

  // Timeline Mouse Hover Helper (Time preview)
  const handleTimelineMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    const previewTime = Math.max(0, Math.min(duration, pct * duration));
    setHoverTime(previewTime);
    setHoverX(e.clientX - rect.left);
  };

  const handleTimelineMouseLeave = () => {
    setHoverTime(null);
  };

  // Keyboard Shortcuts Hook
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!videoUrl) return;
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
  }, [videoUrl, togglePlay, handleSeek, handleVolumeChange, toggleFullscreen]);

  // Controls auto-hide
  const handleMouseMove = useCallback(() => {
    setShowControls(true);
    clearTimeout(controlsTimeoutRef.current);
    
    const v = videoRef.current;
    if (v && !v.paused) {
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3500);
    }
  }, []);

  useEffect(() => {
    return () => clearTimeout(controlsTimeoutRef.current);
  }, []);

  // Format Time (HH:MM:SS)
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

  // Video Update Events
  const handleTimeUpdate = (e) => {
    if (!seekingRef.current) {
      setCurrentTime(e.target.currentTime);
    }
  };

  const handleDurationChange = (e) => {
    setDuration(e.target.duration);
  };

  const handleProgress = (e) => {
    const v = e.target;
    if (v.buffered.length > 0 && v.duration > 0) {
      const bufferedEnd = v.buffered.end(v.buffered.length - 1);
      setBufferedPct((bufferedEnd / v.duration) * 100);
    }
  };

  // Canvas Ambient Glow Backlight (Matching Watch.jsx perfectly)
  useEffect(() => {
    const isTV = document.body.classList.contains('tv-device');
    if (isTV) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !videoUrl) return;

    let ctx = canvas.getContext('2d', { willReadFrequently: false });
    let animationId;

    canvas.width = 64;
    canvas.height = 36;

    const updateGlow = () => {
      if (video.paused || video.ended) return;
      try {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      } catch (e) {
        // Safe check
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
  }, [videoUrl]);

  // Clean up Object URLs on unmount
  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      if (subtitleUrl) URL.revokeObjectURL(subtitleUrl);
    };
  }, [videoUrl, subtitleUrl]);

  return (
    <div className="min-h-screen bg-[#0a0a0a] pb-24 text-white">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12 py-8 pt-24">
        
        {/* Back navigation */}
        <Link 
          to="/home" 
          className="flex items-center space-x-2 text-gray-500 hover:text-white mb-8 transition-colors group select-none"
        >
          <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
          <span className="text-sm font-black uppercase tracking-widest">Back to Catalog</span>
        </Link>

        {/* Header Title with Wifi-off and Sparkles */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 border-b border-white/5 pb-8">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-orange-500/10 border border-orange-500/25 rounded-2xl text-orange-400">
                <WifiOff size={24} />
              </div>
              <div>
                <span className="text-[10px] text-orange-400 font-black uppercase tracking-[0.2em]">Camping / Offline Mode</span>
                <h1 className="text-3xl lg:text-4xl font-black text-white uppercase tracking-tighter leading-none">Offline Cinema</h1>
              </div>
            </div>
            <p className="text-gray-400 font-semibold text-xs leading-relaxed max-w-2xl">
              Watching offline from a tent or a flight? Play any JFilms video download inside our premium glowing cinema player, complete with local subtitle tracks. Fully private and runs entirely without internet.
            </p>
          </div>

          {videoUrl && (
            <button
              onClick={handleClearVideo}
              className="px-5 py-3 rounded-full border border-white/10 hover:border-red-500/35 hover:bg-red-500/10 hover:text-red-400 text-gray-400 font-bold transition-all text-xs uppercase tracking-wider"
            >
              Load Different File
            </button>
          )}
        </div>

        {/* Main Interface Wrapper */}
        {!videoUrl ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-in fade-in duration-500">
            {/* Guide Section */}
            <div className="lg:col-span-5 space-y-6">
              <div className="p-6 rounded-3xl bg-white/5 border border-white/8 space-y-4">
                <div className="flex items-center gap-2 text-yellow-400">
                  <Sparkles size={18} />
                  <h3 className="font-black uppercase tracking-wider text-xs">How to watch offline</h3>
                </div>
                
                <ol className="space-y-4 text-xs font-semibold text-gray-400 list-decimal pl-4">
                  <li className="leading-relaxed">
                    <strong className="text-white">Download movies/shows beforehand</strong>: While you have internet connection, visit any movie/show on JFilms, click <span className="text-yellow-400 inline-flex items-center gap-0.5"><Crown size={12} /> Download</span>, and save the <span className="text-white">.mp4</span> file to your device.
                  </li>
                  <li className="leading-relaxed">
                    <strong className="text-white">Get Subtitles (Optional)</strong>: Download a corresponding subtitle file in <span className="text-white">.srt</span> or <span className="text-white">.vtt</span> format.
                  </li>
                  <li className="leading-relaxed">
                    <strong className="text-white">Launch Offline Cinema</strong>: Open JFilms even when camping without internet (our service worker caching ensures it loads offline!).
                  </li>
                  <li className="leading-relaxed">
                    <strong className="text-white">Load & Play</strong>: Drag and drop the downloaded video and subtitles file in the selectors on the right, and enjoy the theater experience!
                  </li>
                </ol>
              </div>

              <div className="p-6 rounded-3xl bg-amber-500/5 border border-amber-500/10 flex items-start gap-4 text-xs">
                <Info className="text-amber-500 mt-0.5 flex-shrink-0" size={18} />
                <div className="space-y-1.5 font-semibold text-amber-500/90 leading-relaxed">
                  <h4 className="font-black uppercase tracking-wider text-[10px]">Important Compatibility Note</h4>
                  <p>
                    Ensure your device supports downloading MP4 video files (most laptops, Macbooks, Android devices, and iPads support this directly). Offline files stay entirely on your device and are never loaded to any server.
                  </p>
                </div>
              </div>
            </div>

            {/* Load Section */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Video Picker Card */}
              <div 
                className={`relative border-2 border-dashed rounded-[2rem] p-10 flex flex-col items-center justify-center text-center transition-all ${
                  isVideoDragging 
                    ? 'border-orange-500 bg-orange-500/10 scale-[1.01]' 
                    : 'border-white/10 hover:border-white/20 bg-white/5'
                }`}
                onDragOver={(e) => { e.preventDefault(); setIsVideoDragging(true); }}
                onDragLeave={() => setIsVideoDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsVideoDragging(false);
                  if (e.dataTransfer.files.length > 0) {
                    handleVideoFile(e.dataTransfer.files[0]);
                  }
                }}
              >
                <div className="p-4 bg-white/5 border border-white/8 rounded-2xl mb-4 text-gray-400">
                  <Upload size={32} />
                </div>
                <h3 className="font-black uppercase tracking-tight text-white mb-2">Select Offline Video</h3>
                <p className="text-gray-500 text-xs font-semibold max-w-sm mb-6 leading-relaxed">
                  Drag and drop your downloaded MP4 movie or show episode here, or select from your folders.
                </p>
                
                <label className="cursor-pointer bg-white hover:bg-gray-100 text-black font-black uppercase tracking-wider text-[10px] py-3 px-6 rounded-full transition-all duration-300 shadow-md">
                  Choose Video File
                  <input 
                    type="file" 
                    accept="video/*" 
                    className="hidden" 
                    onChange={(e) => {
                      if (e.target.files?.length) handleVideoFile(e.target.files[0]);
                    }}
                  />
                </label>
              </div>

              {/* Subtitles Picker Card */}
              <div 
                className={`relative border-2 border-dashed rounded-[2rem] p-8 flex flex-col items-center justify-center text-center transition-all ${
                  isSubDragging 
                    ? 'border-cyan-500 bg-cyan-500/10 scale-[1.01]' 
                    : 'border-white/5 hover:border-white/10 bg-white/[0.02]'
                }`}
                onDragOver={(e) => { e.preventDefault(); setIsSubDragging(true); }}
                onDragLeave={() => setIsSubDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsSubDragging(false);
                  if (e.dataTransfer.files.length > 0) {
                    handleSubtitleFile(e.dataTransfer.files[0]);
                  }
                }}
              >
                <div className="flex items-center gap-3 mb-3 text-gray-400">
                  <FileText size={20} />
                  <span className="font-black uppercase tracking-wider text-[10px] text-white">Add Subtitles (Optional)</span>
                </div>
                {subtitleName ? (
                  <div className="flex items-center gap-2 bg-cyan-500/10 border border-cyan-500/25 px-4 py-2 rounded-xl text-cyan-400 text-xs font-semibold">
                    <FileText size={14} />
                    <span className="truncate max-w-[240px]">{subtitleName}</span>
                    <button 
                      onClick={() => { setSubtitleUrl(null); setSubtitleName(''); }}
                      className="text-cyan-400 hover:text-white ml-2 font-bold"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="text-gray-500 text-[11px] font-semibold mb-4">
                      Drag & drop your `.srt` or `.vtt` file here, or choose file.
                    </p>
                    <label className="cursor-pointer bg-white/5 hover:bg-white/10 text-white font-black uppercase tracking-wider text-[9px] py-2 px-4 rounded-full border border-white/10 transition-all">
                      Choose Subtitles
                      <input 
                        type="file" 
                        accept=".srt,.vtt" 
                        className="hidden" 
                        onChange={(e) => {
                          if (e.target.files?.length) handleSubtitleFile(e.target.files[0]);
                        }}
                      />
                    </label>
                  </>
                )}
              </div>

            </div>
          </div>
        ) : (
          /* Premium Custom Player View */
          <div className="space-y-6 animate-in zoom-in-95 duration-500">
            
            {/* Ambient Cinema Backlight Backing */}
            <div className="relative w-full">
              
              {/* Backlight effect */}
              {!document.body.classList.contains('tv-device') && (
                <div className="absolute inset-0 z-0 scale-x-[1.12] scale-y-[1.06] transition-all duration-1000 blur-[45px] md:blur-[60px] pointer-events-none">
                  <div 
                    className="absolute inset-0 opacity-70 transition-all duration-1000"
                    style={{
                      background: 'radial-gradient(circle, rgba(var(--accent, 249, 115, 22), 0.5) 0%, rgba(var(--accent, 249, 115, 22), 0.12) 50%, transparent 70%)',
                      animation: 'pulseGlow 8s ease-in-out infinite'
                    }}
                  />
                  <canvas 
                    ref={canvasRef}
                    className="absolute inset-0 w-full h-full object-cover opacity-45"
                  />
                </div>
              )}

              {/* Video Player Frame Container */}
              <div 
                ref={playerContainerRef}
                onMouseMove={handleMouseMove}
                onMouseLeave={() => { if (isPlaying) setShowControls(false); }}
                className="relative z-10 aspect-video w-full bg-black rounded-2xl lg:rounded-[2rem] overflow-hidden shadow-2xl border border-white/5"
              >
                
                <div 
                  className={`relative w-full h-full group bg-black select-none overflow-hidden rounded-2xl ${isPlaying ? 'video-container-playing' : ''} video-container-active`}
                  onClick={togglePlay}
                >
                  
                  {/* Backdrop Glow inside player */}
                  <div ref={ambientGlowRef} className="player-glow-backdrop" />

                  {/* HTML5 video element */}
                  <video 
                    ref={videoRef} 
                    className="w-full h-full object-contain cursor-pointer"
                    playsInline 
                    webkit-playsinline="true"
                    crossOrigin="anonymous"
                    autoPlay
                    muted={isMuted}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onTimeUpdate={handleTimeUpdate}
                    onDurationChange={handleDurationChange}
                    onProgress={handleProgress}
                    loop
                  >
                    {subtitleUrl && isSubtitlesOn && (
                      <track 
                        kind="subtitles" 
                        src={subtitleUrl} 
                        label="Local Subtitle" 
                        default 
                      />
                    )}
                  </video>

                  {/* Muted/Paused overlays */}
                  {!isPlaying && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 cursor-pointer z-10">
                      <div className="bg-black/60 hover:bg-black/85 p-6 rounded-full border border-white/10 transition-all transform hover:scale-110 active:scale-95 shadow-2xl">
                        <Play size={44} className="text-white fill-white ml-1" />
                      </div>
                    </div>
                  )}

                  {/* Settings Panels Overlay */}
                  {showSettings && showControls && (
                    <div 
                      className="absolute bottom-28 right-6 w-60 bg-[#0c0c0e]/95 backdrop-blur-2xl border border-white/10 rounded-2xl p-4 z-30 shadow-[0_20px_50px_rgba(0,0,0,0.85)] flex flex-col gap-3 text-xs transition-all duration-300 animate-in fade-in slide-in-from-bottom-2"
                      onClick={(e) => e.stopPropagation()} // Prevent closing player
                    >
                      {settingsPage === 'main' && (
                        <>
                          <div className="text-gray-400 font-bold uppercase tracking-wider text-[9px] mb-0.5 pb-2 border-b border-white/5">Player Settings</div>
                          
                          <button 
                            onClick={() => setSettingsPage('subtitles')}
                            className="flex items-center justify-between py-2 px-2.5 rounded-xl hover:bg-white/5 text-white/80 hover:text-white transition-all text-left"
                          >
                            <span className="font-semibold">Subtitles</span>
                            <span className="text-gray-400 text-[10px] uppercase">
                              {subtitleUrl ? (isSubtitlesOn ? 'On' : 'Off') : 'None Loaded'} ›
                            </span>
                          </button>

                          <button 
                            onClick={() => setSettingsPage('speed')}
                            className="flex items-center justify-between py-2 px-2.5 rounded-xl hover:bg-white/5 text-white/80 hover:text-white transition-all text-left"
                          >
                            <span className="font-semibold">Playback Speed</span>
                            <span className="text-gray-400 text-[10px]">{playbackSpeed === 1 ? 'Normal' : `${playbackSpeed}x`} ›</span>
                          </button>
                        </>
                      )}

                      {settingsPage === 'subtitles' && (
                        <>
                          <button 
                            onClick={() => setSettingsPage('main')}
                            className="text-left font-bold uppercase tracking-wider text-[9px] text-gray-400 hover:text-white mb-1"
                          >
                            ‹ Back to Settings
                          </button>
                          
                          {subtitleUrl ? (
                            <div className="flex flex-col gap-1">
                              <button 
                                onClick={() => { setIsSubtitlesOn(true); setSettingsPage('main'); }}
                                className={`text-left px-3 py-2 rounded-xl transition-all border ${isSubtitlesOn ? 'border-orange-500 bg-orange-500/10 text-orange-400 font-bold' : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'}`}
                              >
                                Enabled
                              </button>
                              <button 
                                onClick={() => { setIsSubtitlesOn(false); setSettingsPage('main'); }}
                                className={`text-left px-3 py-2 rounded-xl transition-all border ${!isSubtitlesOn ? 'border-orange-500 bg-orange-500/10 text-orange-400 font-bold' : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'}`}
                              >
                                Disabled
                              </button>
                            </div>
                          ) : (
                            <div className="text-[10px] text-gray-500 leading-relaxed italic p-2 select-text">
                              No subtitles loaded. Close player and select subtitles first.
                            </div>
                          )}
                        </>
                      )}

                      {settingsPage === 'speed' && (
                        <>
                          <button 
                            onClick={() => setSettingsPage('main')}
                            className="text-left font-bold uppercase tracking-wider text-[9px] text-gray-400 hover:text-white mb-1"
                          >
                            ‹ Back to Settings
                          </button>
                          <div className="flex flex-col gap-1 max-h-40 overflow-y-auto">
                            {[0.5, 0.75, 1, 1.25, 1.5, 2].map((spd) => (
                              <button 
                                key={spd}
                                onClick={() => { 
                                  const v = videoRef.current;
                                  if (v) v.playbackRate = spd;
                                  setPlaybackSpeed(spd);
                                  setSettingsPage('main');
                                }}
                                className={`text-left px-3 py-2 rounded-xl transition-all border ${playbackSpeed === spd ? 'border-orange-500 bg-orange-500/10 text-orange-400 font-bold' : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'}`}
                              >
                                {spd === 1 ? 'Normal' : `${spd}x`}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {/* Player Controls Container */}
                  <div 
                    className={`absolute bottom-6 left-6 right-6 p-4 bg-[#0a0a0c]/70 backdrop-blur-2xl border border-white/10 rounded-2xl flex flex-col transition-all duration-300 shadow-[0_12px_40px_rgba(0,0,0,0.85)] player-controls-container z-20 ${
                      showControls ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-4 scale-95 pointer-events-none'
                    }`}
                    onClick={(e) => e.stopPropagation()} // Prevent click through to pause
                    style={{
                      borderColor: 'rgba(255, 255, 255, 0.08)',
                      boxShadow: '0 12px 40px rgba(0, 0, 0, 0.75), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
                    }}
                  >
                    {/* Seek Slider Track */}
                    <div 
                      className="relative w-full h-4 group/seek flex items-center cursor-pointer mb-3 select-none"
                      onMouseMove={handleTimelineMouseMove}
                      onMouseLeave={handleTimelineMouseLeave}
                    >
                      <div className="absolute left-0 right-0 h-[3px] group-hover/seek:bg-white/15 group-hover/seek:h-[5px] bg-white/10 rounded-full transition-all duration-200" />
                      
                      <div 
                        className="absolute top-1/2 -translate-y-1/2 left-0 h-[3px] group-hover/seek:h-[5px] bg-white/20 rounded-full pointer-events-none transition-all duration-200" 
                        style={{ width: `${bufferedPct}%` }}
                      />
                      
                      <div 
                        className="absolute top-1/2 -translate-y-1/2 left-0 h-[3px] group-hover/seek:h-[5px] rounded-full pointer-events-none transition-all duration-200" 
                        style={{ 
                          width: `${(currentTime / (duration || 1)) * 100}%`,
                          backgroundColor: 'var(--accent-hex, #f97316)',
                          boxShadow: '0 0 12px var(--accent-hex, #f97316)'
                        }}
                      />
                      
                      <input 
                        type="range"
                        min={0}
                        max={duration || 100}
                        step={0.1}
                        value={currentTime}
                        onChange={(e) => handleSeek(parseFloat(e.target.value))}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                      />
                      
                      <div 
                        className="absolute w-3.5 h-3.5 rounded-full -ml-1.75 opacity-0 group-hover/seek:opacity-100 scale-75 group-hover/seek:scale-100 transition-all duration-200 pointer-events-none shadow-lg z-30"
                        style={{ 
                          left: `${(currentTime / (duration || 1)) * 100}%`,
                          backgroundColor: '#ffffff',
                          border: '2.5px solid var(--accent-hex, #f97316)',
                          boxShadow: '0 0 12px var(--accent-hex, #f97316)'
                        }}
                      />

                      {hoverTime !== null && (
                        <div 
                          className="absolute bottom-7 -translate-x-1/2 bg-[#0c0c0e]/95 backdrop-blur-md border border-[var(--accent-hex,#f97316)]/35 px-3 py-1 rounded-full text-[10px] font-bold text-[var(--accent-hex,#f97316)] pointer-events-none shadow-[0_4px_12px_rgba(0,0,0,0.5)] z-30"
                          style={{ left: `${hoverX}px` }}
                        >
                          {formatTime(hoverTime)}
                        </div>
                      )}
                    </div>

                    {/* Controls Row */}
                    <div className="flex items-center justify-between">
                      
                      {/* Left: Play/Pause/Volume/Time */}
                      <div className="flex items-center gap-5">
                        <button 
                          onClick={togglePlay} 
                          className="text-white hover:text-[var(--accent-hex,#f97316)] hover:scale-110 active:scale-95 transition-all duration-200"
                        >
                          {isPlaying ? <Pause size={18} className="fill-current stroke-none" /> : <Play size={18} className="fill-current stroke-none ml-0.5" />}
                        </button>

                        <div className="flex items-center gap-2 group/volume">
                          <button 
                            onClick={toggleMute} 
                            className="text-white hover:text-[var(--accent-hex,#f97316)] hover:scale-110 active:scale-95 transition-all duration-200"
                          >
                            {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
                          </button>
                          <div className="w-0 group-hover/volume:w-20 transition-all duration-300 overflow-hidden flex items-center h-5">
                            <input 
                              type="range"
                              min={0}
                              max={1}
                              step={0.05}
                              value={isMuted ? 0 : volume}
                              onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                              className="w-16 h-1 rounded-full appearance-none cursor-pointer timeline-input-range"
                              style={{
                                background: 'linear-gradient(to right, var(--accent-hex, #f97316) ' + (isMuted ? 0 : volume * 100) + '%, rgba(255, 255, 255, 0.2) ' + (isMuted ? 0 : volume * 100) + '%)'
                              }}
                            />
                          </div>
                        </div>

                        <div className="text-gray-300 text-[10px] font-bold tracking-wide select-none tabular-nums flex items-center">
                          <span>{formatTime(currentTime)}</span>
                          <span className="text-white/20 mx-1.5">/</span>
                          <span className="text-gray-400">{formatTime(duration)}</span>
                        </div>
                      </div>

                      {/* Middle: Video File Name Badge */}
                      <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/5 text-[9px] font-bold text-gray-400 uppercase tracking-widest max-w-sm truncate select-none">
                        <HardDrive size={10} className="text-orange-400" />
                        <span className="truncate">{videoName}</span>
                      </div>

                      {/* Right: PiP/Settings/Fullscreen */}
                      <div className="flex items-center gap-5">
                        <button 
                          onClick={togglePiP}
                          className="text-white/80 hover:text-[var(--accent-hex,#f97316)] hover:scale-110 active:scale-95 transition-all duration-200"
                          title="Picture in Picture"
                        >
                          <PictureInPicture size={18} />
                        </button>

                        <button 
                          onClick={() => { 
                            setSettingsPage('main');
                            setShowSettings(!showSettings);
                          }}
                          className={`text-white/80 hover:text-[var(--accent-hex,#f97316)] hover:scale-110 active:scale-95 transition-all duration-200 ${showSettings ? 'rotate-45 text-[var(--accent-hex,#f97316)]' : ''}`}
                          title="Settings"
                        >
                          <Settings size={18} />
                        </button>

                        <button 
                          onClick={toggleFullscreen}
                          className="text-white/80 hover:text-[var(--accent-hex,#f97316)] hover:scale-110 active:scale-95 transition-all duration-200"
                          title="Fullscreen"
                        >
                          <Maximize size={18} />
                        </button>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </div>

            {/* Under-player details */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-3xl bg-white/5 border border-white/8">
              <div className="space-y-1">
                <span className="text-[9px] text-gray-500 font-black uppercase tracking-wider">Now Playing Offline</span>
                <h3 className="text-white font-black text-sm uppercase truncate max-w-lg">{videoName}</h3>
              </div>
              {subtitleName && (
                <div className="flex items-center gap-2 bg-cyan-500/10 border border-cyan-500/15 px-3 py-1.5 rounded-xl text-cyan-400 text-xs font-semibold self-start md:self-auto">
                  <FileText size={12} />
                  <span className="truncate max-w-[200px]">{subtitleName}</span>
                </div>
              )}
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
