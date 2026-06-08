import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.resolve(__dirname, '..', 'jflix.db');
const db = new Database(dbPath);

const tmdbId = '1667198';

console.log('Querying stream_resolutions table for id:', tmdbId);
const row = db.prepare('SELECT * FROM stream_resolutions WHERE tmdb_id = ?').get(tmdbId);
console.log('Result in stream_resolutions:', row);

console.log('Querying watchlist table for id:', tmdbId);
const watchlistRows = db.prepare('SELECT * FROM watchlist WHERE content_id = ?').all(tmdbId);
console.log('Result in watchlist:', watchlistRows);

console.log('Querying comments table for id:', tmdbId);
const commentsRows = db.prepare('SELECT * FROM comments WHERE movie_id = ?').all(tmdbId);
console.log('Result in comments:', commentsRows);
