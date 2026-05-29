import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Play, Star, Calendar, Globe, Video } from 'lucide-react';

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
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8 animate-in fade-in duration-300" onClick={onClose}>
      <div className="absolute inset-0 bg-black/90 backdrop-blur-md" />
      <div
        className="relative bg-[#0a0a0a] rounded-[2.5rem] overflow-hidden max-w-4xl w-full shadow-2xl border border-white/5 max-h-[90vh] flex flex-col md:flex-row animate-in zoom-in-95 duration-300"
        onClick={e => e.stopPropagation()}
      >
        {/* Close */}
        <button onClick={onClose}
          className="absolute top-6 right-6 z-20 bg-white/5 hover:bg-white/10 text-white p-2.5 rounded-full transition-all border border-white/10 backdrop-blur-md">
          <X size={20} />
        </button>

        {/* Poster Column */}
        <div className="w-full md:w-80 flex-shrink-0 relative hidden md:block">
          <img src={movie.poster} alt={movie.title}
            className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#0a0a0a]" />
        </div>

        {/* Content Column */}
        <div className="flex-1 p-8 md:p-12 overflow-y-auto flex flex-col">
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <span className="bg-primary/10 text-primary text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border border-primary/20">
                   {movie.type === 'tv' ? 'TV Show' : 'Movie'}
                </span>
                {info?.country && (
                  <span className="text-gray-500 text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5">
                    <Globe size={12} /> {info.country}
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
                    <span>{info?.rating || movie.rating} IMDB</span>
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
          </div>

          <div className="mt-auto pt-12 flex flex-wrap gap-4">
            <button onClick={handleWatch}
              className="flex-1 min-w-[180px] flex items-center justify-center gap-3 bg-primary hover:bg-teal-600 text-white font-black uppercase tracking-widest py-5 rounded-full transition-all transform hover:scale-105 shadow-xl shadow-primary/20">
              <Play size={20} className="fill-white" /> Watch Now
            </button>
            <a href={trailerUrl} target="_blank" rel="noopener noreferrer"
              className="flex items-center justify-center gap-3 bg-white/5 hover:bg-white/10 text-white font-black uppercase tracking-widest px-8 py-5 rounded-full transition-all border border-white/10 backdrop-blur-md">
              <Video size={20} /> Trailer
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MovieModal;
