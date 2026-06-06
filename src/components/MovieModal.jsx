import { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { X, Play, Star, Calendar, Video, Heart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractColorPalette, applyMovieTheme, restoreGlobalTheme } from '../utils/themeMatcher';

function MovieModal({ movie, onClose }) {
  const navigate = useNavigate();
  const { user, getToken } = useAuth();
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [showTrailer, setShowTrailer] = useState(false);
  const [showComingSoonPrompt, setShowComingSoonPrompt] = useState(false);
  
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const audioCtxRef = useRef(null);
  const oscillatorsRef = useRef([]);
  const gainNodeRef = useRef(null);

  useEffect(() => {
    if (!movie) return;
    setLoading(true);
    fetch(`/api/info/${movie.type}/${movie.id}`)
      .then(r => r.json())
      .then(d => { if (d.success) setInfo(d); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [movie]);

  // Check if movie is already in watchlist
  useEffect(() => {
    if (!movie || !user) return;
    const token = getToken();
    if (!token) return;
    fetch(`/api/watchlist/check/${movie.type}/${movie.id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(d => { if (d.inList !== undefined) setInWatchlist(d.inList); })
      .catch(console.error);
  }, [movie, user]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  // Movie Mood-Based Theme Matcher
  useEffect(() => {
    if (!movie) return;
    const imageUrl = movie.backdrop || movie.poster;
    if (imageUrl) {
      extractColorPalette(imageUrl).then(palette => {
        if (palette) applyMovieTheme(palette);
      });
    }
    return () => {
      restoreGlobalTheme();
    };
  }, [movie]);

  if (!movie) return null;

  const watchPath = movie.type === 'tv' ? `/watch/tv/${movie.id}` : `/watch/movie/${movie.id}`;
  const trailerUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${movie.title} ${movie.year || ''} official trailer`)}`;

  // Use isReleased from API info if available, otherwise fallback to true (allow checking)
  const isReleased = info ? info.isReleased : true;

  const handleWatch = () => {
    if (!isReleased) {
      setShowComingSoonPrompt(true);
      return;
    }
    navigate(watchPath, { state: { title: movie.title, year: movie.year, rating: movie.rating, poster: movie.poster, isReleased: true } });
    onClose();
  };

  const handleWatchlistToggle = async (e) => {
    e.stopPropagation();
    if (!user) {
      alert('Please sign in to manage your watchlist.');
      navigate('/login');
      onClose();
      return;
    }
    const token = getToken();
    if (!token) return;
    
    try {
      const res = await fetch('/api/watchlist/add', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          contentId: movie.id,
          contentType: movie.type,
          title: movie.title,
          poster: movie.poster,
          year: movie.year || info?.year || ''
        })
      });
      const data = await res.json();
      if (data.success) {
        setInWatchlist(data.added);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleAmbientAudio = () => {
    if (isAudioPlaying) {
      // Smooth fade out and close
      if (gainNodeRef.current && audioCtxRef.current) {
        const ctx = audioCtxRef.current;
        const gain = gainNodeRef.current;
        try {
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
        } catch (e) {}
        setTimeout(() => {
          try {
            oscillatorsRef.current.forEach(osc => { try { osc.stop(); } catch {} });
            ctx.close();
          } catch (e) {
            console.error(e);
          }
          audioCtxRef.current = null;
          oscillatorsRef.current = [];
          gainNodeRef.current = null;
        }, 500);
      }
      setIsAudioPlaying(false);
    } else {
      // Initialize Web Audio API synth
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioContextClass();
        audioCtxRef.current = ctx;

        // Master Gain (Low volume to keep it background ambient)
        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
        masterGain.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 1.5); // Warm fade-in over 1.5s
        gainNodeRef.current = masterGain;

        // Filter (Cut off harsh high frequencies)
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(220, ctx.currentTime);
        
        // Connect nodes
        filter.connect(masterGain);
        masterGain.connect(ctx.destination);

        // Oscillators for cinematic A-chord (A2 = 110, E3 = 164.81, A3 = 220)
        const frequencies = [110, 164.81, 220];
        const types = ['triangle', 'sawtooth', 'triangle'];
        const oscs = [];

        frequencies.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          osc.type = types[idx];
          osc.frequency.setValueAtTime(freq, ctx.currentTime);
          
          // Detune slightly for lush chorus texture
          if (idx === 1) osc.detune.setValueAtTime(-5, ctx.currentTime);
          if (idx === 2) osc.detune.setValueAtTime(5, ctx.currentTime);

          osc.connect(filter);
          osc.start();
          oscs.push(osc);
        });
        oscillatorsRef.current = oscs;

        // Slow LFO drift on filter frequency
        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.12, ctx.currentTime); // very slow LFO - 0.12Hz
        const lfoGain = ctx.createGain();
        lfoGain.gain.setValueAtTime(45, ctx.currentTime); // swing 45Hz up and down
        
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();
        oscs.push(lfo); // store to stop later

        setIsAudioPlaying(true);
      } catch (e) {
        console.error('[Web Audio API] Init Error:', e);
      }
    }
  };

  useEffect(() => {
    return () => {
      // Clean up Web Audio API oscillators and context on unmount
      if (audioCtxRef.current) {
        try {
          oscillatorsRef.current.forEach(osc => {
            try { osc.stop(); } catch {}
          });
          audioCtxRef.current.close();
        } catch (e) {
          console.error(e);
        }
      }
    };
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-[11000] flex items-center justify-center p-4 md:p-8 animate-in fade-in duration-300" onClick={onClose}>
      <div className="absolute inset-0 bg-black/90 backdrop-blur-md" />
      <div
        className="relative bg-[#0a0a0a] rounded-[2.5rem] overflow-hidden max-w-4xl w-full shadow-2xl border border-white/5 h-[85vh] max-h-[620px] flex flex-col md:flex-row animate-in zoom-in-95 duration-300"
        onClick={e => e.stopPropagation()}
      >
        {/* Ambient Theater Glow Backdrop */}
        <div className="absolute inset-0 -z-10 opacity-[0.22] blur-[110px] saturate-[2.2] pointer-events-none overflow-hidden scale-110 select-none animate-pulse" style={{ willChange: 'opacity' }}>
          <img src={movie.poster} className="w-full h-full object-cover" alt="" />
        </div>

        {/* Inline YouTube Trailer Overlay */}
        {showTrailer && info?.trailerKey ? (
          <div className="absolute inset-0 z-30 bg-[#0a0a0a] flex flex-col items-center justify-center p-4 md:p-8 animate-in fade-in duration-300">
            <button 
              onClick={() => setShowTrailer(false)}
              className="absolute top-6 right-6 z-40 bg-white/5 hover:bg-white/10 text-white p-2.5 rounded-full transition-all border border-white/10 backdrop-blur-md flex items-center justify-center font-bold"
              title="Close Trailer"
            >
              <X size={20} />
            </button>
            <div className="w-full h-full max-w-4xl aspect-video rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-black">
              <iframe
                src={`https://www.youtube.com/embed/${info.trailerKey}?autoplay=1&rel=0&modestbranding=1`}
                title={`${movie.title} Official Trailer`}
                className="w-full h-full border-none"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        ) : null}

        <style>{`
          @keyframes soundWave {
            0%, 100% { height: 4px; }
            50% { height: 16px; }
          }
          .sound-bar-1 { animation: soundWave 0.8s ease-in-out infinite 0.1s; }
          .sound-bar-2 { animation: soundWave 0.8s ease-in-out infinite 0.3s; }
          .sound-bar-3 { animation: soundWave 0.8s ease-in-out infinite 0.2s; }
        `}</style>

        <button 
          onClick={toggleAmbientAudio}
          className="absolute top-6 left-6 z-20 bg-white/5 hover:bg-white/10 text-white px-3.5 py-2.5 rounded-full transition-all border border-white/10 backdrop-blur-md flex items-center justify-center gap-2 group/sound shadow-lg active:scale-95 animate-in fade-in duration-300"
          title={isAudioPlaying ? "Mute Ambient Soundtrack" : "Play Ambient Soundtrack"}
        >
          <div className="flex items-end gap-[3px] h-4 w-4">
            <div className={`w-[2.5px] bg-white rounded-full transition-all duration-300 ${isAudioPlaying ? 'sound-bar-1' : 'h-[6px]'}`} />
            <div className={`w-[2.5px] bg-white rounded-full transition-all duration-300 ${isAudioPlaying ? 'sound-bar-2' : 'h-[12px]'}`} />
            <div className={`w-[2.5px] bg-white rounded-full transition-all duration-300 ${isAudioPlaying ? 'sound-bar-3' : 'h-[8px]'}`} />
          </div>
          <span className="text-[9px] font-black uppercase tracking-widest max-w-0 group-hover/sound:max-w-[80px] overflow-hidden transition-all duration-500 whitespace-nowrap leading-none">
            {isAudioPlaying ? 'Mute' : 'Ambient'}
          </span>
        </button>

        <button onClick={onClose}
          className="absolute top-6 right-6 z-20 bg-white/5 hover:bg-white/10 text-white p-2.5 rounded-full transition-all border border-white/10 backdrop-blur-md">
          <X size={20} />
        </button>

        <div className="w-full md:w-80 flex-shrink-0 relative hidden md:block h-full">
          <img src={movie.poster} alt={movie.title}
            className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#0a0a0a]" />
        </div>

        <div className="flex-1 p-8 md:p-12 overflow-y-auto flex flex-col h-full">
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <span className="bg-white/5 text-white/80 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border border-white/10">
                   {movie.type === 'tv' ? 'TV Show' : 'Movie'}
                </span>
                {!isReleased && (
                  <span className="bg-yellow-400/10 text-yellow-400 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border border-yellow-400/20 flex items-center gap-1.5">
                    <Calendar size={12} /> Coming Soon
                  </span>
                )}
              </div>
              <h2 className="text-4xl md:text-5xl font-black text-white leading-none tracking-tighter uppercase mb-4">{movie.title}</h2>
              <div className="flex items-center gap-6">
                {(info?.year || movie.year) && (
                  <div className="flex items-center gap-2 text-gray-400 font-bold">
                    <Calendar size={16} />
                    <span>{info?.year || movie.year}</span>
                  </div>
                )}
                {(info?.rating || movie.rating) && parseFloat(info?.rating || movie.rating) > 0 && (
                  <div className="flex items-center gap-2 text-yellow-400 font-bold bg-yellow-400/5 px-3 py-1 rounded-full border border-yellow-400/10">
                    <Star size={16} className="fill-yellow-400" />
                    <span>{info?.rating || movie.rating}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="h-px bg-white/5 w-full" />

            <div>
               <h3 className="text-gray-500 text-[10px] font-black uppercase tracking-widest mb-3">Description</h3>
               {loading ? (
                <div className="space-y-3">
                  <div className="h-4 bg-white/5 rounded-full w-full animate-pulse" />
                  <div className="h-4 bg-white/5 rounded-full w-5/6 animate-pulse" />
                  <div className="h-4 bg-white/5 rounded-full w-4/6 animate-pulse" />
                </div>
              ) : info?.description ? (
                <p className="text-gray-300 text-lg leading-relaxed font-medium">{info.description}</p>
              ) : (
                <p className="text-gray-600 italic font-medium">No description available.</p>
              )}
            </div>

            {info?.cast && info.cast.length > 0 && (
              <>
                <div className="h-px bg-white/5 w-full" />
                <div>
                  <h3 className="text-gray-500 text-[10px] font-black uppercase tracking-widest mb-4">Cast & Crew</h3>
                  <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-none snap-x snap-mandatory">
                    {info.cast.map((actor, idx) => (
                      <div key={idx} className="flex flex-col items-center text-center flex-shrink-0 w-20 snap-start group/actor">
                        <div className="w-14 h-14 rounded-full overflow-hidden bg-white/5 border border-white/10 group-hover/actor:border-white/30 transition-all duration-300 shadow-md mb-2 relative flex items-center justify-center">
                          {actor.profilePath ? (
                            <img src={actor.profilePath} alt={actor.name} className="w-full h-full object-cover group-hover/actor:scale-110 transition-transform duration-300" />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-white/5 to-white/10 flex items-center justify-center">
                              <span className="text-white/60 font-black text-xs uppercase">{actor.name.split(' ').map(n=>n[0]).slice(0,2).join('')}</span>
                            </div>
                          )}
                          <div className="absolute inset-0 border border-white/5 rounded-full" />
                        </div>
                        <span className="text-white text-[11px] font-black leading-tight w-full truncate">{actor.name}</span>
                        <span className="text-gray-500 text-[9px] font-medium leading-normal w-full truncate mt-0.5">{actor.character || 'Self'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="mt-auto pt-12 flex flex-wrap gap-4">
            <button onClick={handleWatch}
              className="flex-1 min-w-[180px] flex items-center justify-center gap-3 bg-white hover:bg-white/95 text-black font-black uppercase tracking-widest py-4 rounded-full transition-all transform hover:scale-[1.03] active:scale-95 shadow-[0_4px_20px_rgba(255,255,255,0.15)] accent-bg-glow-hover">
              <Play size={20} className="fill-black stroke-black text-black animate-pulse" /> {isReleased ? 'Watch Now' : 'Check Server'}
            </button>
            
            {info?.trailerKey ? (
              <button 
                onClick={() => setShowTrailer(true)}
                className="flex items-center justify-center gap-3 bg-white/5 hover:bg-white/10 text-white font-black uppercase tracking-widest px-8 py-4 rounded-full transition-all border border-white/10 backdrop-blur-md active:scale-95"
              >
                <Video size={20} /> Trailer
              </button>
            ) : (
              <a href={trailerUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center gap-3 bg-white/5 hover:bg-white/10 text-white font-black uppercase tracking-widest px-8 py-4 rounded-full transition-all border border-white/10 backdrop-blur-md active:scale-95">
                <Video size={20} /> Trailer
              </a>
            )}

            {user && (
              <button 
                onClick={handleWatchlistToggle}
                className={`flex items-center justify-center gap-3 font-black uppercase tracking-widest px-8 py-4 rounded-full transition-all border backdrop-blur-md active:scale-95 ${
                  inWatchlist 
                    ? 'bg-red-500/10 text-red-500 border-red-500/30 hover:bg-red-500/20' 
                    : 'bg-white/5 hover:bg-white/10 text-white border-white/10'
                }`}
                title={inWatchlist ? "Remove from Watchlist" : "Add to Watchlist"}
              >
                <Heart size={20} className={inWatchlist ? "fill-red-500 stroke-red-500 text-red-500" : ""} />
                <span>{inWatchlist ? 'Saved' : 'Save'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Coming Soon / Unreleased Content Alert Prompt */}
        {showComingSoonPrompt && (
          <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in duration-300 animate-duration-300">
            <div className="bg-[#121212]/95 border border-white/10 rounded-[2.5rem] p-8 max-w-md w-full text-center shadow-2xl relative animate-in zoom-in-95 duration-300">
              <Calendar className="text-yellow-400 mx-auto mb-6 animate-pulse" size={56} style={{ filter: 'drop-shadow(0 0 10px rgba(250,204,21,0.2))' }} />
              <h3 className="text-white text-2xl font-black uppercase tracking-tighter mb-3">Movie Not Available</h3>
              <p className="text-gray-400 text-xs font-semibold leading-relaxed mb-8 max-w-xs mx-auto">
                There is no release version of this movie yet. Once there is, we will update it.
              </p>
              <button 
                onClick={() => setShowComingSoonPrompt(false)}
                className="w-full bg-white hover:bg-gray-100 text-black font-black uppercase tracking-widest py-4 rounded-full transition-all active:scale-95 shadow-[0_4px_20px_rgba(255,255,255,0.15)] text-xs"
              >
                Okay, Got It
              </button>
            </div>
          </div>
        )}

      </div>
    </div>,
    document.body
  );
}

export default MovieModal;
