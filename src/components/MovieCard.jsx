import { Play, Star, Info, Zap } from 'lucide-react';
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

  return (
    <div
      className="group relative cursor-pointer"
      onClick={handleInfo}
    >
      {/* Poster Container */}
      <div className="relative aspect-[2/3] overflow-hidden rounded-2xl bg-[#1a1a1a]">
        <img
          src={movie.poster || 'https://placehold.co/300x450/1a1a1a/666?text=No+Image'}
          alt={movie.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        
        {/* Hover Overlay */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3">
          {!isUpcoming && (
            <button
              onClick={handleWatch}
              className="w-12 h-12 bg-white text-black rounded-full flex items-center justify-center hover:scale-110 transition-transform shadow-xl shadow-white/20"
            >
              <Play size={20} className="fill-black stroke-black text-black translate-x-0.5" />
            </button>
          )}
          {isUpcoming && (
            <div className="bg-white/10 backdrop-blur-md px-4 py-2 rounded-full text-white text-xs font-bold uppercase tracking-widest border border-white/20">
              Coming Soon
            </div>
          )}
        </div>

        {/* Rating Badge */}
        {!isUpcoming && movie.rating > 0 && (
          <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-md px-2 py-1 rounded-lg flex items-center gap-1 border border-white/10">
            <Star className="text-yellow-400 fill-yellow-400" size={10} />
            <span className="text-white text-[10px] font-bold">{movie.rating}</span>
          </div>
        )}

        {/* Coming Soon Badge */}
        {isUpcoming && (
          <div className="absolute top-3 right-3 bg-yellow-400/90 backdrop-blur-md px-2 py-1 rounded-lg border border-yellow-400/20 shadow-lg">
            <span className="text-black text-[10px] font-black uppercase tracking-tighter">SOON</span>
          </div>
        )}

        {/* Year/Type Badge */}
        {movie.year && (
          <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md px-2 py-1 rounded-lg text-[10px] font-bold text-white border border-white/10 shadow-lg">
            {movie.year}
          </div>
        )}

        {/* Progress Bar */}
        {progressPercent > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-black/40 backdrop-blur-sm">
            <div 
              className="h-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.6)] transition-all duration-1000" 
              style={{ width: `${progressPercent}%` }} 
            />
          </div>
        )}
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
