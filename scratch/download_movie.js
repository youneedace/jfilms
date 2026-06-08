import fs from 'fs';
import path from 'path';
import fetch from 'node-fetch';
import jwt from 'jsonwebtoken';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// 1. Parse CLI arguments
const type = process.argv[2]; // 'movie' or 'tv'
const TMDB_ID = process.argv[3];
const season = process.argv[4] || "1";
const episode = process.argv[5] || "1";

if (!type || !TMDB_ID || (type !== 'movie' && type !== 'tv')) {
  console.error("Usage: node scratch/download_movie.js <movie|tv> <TMDB_ID> [season] [episode]");
  process.exit(1);
}

// 2. Local storage directory
const MOVIE_DIR = type === 'tv'
  ? path.resolve(__dirname, '..', 'uploads', 'tv', TMDB_ID, season, episode)
  : path.resolve(__dirname, '..', 'uploads', 'movies', TMDB_ID);

if (!fs.existsSync(MOVIE_DIR)) {
  fs.mkdirSync(MOVIE_DIR, { recursive: true });
}

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  'Referer': 'https://play.xpass.top/'
};

async function downloadSegment(url, index, retryCount = 3) {
  for (let attempt = 1; attempt <= retryCount; attempt++) {
    try {
      const res = await fetch(url, { headers: HEADERS, timeout: 15000 });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      return await res.buffer();
    } catch (err) {
      if (attempt === retryCount) {
        throw new Error(`Failed to download segment ${index} after ${retryCount} attempts: ${err.message}`);
      }
      await new Promise(r => setTimeout(r, 1000 * attempt));
    }
  }
}

async function startDownload() {
  console.log(`[HLS Downloader] Resolving stream for JFilms Premium ${type} (ID: ${TMDB_ID})...`);
  
  // Generate token to authenticate against local server
  const JWT_SECRET = 'jflix-secret-key';
  const token = jwt.sign({ id: 1, email: 'test@jfilms.net' }, JWT_SECRET);
  
  const embedUrl = type === 'tv'
    ? `https://vidgod.net/tv/${TMDB_ID}/${season}/${episode}`
    : `https://vidgod.net/movie/${TMDB_ID}`;

  const sourceApiUrl = `http://localhost:3002/api/resolve-stream?url=${encodeURIComponent(embedUrl)}`;
  let data;
  try {
    const apiRes = await fetch(sourceApiUrl, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!apiRes.ok) throw new Error(`HTTP Status ${apiRes.status}`);
    data = await apiRes.json();
  } catch (err) {
    console.error(`Failed to query resolve endpoint: ${err.message}. Make sure server.js is running.`);
    process.exit(1);
  }
  
  if (!data.success || !data.url) {
    console.error(`Resolve API response failed:`, data);
    process.exit(1);
  }
  
  const MASTER_M3U8_URL = data.url;
  console.log(`[HLS Downloader] Resolved Master Playlist: ${MASTER_M3U8_URL}`);
  console.log(`[HLS Downloader] Fetching master playlist...`);
  
  const masterRes = await fetch(MASTER_M3U8_URL, { headers: HEADERS });
  if (!masterRes.ok) {
    console.error(`Failed to fetch master manifest: ${masterRes.status}`);
    return;
  }
  const masterText = await masterRes.text();
  const parentUrl = new URL(MASTER_M3U8_URL);

  // Find the highest quality playlist
  const lines = masterText.split('\n');
  let playlistPath = '';
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i].trim();
    if (!line) continue;

    // Check if there is a URI="..." in the line (standard for some master manifests)
    const uriMatch = line.match(/URI="([^"]+)"/i);
    if (uriMatch) {
      playlistPath = uriMatch[1];
      break;
    }

    if (!line.startsWith('#')) {
      playlistPath = line;
      break;
    }
  }

  if (!playlistPath) {
    console.error('Could not find sub-playlist in master manifest');
    return;
  }

  const playlistUrl = new URL(playlistPath, parentUrl).toString();
  console.log(`[HLS Downloader] Target quality playlist: ${playlistUrl}`);

  const playlistRes = await fetch(playlistUrl, { headers: HEADERS });
  const playlistText = await playlistRes.text();
  
  const playlistLines = playlistText.split('\n');
  const segmentUrls = [];
  let segmentIndex = 0;

  const rewrittenLines = playlistLines.map(line => {
    const trimmed = line.trim();
    if (!trimmed) return line;
    if (trimmed.startsWith('#')) return line;

    const absoluteUrl = new URL(trimmed, new URL(playlistUrl)).toString();
    segmentUrls.push(absoluteUrl);

    const localFileName = `seg-${segmentIndex}.ts`;
    segmentIndex++;
    return localFileName;
  });

  const totalSegments = segmentUrls.length;
  console.log(`[HLS Downloader] Found ${totalSegments} video segments to download.`);
  console.log(`[HLS Downloader] Local Target Directory: ${MOVIE_DIR}`);

  const CONCURRENCY = 1; // Sequential download
  let nextIndex = 0;
  let completedCount = 0;

  async function worker() {
    while (nextIndex < totalSegments) {
      const currentIndex = nextIndex++;
      const segmentUrl = segmentUrls[currentIndex];
      const segmentFilePath = path.join(MOVIE_DIR, `seg-${currentIndex}.ts`);

      // Skip downloading if segment already exists (allows resuming)
      if (fs.existsSync(segmentFilePath) && fs.statSync(segmentFilePath).size > 0) {
        completedCount++;
        continue;
      }

      try {
        const buffer = await downloadSegment(segmentUrl, currentIndex);
        fs.writeFileSync(segmentFilePath, buffer);
        completedCount++;
        const pct = ((completedCount / totalSegments) * 100).toFixed(1);
        process.stdout.write(`\rDownloading segments: ${completedCount}/${totalSegments} (${pct}%)`);
        await new Promise(resolve => setTimeout(resolve, 50)); // Fast safety delay
      } catch (err) {
        console.error(`\nError downloading segment ${currentIndex}:`, err.message);
        process.exit(1);
      }
    }
  }

  console.log(`[HLS Downloader] Starting downloads...`);
  const workers = Array.from({ length: CONCURRENCY }, worker);
  await Promise.all(workers);
  
  console.log('\n[HLS Downloader] All segments downloaded. Saving local m3u8 playlist...');
  const localPlaylistPath = path.join(MOVIE_DIR, 'index.m3u8');
  fs.writeFileSync(localPlaylistPath, rewrittenLines.join('\n'));

  console.log(`[HLS Downloader] Success! Local HLS saved to: ${localPlaylistPath}`);
}

startDownload().catch(err => console.error('Download aborted:', err));
