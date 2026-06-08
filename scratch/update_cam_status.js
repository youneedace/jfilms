import Database from 'better-sqlite3';
import path from 'path';
import fetch from 'node-fetch';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.resolve(__dirname, '..', 'jflix.db');
const db = new Database(dbPath);

const TMDB_API_KEY = '2dca580c2a14b55200e784d157207b4d';
const TMDB_BASE = 'https://api.themoviedb.org/3';

const hasDigitalRelease = (tmdbData) => {
  if (!tmdbData || !tmdbData.release_dates || !tmdbData.release_dates.results) {
    return false;
  }
  const todayStr = new Date().toISOString().split('T')[0];
  
  for (const countryResult of tmdbData.release_dates.results) {
    if (countryResult.release_dates) {
      for (const rd of countryResult.release_dates) {
        if (rd.type === 4 || rd.type === 5) { // 4: Digital, 5: Physical
          const releaseDateStr = (rd.release_date || '').split('T')[0];
          if (releaseDateStr && releaseDateStr <= todayStr) {
            return true;
          }
        }
      }
    }
  }
  return false;
};

async function run() {
  console.log('Opening database...');
  const rows = db.prepare('SELECT tmdb_id FROM stream_resolutions').all();
  console.log(`Found ${rows.length} records in stream_resolutions.`);

  for (const row of rows) {
    const tmdbId = row.tmdb_id;
    console.log(`Processing TMDB ID ${tmdbId}...`);

    try {
      // Fetch details from TMDB
      const url = `${TMDB_BASE}/movie/${tmdbId}?api_key=${TMDB_API_KEY}&append_to_response=release_dates`;
      const res = await fetch(url);
      if (!res.ok) {
        // If it fails with 404, it might be a TV show
        console.log(`  Not a movie or not found (Status: ${res.status}). Skipping.`);
        continue;
      }

      const data = await res.json();
      const dateStr = data.release_date || '';
      if (!dateStr) {
        console.log(`  No release date. Skipping.`);
        continue;
      }

      const todayStr = new Date().toISOString().split('T')[0];
      const isReleased = dateStr <= todayStr;

      let isCam = 0;
      if (isReleased) {
        const isDigitalAvailable = hasDigitalRelease(data);
        if (isDigitalAvailable) {
          isCam = 0;
          console.log(`  Digital release available. Marking as HD (is_cam = 0).`);
        } else {
          isCam = 1;
          console.log(`  Theatrical release only. Marking as CAM (is_cam = 1).`);
        }
      } else {
        console.log(`  Unreleased movie. Marking as HD/Coming Soon (is_cam = 0).`);
      }

      // Update database
      db.prepare('UPDATE stream_resolutions SET is_cam = ? WHERE tmdb_id = ?').run(isCam, tmdbId);
    } catch (err) {
      console.error(`  Error processing ${tmdbId}:`, err.message);
    }

    // Sleep a bit to respect TMDB rate limits
    await new Promise(r => setTimeout(r, 100));
  }

  console.log('Database update completed successfully!');
}

run().catch(console.error);
