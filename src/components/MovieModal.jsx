import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Play, Star, Calendar, Globe } from 'lucide-react';

function YoutubeIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
    </svg>
  );
}

function MovieModal({ movie, onClose }) {
  const navigate = useNavigate();
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!movie) return;
    setLoading(true);
    fetch(`/api/info/${movie.type}/${movie.id}`)
      .then(r => r.json())
      .then(d => { if (d.success) setInfo(d); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [movie]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  if (!movie) return null;

  const watchPath = movie.type === 'tv' ? `/watch/tv/${movie.id}` : `/watch/movie/${movie.id}`;
  const trailerUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${movie.title} ${movie.year || ''} official trailer`)}`;

  const handleWatch = () => {
    navigate(watchPath, { state: { title: movie.title, year: movie.year, rating: movie.rating, poster: movie.poster } });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
      <div
        className="relative bg-gray-900 rounded-2xl overflow-hidden max-w-2xl w-full shadow-2xl border border-gray-700 max-h-[90vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Close */}
        <button onClick={onClose}
          className="absolute top-3 right-3 z-10 bg-black/60 hover:bg-black text-white p-1.5 rounded-full transition">
          <X size={18} />
        </button>

        {/* Backdrop image */}
        <div className="relative h-48 flex-shrink-0 overflow-hidden bg-gray-800">
          <img src={movie.poster} alt={movie.title}
            className="w-full h-full object-cover object-top opacity-50 blur-[2px] scale-110" />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/60 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 flex items-end gap-4 p-4">
            <img src={movie.poster} alt={movie.title}
              className="w-24 rounded-lg shadow-xl border border-gray-700 flex-shrink-0 -mb-8" />
            <div className="pb-1">
              <h2 className="text-white font-bold text-xl leading-tight">{movie.title}</h2>
              <div className="flex items-center gap-3 mt-1 flex-wrap">
                {(info?.year || movie.year) && (
                  <span className="flex items-center gap-1 text-gray-300 text-xs">
                    <Calendar size={11} /> {info?.year || movie.year}
                  </span>
                )}
                {(info?.rating || movie.rating) && parseFloat(info?.rating || movie.rating) > 0 && (
                  <span className="flex items-center gap-1 text-yellow-400 text-xs font-semibold">
                    <Star size={11} className="fill-yellow-400" /> {info?.rating || movie.rating}
                  </span>
                )}
                <span className={`text-xs px-2 py-0.5 rounded font-semibold ${movie.type === 'tv' ? 'bg-blue-600/30 text-blue-300' : 'bg-primary/30 text-primary'}`}>
                  {movie.type === 'tv' ? 'TV Show' : 'Movie'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 pt-10 overflow-y-auto flex-1">
          {loading ? (
            <div className="space-y-2 animate-pulse">
              <div className="h-3 bg-gray-800 rounded w-full" />
              <div className="h-3 bg-gray-800 rounded w-5/6" />
              <div className="h-3 bg-gray-800 rounded w-4/6" />
            </div>
          ) : info?.description ? (
            <p className="text-gray-300 text-sm leading-relaxed">{info.description}</p>
          ) : (
            <p className="text-gray-600 text-sm italic">No description available.</p>
          )}

          {info?.country && (
            <p className="flex items-center gap-1.5 text-gray-500 text-xs mt-3">
              <Globe size={11} /> {info.country}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3 p-4 border-t border-gray-800 flex-shrink-0">
          <button onClick={handleWatch}
            className="flex-1 flex items-center justify-center gap-2 bg-primary hover:bg-teal-600 text-white font-semibold py-2.5 rounded-xl transition text-sm">
            <Play size={16} className="fill-white" /> Watch Now
          </button>
          <a href={trailerUrl} target="_blank" rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-semibold px-4 py-2.5 rounded-xl transition text-sm">
            <YoutubeIcon size={16} /> Trailer
          </a>
        </div>
      </div>
    </div>
  );
}

export default MovieModal;
