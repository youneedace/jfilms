import { Play, Star, Info, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function MovieCard({ movie, onInfo }) {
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
          <button
            onClick={handleWatch}
            className="w-12 h-12 bg-primary rounded-full flex items-center justify-center text-white hover:scale-110 transition-transform shadow-xl shadow-primary/20"
          >
            <Play size={20} className="fill-white translate-x-0.5" />
          </button>
        </div>

        {/* Rating Badge */}
        {movie.rating > 0 && (
          <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-md px-2 py-1 rounded-lg flex items-center gap-1 border border-white/10">
            <Star className="text-yellow-400 fill-yellow-400" size={10} />
            <span className="text-white text-[10px] font-bold">{movie.rating}</span>
          </div>
        )}

        {/* Year/Type Badge */}
        {movie.year && (
          <div className="absolute top-3 left-3 bg-primary px-2 py-1 rounded-lg text-[10px] font-bold text-white shadow-lg shadow-primary/20">
            {movie.year}
          </div>
        )}

        {/* Progress Bar */}
        {progressPercent > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-black/40 backdrop-blur-sm">
            <div 
              className="h-full bg-primary shadow-[0_0_10px_rgba(45,212,191,0.6)] transition-all duration-1000" 
              style={{ width: `${progressPercent}%` }} 
            />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="mt-3">
        <h3 className="text-white font-bold text-sm truncate group-hover:text-primary transition-colors">{movie.title}</h3>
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
