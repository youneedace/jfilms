import { Play, Star, Info, Video } from 'lucide-react';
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

  const handleInfo = (e) => {
    if (e) e.stopPropagation();
    if (onInfo) onInfo(movie);
  };

  return (
    <div
      onClick={handleInfo}
      className="group relative flex flex-col w-full cursor-pointer select-none"
    >
      {/* Poster Card Shell with Slide-Up Detail Overlay */}
      <div className="poster-card relative aspect-[2/3] w-full overflow-hidden rounded-2xl">
        <img
          src={movie.poster || 'https://placehold.co/300x450/1a1a1a/666?text=No+Image'}
          alt={movie.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
          decoding="async"
        />

        {/* Floating Badges */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1 z-20 group-hover:opacity-0 transition-opacity duration-300">
          {!isUpcoming && movie.rating > 0 && (
            <div className="bg-black/75 backdrop-blur-md px-1.5 py-0.5 rounded-md flex items-center gap-0.5 border border-white/5 shadow-md">
              <Star className="text-[#f5c518] fill-[#f5c518]" size={10} />
              <span className="text-[#f5c518] text-[9.5px] font-black">{movie.rating}</span>
            </div>
          )}
          {isUpcoming && (
            <div className="bg-[#f5c518] px-1.5 py-0.5 rounded-md shadow-md">
              <span className="text-black text-[9px] font-black uppercase tracking-tighter">SOON</span>
            </div>
          )}
        </div>

        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-20 group-hover:opacity-0 transition-opacity duration-300">
          {movie.year && (
            <div className="bg-black/75 backdrop-blur-md px-1.5 py-0.5 rounded-md text-[9px] font-bold text-white/90 border border-white/5 shadow-md">
              {movie.year}
            </div>
          )}
          {movie.isCam && (
            <div className="bg-black/75 backdrop-blur-md p-1 rounded-md flex items-center justify-center border border-white/5 shadow-md">
              <Video className="text-[#f5c518] fill-[#f5c518]" size={10} />
            </div>
          )}
        </div>

        {/* Progress Bar */}
        {progressPercent > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/60 z-20 group-hover:opacity-0 transition-opacity duration-300">
            <div 
              className="h-full bg-[#f5c518] shadow-[0_0_8px_rgba(245,197,24,0.6)]" 
              style={{ width: `${progressPercent}%` }} 
            />
          </div>
        )}

        {/* Slide-Up Hover Glass Overlay */}
        <div className="poster-overlay">
          <div className="flex flex-col gap-1 text-left w-full">
            <h4 className="text-white font-black text-xs uppercase tracking-wide line-clamp-2 leading-snug">
              {movie.title}
            </h4>
            <div className="flex flex-wrap gap-1 items-center mt-1">
              <span className="text-[8px] font-extrabold bg-white/10 border border-white/5 px-1 py-0.5 rounded text-white/80 uppercase tracking-widest">
                {movie.type === 'tv' ? 'Series' : 'Movie'}
              </span>
              {movie.year && (
                <span className="text-[8px] font-bold bg-white/10 border border-white/5 px-1 py-0.5 rounded text-white/80">
                  {movie.year}
                </span>
              )}
              {!isUpcoming && movie.rating > 0 && (
                <span className="text-[8px] font-extrabold bg-[#f5c518]/10 border border-[#f5c518]/25 px-1.5 py-0.5 rounded text-[#f5c518] flex items-center gap-0.5">
                  <Star className="text-[#f5c518] fill-[#f5c518]" size={8} />
                  {movie.rating}
                </span>
              )}
            </div>
          </div>

          <p className="text-[9px] text-white/60 leading-relaxed line-clamp-3 my-2 text-left w-full select-none">
            {movie.overview || "No description available for this title."}
          </p>

          <div className="flex flex-col gap-1 w-full mt-auto">
            {!isUpcoming ? (
              <button
                onClick={handleWatch}
                className="w-full py-1.5 bg-[#f5c518] hover:bg-[#f5c518]/95 active:scale-[0.97] text-black font-black uppercase tracking-widest text-[8px] rounded-md flex items-center justify-center gap-1 transition-all shadow-[0_2px_8px_rgba(245,197,24,0.2)]"
              >
                <Play className="text-black fill-black" size={9} />
                Watch Now
              </button>
            ) : (
              <div className="w-full py-1.5 bg-[#f5c518]/15 border border-[#f5c518]/25 text-[#f5c518] font-black uppercase tracking-widest text-[8px] rounded-md flex items-center justify-center gap-1">
                Coming Soon
              </div>
            )}
            <button
              onClick={handleInfo}
              className="w-full py-1.5 bg-white/5 hover:bg-white/10 active:scale-[0.97] border border-white/10 text-white font-bold text-[8px] rounded-md flex items-center justify-center gap-1 transition-all"
            >
              <Info size={9} />
              More Details
            </button>
          </div>
        </div>
      </div>

      {/* Card Info Footer */}
      <div className="mt-3 text-left">
        <h3 className="text-white font-bold text-sm truncate group-hover:text-white/80 transition-colors uppercase tracking-tight">{movie.title}</h3>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-white/40 text-xs font-semibold uppercase tracking-wider">{movie.type === 'tv' ? 'Series' : 'Movie'}</span>
          <div className="w-1 h-1 rounded-full bg-white/20" />
          <span className="text-white/40 text-xs font-semibold">{movie.year || 'N/A'}</span>
        </div>
      </div>
    </div>
  );
}

export default MovieCard;
