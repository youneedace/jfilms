import { Play, Star, Info } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

function MovieCard({ movie, onInfo }) {
  const navigate = useNavigate();
  const watchPath = movie.type === 'tv'
    ? `/watch/tv/${movie.id}`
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
      className="group relative overflow-hidden rounded-lg cursor-pointer transition-transform duration-300 hover:scale-[1.03] hover:shadow-2xl hover:shadow-black/60"
      onClick={handleInfo}
    >
      <img
        src={movie.poster || 'https://placehold.co/300x450/1a1a1a/666?text=No+Image'}
        alt={movie.title}
        className="w-full h-[280px] object-cover"
      />

      {movie.year && (
        <span className="absolute top-2 left-2 bg-primary text-white text-xs font-bold px-2 py-0.5 rounded">
          {movie.year}
        </span>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-3">
        <h3 className="text-white font-bold text-sm mb-1 line-clamp-2">{movie.title}</h3>
        <div className="flex items-center space-x-2 mb-2">
          <Star className="text-yellow-400 fill-yellow-400" size={13} />
          <span className="text-yellow-400 text-xs font-semibold">{movie.rating}</span>
          <span className="text-gray-400 text-xs uppercase">{movie.type}</span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleWatch}
            className="flex-1 flex items-center justify-center gap-1 bg-primary hover:bg-teal-600 text-white text-xs font-semibold py-1.5 rounded-md transition"
          >
            <Play size={12} className="fill-white" /> Watch
          </button>
          <button
            onClick={e => { e.stopPropagation(); handleInfo(); }}
            className="flex items-center justify-center gap-1 bg-gray-700/80 hover:bg-gray-600 text-white text-xs font-semibold px-2.5 py-1.5 rounded-md transition"
          >
            <Info size={12} /> Info
          </button>
        </div>
      </div>
    </div>
  );
}

export default MovieCard;
