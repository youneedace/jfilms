import fs from 'fs';
import path from 'path';
import fetch from 'node-fetch';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOVIE_ID = '1667198';
const MOVIE_DIR = path.resolve(__dirname, '..', 'uploads', 'movies', MOVIE_ID);
const dbPath = path.resolve(__dirname, '..', 'jflix.db');

async function setupMockMovie() {
  if (!fs.existsSync(MOVIE_DIR)) {
    fs.mkdirSync(MOVIE_DIR, { recursive: true });
  }

  const targetPath = path.join(MOVIE_DIR, 'index.mp4');
  
  // Use a small public 15-second sample MP4 (ForBiggerBlazes.mp4 is ~3MB)
  const sampleUrl = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4';
  
  console.log(`Downloading mock video from: ${sampleUrl}`);
  console.log(`Saving to local upload path: ${targetPath}`);
  
  try {
    const res = await fetch(sampleUrl);
    if (!res.ok) throw new Error(`HTTP status ${res.status}`);
    const buffer = await res.buffer();
    fs.writeFileSync(targetPath, buffer);
    console.log(`Mock video successfully saved! (Size: ${buffer.length} bytes)`);

    // Update database stream resolution to mark it as available
    console.log('Opening database...');
    const db = new Database(dbPath);
    const now = Math.floor(Date.now() / 1000);
    const existing = db.prepare('SELECT tmdb_id FROM stream_resolutions WHERE tmdb_id = ?').get(MOVIE_ID);
    
    if (existing) {
      db.prepare('UPDATE stream_resolutions SET is_available = 1, is_cam = 0, last_checked = ? WHERE tmdb_id = ?')
        .run(now, MOVIE_ID);
      console.log('Updated existing stream resolution in database.');
    } else {
      db.prepare('INSERT INTO stream_resolutions (tmdb_id, is_available, last_checked, is_cam) VALUES (?, 1, ?, 0)')
        .run(MOVIE_ID, now);
      console.log('Inserted new stream resolution in database.');
    }
    
    console.log('Mock setup complete! The movie watch page should now load and play the local file.');
  } catch (err) {
    console.error('Error setting up mock movie:', err.message);
  }
}

setupMockMovie();
