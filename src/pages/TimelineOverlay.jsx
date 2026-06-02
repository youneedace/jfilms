import { useState, useEffect } from 'react';
import { Radio, Play, Pause, RotateCcw } from 'lucide-react';

function TimelineOverlay() {
  const [title, setTitle] = useState('');
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [manualMode, setManualMode] = useState(true);
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    // Get data from URL params
    const params = new URLSearchParams(window.location.search);
    const titleParam = params.get('title');
    setTitle(titleParam ? decodeURIComponent(titleParam) : 'Movie');
    
    // Auto-increment when playing
    let interval;
    if (isPlaying && duration > 0) {
      interval = setInterval(() => {
        setCurrentTime(prev => {
          const newTime = prev + 1;
          if (newTime >= duration) {
            setIsPlaying(false);
            return duration;
          }
          return newTime;
        });
      }, 1000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying, duration]);

  const formatTime = (totalSeconds) => {
    if (!totalSeconds || isNaN(totalSeconds)) return '0:00:00';
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = Math.floor(totalSeconds % 60);
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleProgressChange = (e) => {
    const newProgress = parseFloat(e.target.value);
    setProgress(newProgress);
    if (duration > 0) {
      setCurrentTime((newProgress / 100) * duration);
    }
  };

  const handleDurationChange = () => {
    const totalSeconds = (hours * 3600) + (minutes * 60) + seconds;
    if (totalSeconds > 0) {
      setDuration(totalSeconds);
      if (progress > 0) {
        setCurrentTime((progress / 100) * totalSeconds);
      }
    }
  };

  useEffect(() => {
    handleDurationChange();
  }, [hours, minutes, seconds]);

  useEffect(() => {
    if (duration > 0) {
      setProgress((currentTime / duration) * 100);
    }
  }, [currentTime, duration]);

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  const reset = () => {
    setProgress(0);
    setCurrentTime(0);
    setIsPlaying(false);
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-8">
      <div className="bg-black rounded-2xl p-8 shadow-2xl w-full max-w-2xl border border-white/20">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Radio className="text-white animate-pulse" size={32} />
            <h1 className="text-white font-black text-2xl uppercase tracking-tight">Live Timeline</h1>
          </div>
          <button
            onClick={() => setManualMode(!manualMode)}
            className="px-4 py-2 rounded-lg font-bold text-sm transition bg-white/10 text-white hover:bg-white/20 border border-white/20"
          >
            {manualMode ? 'Manual Mode' : 'Auto Mode'}
          </button>
        </div>
        
        <div className="bg-white/5 rounded-xl p-6 border border-white/10">
          <h2 className="text-white font-bold text-xl mb-4 truncate">{title}</h2>
          
          {manualMode && (
            <div className="mb-4 p-4 bg-white/5 rounded-lg border border-white/10">
              <label className="text-white text-sm font-bold block mb-3">Duration</label>
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="text-gray-400 text-xs block mb-1">Hours</label>
                  <input
                    type="number"
                    value={hours}
                    onChange={(e) => setHours(parseInt(e.target.value) || 0)}
                    className="w-full bg-black border border-white/20 text-white px-3 py-2 rounded-lg font-bold"
                    placeholder="0"
                    min="0"
                  />
                </div>
                <div className="flex-1">
                  <label className="text-gray-400 text-xs block mb-1">Minutes</label>
                  <input
                    type="number"
                    value={minutes}
                    onChange={(e) => setMinutes(parseInt(e.target.value) || 0)}
                    className="w-full bg-black border border-white/20 text-white px-3 py-2 rounded-lg font-bold"
                    placeholder="0"
                    min="0"
                    max="59"
                  />
                </div>
                <div className="flex-1">
                  <label className="text-gray-400 text-xs block mb-1">Seconds</label>
                  <input
                    type="number"
                    value={seconds}
                    onChange={(e) => setSeconds(parseInt(e.target.value) || 0)}
                    className="w-full bg-black border border-white/20 text-white px-3 py-2 rounded-lg font-bold"
                    placeholder="0"
                    min="0"
                    max="59"
                  />
                </div>
              </div>
            </div>
          )}
          
          <div className="flex items-center justify-between mb-3">
            <span className="text-white font-black text-4xl">
              {Math.round(progress)}%
            </span>
            <div className="text-right">
              <div className="text-white font-mono text-xl font-bold">{formatTime(currentTime)}</div>
              <div className="text-gray-400 font-mono text-sm">/ {formatTime(duration)}</div>
            </div>
          </div>
          
          <div className="w-full bg-white/20 rounded-full h-4 mb-4">
            <div 
              className="bg-white h-4 rounded-full transition-all duration-100 shadow-lg"
              style={{ width: `${progress}%` }}
            />
          </div>
          
          {manualMode && (
            <div className="mb-4">
              <label className="text-white text-sm font-bold block mb-2">Adjust Progress</label>
              <input
                type="range"
                min="0"
                max="100"
                value={progress}
                onChange={handleProgressChange}
                className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer accent-white"
              />
            </div>
          )}
          
          <div className="flex items-center justify-between text-xs text-gray-400 mb-4 font-bold">
            <span>START</span>
            <span>END</span>
          </div>

          {manualMode && (
            <div className="flex gap-3">
              <button
                onClick={togglePlay}
                className="flex-1 flex items-center justify-center gap-2 bg-white hover:bg-white/90 text-black font-bold py-3 rounded-lg transition"
              >
                {isPlaying ? <Pause size={20} /> : <Play size={20} />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                onClick={reset}
                className="px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg transition border border-white/20"
              >
                <RotateCcw size={20} />
              </button>
            </div>
          )}
        </div>
        
        <p className="text-gray-400 text-center text-sm mt-4 font-medium">
          {manualMode ? 'Adjust the slider to match your video position for TikTok streaming' : 'Listening for automatic updates from video player'}
        </p>
      </div>
    </div>
  );
}

export default TimelineOverlay;
