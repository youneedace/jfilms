import { useState } from 'react';
import { Play, Star, Info, Zap, Video, Film } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function MovieCard({ movie, onInfo, isUpcoming = false }) {
  const navigate = useNavigate();
  const { watchHistory } = useAuth();
  
  // Find progress for this movie/show
  const history = watchHistory.find(h => h.content_id === String(movie.id) && h.content_type === movie.type);
  const progressPercent = history ? Math.min((history.progress / history.duration) * 100, 100) : 0;

  const watchPath = movie.type === 'tv'
    ? (history && history.season && history.episode 
        ? `/watch/tv/${movie.id}/${history.season}/${history.episode}`
        : `/watch/tv/${movie.id}/1/1`)
    : `/watch/movie/${movie.id}`;

  const handleWatch = (e) => {
    e.stopPropagation();
    if (isUpcoming) return;
    navigate(watchPath, { state: { title: movie.title, year: movie.year, rating: movie.rating, poster: movie.poster } });
  };

  const handleInfo = () => {
    if (onInfo) onInfo(movie);
  };

  const [isFlipped, setIsFlipped] = useState(false);

  const handleCardClick = (e) => {
    setIsFlipped(!isFlipped);
  };

  return (
    <div
      className="group relative transition-transform duration-300 hover:scale-[1.03] z-10 hover:z-30 cursor-default select-none"
      onMouseLeave={() => setIsFlipped(false)}
    >
      {/* 3D Flip Poster Container */}
      <div className={`relative aspect-[2/3] w-full flip-card ${isFlipped ? 'is-flipped' : ''}`}>
        <div className="flip-card-inner">
          {/* Front Side */}
          <div 
            className="flip-card-front overflow-hidden bg-[#1a1a1a] border border-white/5 group-hover:border-white/20 transition-all duration-300 shadow-md group-hover:shadow-[0_12px_24px_rgba(0,0,0,0.5)]" 
            onClick={() => setIsFlipped(true)}
            style={{ 
              pointerEvents: isFlipped ? 'none' : 'auto', 
              zIndex: isFlipped ? 0 : 10,
              cursor: 'pointer'
            }}
          >
            <img
              src={movie.poster || 'https://placehold.co/300x450/1a1a1a/666?text=No+Image'}
              alt={movie.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
            />
            
            {/* Dynamic Light Sweep Reflection Effect */}
            <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/10 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out pointer-events-none z-0" />

            {/* Rating Badge */}
            {!isUpcoming && movie.rating > 0 && (
              <div className="absolute top-3 right-3 bg-black/85 px-2 py-1 rounded-lg flex items-center gap-1 border border-white/10">
                <Star className="text-yellow-400 fill-yellow-400" size={10} />
                <span className="text-white text-[10px] font-bold">{movie.rating}</span>
              </div>
            )}

            {/* Coming Soon Badge */}
            {isUpcoming && (
              <div className="absolute top-3 right-3 bg-yellow-400 px-2 py-1 rounded-lg border border-yellow-400/20 shadow-lg">
                <span className="text-black text-[10px] font-black uppercase tracking-tighter">SOON</span>
              </div>
            )}

            {/* Badges Container */}
            <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10">
              {movie.year && (
                <div className="bg-black/85 px-2 py-1 rounded-lg text-[10px] font-bold text-white border border-white/10 shadow-lg">
                  {movie.year}
                </div>
              )}
              {movie.isCam && (
                <div className="bg-black/85 p-1.5 rounded-lg flex items-center justify-center border border-white/10 shadow-lg">
                  <Video className="text-yellow-400 fill-yellow-400" size={12} />
                </div>
              )}
            </div>

            {/* Progress Bar */}
            {progressPercent > 0 && (
              <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-black/70">
                <div 
                  className="h-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.6)] transition-all duration-1000" 
                  style={{ width: `${progressPercent}%` }} 
                />
              </div>
            )}
          </div>

          {/* Back Side */}
          <div 
            className="flip-card-back overflow-hidden bg-gradient-to-b from-[#141416] to-[#0c0c0e] border border-white/10 p-3 flex flex-col justify-between shadow-md group-hover:shadow-[0_12px_24px_rgba(0,0,0,0.5)] select-none cursor-default"
            onClick={() => setIsFlipped(false)}
            style={{ 
              pointerEvents: isFlipped ? 'auto' : 'none', 
              zIndex: isFlipped ? 10 : 0
            }}
          >
            {/* Header Content */}
            <div className="flex flex-col gap-1.5">
              <h4 className="text-white font-bold text-xs uppercase tracking-wide line-clamp-2 leading-snug">
                {movie.title}
              </h4>
              <div className="flex flex-wrap gap-1 items-center">
                <span className="text-[9px] font-semibold bg-white/10 border border-white/5 px-1.5 py-0.5 rounded text-white uppercase tracking-wider">
                  {movie.type === 'tv' ? 'TV Show' : 'Movie'}
                </span>
                {movie.year && (
                  <span className="text-[9px] font-semibold bg-white/10 border border-white/5 px-1.5 py-0.5 rounded text-white">
                    {movie.year}
                  </span>
                )}
                {!isUpcoming && movie.rating > 0 && (
                  <span className="text-[9px] font-bold bg-white/10 border border-white/5 px-1.5 py-0.5 rounded text-yellow-400 flex items-center gap-0.5">
                    <Star className="text-yellow-400 fill-yellow-400" size={8} />
                    {movie.rating}
                  </span>
                )}
              </div>
            </div>

            {/* Overview / Description */}
            <p className="text-[10px] text-gray-400 leading-relaxed line-clamp-4 overflow-hidden my-2 flex-grow">
              {movie.overview || "No description available for this title."}
            </p>

            {/* Actions Stack */}
            <div className="flex flex-col gap-1.5 mt-auto">
              {!isUpcoming ? (
                <button
                  onClick={handleWatch}
                  className="w-full py-1.5 bg-white hover:bg-white/90 active:scale-[0.98] text-black font-bold text-[10px] rounded-lg flex items-center justify-center gap-1 transition-all duration-200"
                >
                  <Play className="text-black fill-black" size={10} />
                  Watch Now
                </button>
              ) : (
                <div className="w-full py-1.5 bg-yellow-400/20 border border-yellow-400/30 text-yellow-400 font-bold text-[10px] rounded-lg flex items-center justify-center gap-1">
                  Coming Soon
                </div>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleInfo();
                }}
                className="w-full py-1.5 bg-white/10 hover:bg-white/15 active:scale-[0.98] border border-white/10 text-white font-medium text-[9px] rounded-lg flex items-center justify-center gap-1 transition-all duration-200"
              >
                <Info size={10} />
                More Info
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="mt-3">
        <h3 className="text-white font-bold text-sm truncate group-hover:text-white/80 transition-colors">{movie.title}</h3>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-gray-500 text-xs">{movie.type === 'tv' ? 'TV Show' : 'Movie'}</span>
          <div className="w-1 h-1 rounded-full bg-gray-700" />
          <span className="text-gray-500 text-xs line-clamp-1">{movie.year || 'N/A'}</span>
        </div>
      </div>
    </div>
  );
}

export default MovieCard;
