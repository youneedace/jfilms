import { useState } from 'react';

function EmbedPlayer({ tmdbId, type = 'movie', season, episode }) {
  const [selectedServer, setSelectedServer] = useState('vidsrc');

  const servers = {
    vidsrc: {
      name: 'Server 1',
      getUrl: () => {
        if (type === 'tv' && season && episode) {
          return `https://vidsrc.to/embed/tv/${tmdbId}/${season}/${episode}`;
        }
        return `https://vidsrc.to/embed/movie/${tmdbId}`;
      }
    },
    vidsrc2: {
      name: 'Server 2',
      getUrl: () => {
        if (type === 'tv' && season && episode) {
          return `https://vidsrc.xyz/embed/tv/${tmdbId}/${season}/${episode}`;
        }
        return `https://vidsrc.xyz/embed/movie/${tmdbId}`;
      }
    },
    vidsrc3: {
      name: 'Server 3',
      getUrl: () => {
        if (type === 'tv' && season && episode) {
          return `https://vidsrc.me/embed/tv/${tmdbId}/${season}/${episode}`;
        }
        return `https://vidsrc.me/embed/movie/${tmdbId}`;
      }
    },
    embed2: {
      name: 'Server 4',
      getUrl: () => {
        if (type === 'tv' && season && episode) {
          return `https://www.2embed.cc/embedtv/${tmdbId}&s=${season}&e=${episode}`;
        }
        return `https://www.2embed.cc/embed/${tmdbId}`;
      }
    },
    moviesapi: {
      name: 'Server 5',
      getUrl: () => {
        if (type === 'tv' && season && episode) {
          return `https://moviesapi.club/tv/${tmdbId}-${season}-${episode}`;
        }
        return `https://moviesapi.club/movie/${tmdbId}`;
      }
    }
  };

  const currentUrl = servers[selectedServer].getUrl();

  return (
    <div className="w-full">
      <div className="bg-darkGray border border-gray-800 rounded-t-lg p-3">
        <div className="flex items-center space-x-2 overflow-x-auto">
          <span className="text-gray-400 text-sm whitespace-nowrap mr-2">Select Server:</span>
          {Object.entries(servers).map(([key, server]) => (
            <button
              key={key}
              onClick={() => setSelectedServer(key)}
              className={`px-4 py-2 rounded text-sm whitespace-nowrap transition font-medium ${
                selectedServer === key
                  ? 'bg-primary text-white'
                  : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
              }`}
            >
              {server.name}
            </button>
          ))}
        </div>
      </div>
      
      <div className="relative w-full bg-black" style={{ paddingBottom: '56.25%' }}>
        <iframe
          key={currentUrl}
          src={currentUrl}
          className="absolute top-0 left-0 w-full h-full border-0"
          allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="no-referrer-when-downgrade"
          loading="lazy"
          scrolling="no"
        />
      </div>
    </div>
  );
}

export default EmbedPlayer;
