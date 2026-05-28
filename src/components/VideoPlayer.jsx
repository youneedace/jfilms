import { useEffect, useRef } from 'react';
import videojs from 'video.js';
import 'video.js/dist/video-js.css';

function VideoPlayer({ src, poster, onReady }) {
  const videoRef = useRef(null);
  const playerRef = useRef(null);

  useEffect(() => {
    if (!playerRef.current) {
      const videoElement = document.createElement('video-js');
      videoElement.classList.add('vjs-big-play-centered');
      videoRef.current.appendChild(videoElement);

      const player = playerRef.current = videojs(videoElement, {
        autoplay: false,
        controls: true,
        responsive: true,
        fluid: true,
        poster: poster,
        sources: [{
          src: src,
          type: 'video/mp4'
        }],
        controlBar: {
          volumePanel: {
            inline: false
          }
        }
      }, () => {
        if (onReady) {
          onReady(player);
        }
      });
    } else {
      const player = playerRef.current;
      player.autoplay(false);
      player.src([{
        src: src,
        type: 'video/mp4'
      }]);
      player.poster(poster);
    }
  }, [src, poster, onReady]);

  useEffect(() => {
    const player = playerRef.current;

    return () => {
      if (player && !player.isDisposed()) {
        player.dispose();
        playerRef.current = null;
      }
    };
  }, []);

  return (
    <div data-vjs-player>
      <div ref={videoRef} className="video-js-container" />
    </div>
  );
}

export default VideoPlayer;
