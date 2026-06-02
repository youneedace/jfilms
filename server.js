import fs from 'fs';
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';
import crypto from 'crypto';
import Database from 'better-sqlite3';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import Stripe from 'stripe';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer } from 'http';
import { Server } from 'socket.io';
import multer from 'multer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3002;
const JWT_SECRET = process.env.JWT_SECRET || 'jflix-secret-key';
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || '';

const stripe = STRIPE_SECRET_KEY ? new Stripe(STRIPE_SECRET_KEY) : null;

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Global State
const liveVisitors = new Map();
const cache = new Map();
const CACHE_TIME = 10 * 60 * 1000;

function getCache(key) {
  const item = cache.get(key);
  if (item && Date.now() - item.time < CACHE_TIME) return item.data;
  return null;
}

function setCache(key, data) {
  cache.set(key, { data, time: Date.now() });
}

const db = new Database('./jflix.db');
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT, 
    email TEXT UNIQUE NOT NULL, 
    password_hash TEXT NOT NULL, 
    vip_expires_at INTEGER DEFAULT NULL, 
    created_at INTEGER DEFAULT (unixepoch())
  );
  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    content_id TEXT NOT NULL,
    content_type TEXT NOT NULL,
    user_id INTEGER NOT NULL,
    text TEXT,
    reaction TEXT,
    timestamp INTEGER DEFAULT (unixepoch())
  );
  CREATE TABLE IF NOT EXISTS watchlist (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    content_id TEXT NOT NULL,
    content_type TEXT NOT NULL,
    title TEXT,
    poster TEXT,
    year TEXT,
    timestamp INTEGER DEFAULT (unixepoch())
  );
  CREATE TABLE IF NOT EXISTS history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    content_id TEXT NOT NULL,
    content_type TEXT NOT NULL,
    title TEXT,
    poster TEXT,
    backdrop TEXT,
    year TEXT,
    progress INTEGER,
    duration INTEGER,
    season INTEGER,
    episode INTEGER,
    timestamp INTEGER DEFAULT (unixepoch())
  );
  CREATE TABLE IF NOT EXISTS support_chats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    status TEXT DEFAULT 'open',
    created_at INTEGER DEFAULT (unixepoch()),
    updated_at INTEGER DEFAULT (unixepoch())
  );
  CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chat_id INTEGER NOT NULL,
    sender_id INTEGER NOT NULL,
    sender_type TEXT NOT NULL, -- 'user' or 'admin'
    message TEXT,
    image_url TEXT,
    timestamp INTEGER DEFAULT (unixepoch()),
    FOREIGN KEY (chat_id) REFERENCES support_chats(id)
  );
`);

try {
  db.exec('ALTER TABLE history ADD COLUMN backdrop TEXT;');
} catch (e) {
  // Column already exists
}

const isVip = (u) => u && u.vip_expires_at && u.vip_expires_at > Math.floor(Date.now() / 1000);

const authenticate = (req, res, next) => {
  const t = req.headers.authorization?.split(' ')[1];
  if (!t) { req.user = null; return next(); }
  try { req.user = jwt.verify(t, JWT_SECRET); } catch { req.user = null; }
  next();
};

const TMDB_API_KEY = '2dca580c2a14b55200e784d157207b4d';
const TMDB_BASE = 'https://api.themoviedb.org/3';

async function fetchTMDB(endpoint, params = {}) {
  const url = new URL(`${TMDB_BASE}${endpoint}`);
  url.searchParams.append('api_key', TMDB_API_KEY);
  for (const [k, v] of Object.entries(params)) url.searchParams.append(k, v);
  try {
    const res = await fetch(url.toString());
    return await res.json();
  } catch (e) {
    console.error('TMDB Fetch Error:', e);
    return { results: [] };
  }
}

function transformTMDB(item, type) {
  const dateStr = item.release_date || item.first_air_date || '';
  let isReleased = true;
  
  if (dateStr) {
    const releaseDate = new Date(dateStr);
    const today = new Date();
    // Compare dates only (set hours to 0)
    releaseDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    isReleased = releaseDate <= today;
  }

  return {
    id: item.id.toString(),
    type: type || (item.first_air_date ? 'tv' : 'movie'),
    title: item.title || item.name,
    year: dateStr ? dateStr.split('-')[0] : 'N/A',
    rating: item.vote_average?.toFixed(1) || 'N/A',
    poster: item.poster_path ? `https://image.tmdb.org/t/p/w342${item.poster_path}` : 'https://placehold.co/300x450/1a1a1a/666?text=No+Poster',
    backdrop: item.backdrop_path ? `https://image.tmdb.org/t/p/w780${item.backdrop_path}` : 'https://placehold.co/780x440/1a1a1a/666?text=No+Backdrop',
    overview: item.overview || '',
    isReleased
  };
}

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Auth Endpoints
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password } = req.body;
    const hash = await bcrypt.hash(password, 10);
    const result = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)').run(email.toLowerCase(), hash);
    const token = jwt.sign({ id: result.lastInsertRowid, email: email.toLowerCase() }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ success: true, token, user: { email: email.toLowerCase(), vip_expires_at: null } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
    if (!user || !(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({ error: 'Invalid creds' });
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ success: true, token, user: { email: user.email, vip_expires_at: user.vip_expires_at } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/auth/me', authenticate, (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'No user' });
  const user = db.prepare('SELECT email, vip_expires_at FROM users WHERE id = ?').get(req.user.id);
  res.json({ success: true, user });
});

// Catalog Endpoints (TMDB Only)
app.get('/api/home', async (req, res) => {
  try {
    const cached = getCache('tmdb_home');
    if (cached) return res.json({ success: true, ...cached });
    const [m_data, t_data, u_data] = await Promise.all([
      fetchTMDB('/trending/movie/week'),
      fetchTMDB('/trending/tv/week'),
      fetchTMDB('/movie/upcoming')
    ]);
    const trendingMovies = m_data.results.map(i => transformTMDB(i, 'movie'));
    const trendingTv = t_data.results.map(i => transformTMDB(i, 'tv'));
    const allUpcoming = u_data.results.map(i => transformTMDB(i, 'movie'));
    
    const movies = trendingMovies.filter(m => m.isReleased).slice(0, 12);
    const tv = trendingTv.filter(t => t.isReleased).slice(0, 12);
    const comingSoonRaw = [...trendingMovies, ...allUpcoming].filter(m => !m.isReleased);
    
    const seen = new Set();
    const comingSoon = [];
    for (const m of comingSoonRaw) {
      if (!seen.has(m.id)) { seen.add(m.id); comingSoon.push(m); }
    }
    
    setCache('tmdb_home', { movies, tv, comingSoon: comingSoon.slice(0, 12) });
    res.json({ success: true, movies, tv, comingSoon: comingSoon.slice(0, 12) });
  } catch (err) { res.status(500).json({ success: false }); }
});

app.get('/api/movies', async (req, res) => {
  try {
    const page = req.query.page || 1;
    const cacheKey = `tmdb_movies_page_${page}`;
    const cached = getCache(cacheKey);
    if (cached) return res.json({ success: true, results: cached, totalPages: 500, page: parseInt(page) });
    const data = await fetchTMDB('/movie/popular', { page });
    const results = data.results
      .map(i => transformTMDB(i, 'movie'))
      .filter(m => m.isReleased); // Only show released movies
    setCache(cacheKey, results);
    res.json({ success: true, results, totalPages: 500, page: parseInt(page) });
  } catch (err) { res.status(500).json({ success: false }); }
});

app.get('/api/movies/upcoming', async (req, res) => {
  try {
    const page = req.query.page || 1;
    const cacheKey = `tmdb_upcoming_page_${page}`;
    const cached = getCache(cacheKey);
    if (cached) return res.json({ success: true, results: cached, totalPages: 50, page: parseInt(page) });
    const data = await fetchTMDB('/movie/upcoming', { page });
    const results = data.results
      .map(i => transformTMDB(i, 'movie'))
      .filter(m => !m.isReleased); // Only show unreleased movies
    setCache(cacheKey, results);
    res.json({ success: true, results, totalPages: 50, page: parseInt(page) });
  } catch (err) { res.status(500).json({ success: false }); }
});

app.get('/api/tv', async (req, res) => {
  try {
    const page = req.query.page || 1;
    const cacheKey = `tmdb_tv_page_${page}`;
    const cached = getCache(cacheKey);
    if (cached) return res.json({ success: true, results: cached, totalPages: 500, page: parseInt(page) });
    const data = await fetchTMDB('/tv/popular', { page });
    const results = data.results
      .map(i => transformTMDB(i, 'tv'))
      .filter(t => t.isReleased); // Only show released shows
    setCache(cacheKey, results);
    res.json({ success: true, results, totalPages: 500, page: parseInt(page) });
  } catch (err) { res.status(500).json({ success: false }); }
});

app.get('/api/search', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.json({ success: true, results: [] });
    const data = await fetchTMDB('/search/multi', { query: q });
    const results = data.results
      .filter(i => i.media_type === 'movie' || i.media_type === 'tv')
      .map(i => transformTMDB(i, i.media_type));
    res.json({ success: true, results });
  } catch (err) { res.status(500).json({ success: false }); }
});

app.get('/api/info/:type/:id', async (req, res) => {
  try {
    const { type, id } = req.params;
    const tmdbType = type === 'tv' ? 'tv' : 'movie';
    const data = await fetchTMDB(`/${tmdbType}/${id}`, { append_to_response: 'credits,videos' });
    if (!data || data.status_code === 34) return res.status(404).json({ success: false });
    const genres = (data.genres || []).map(g => g.name);
    const year = (data.release_date || data.first_air_date || '').split('-')[0];
    const dateStr = data.release_date || data.first_air_date || '';
    let isReleased = true;
    if (dateStr) {
      const releaseDate = new Date(dateStr);
      const today = new Date();
      releaseDate.setHours(0, 0, 0, 0);
      today.setHours(0, 0, 0, 0);
      isReleased = releaseDate <= today;
    }
    
    // Mark specific movies as coming soon
    const title = (data.title || data.name || '').toLowerCase();
    const comingSoonMovies = ['scary movie'];
    if (comingSoonMovies.some(m => title.includes(m))) {
      isReleased = false;
    }
    
    const resObj = {
      success: true,
      title: data.title || data.name,
      description: data.overview,
      year,
      rating: data.vote_average?.toFixed(1) || 'N/A',
      poster: data.poster_path ? `https://image.tmdb.org/t/p/w500${data.poster_path}` : null,
      backdrop: data.backdrop_path ? `https://image.tmdb.org/t/p/w780${data.backdrop_path}` : null,
      genres,
      tmdbId: data.id.toString(),
      isReleased,
      runtime: data.runtime || data.episode_run_time?.[0] || 0
    };
    if (type === 'tv') {
      const ms = {};
      (data.seasons || []).forEach(s => {
        if (s.season_number > 0) ms[s.season_number] = s.episode_count;
      });
      resObj.maxEpisodesPerSeason = ms;
      resObj.seasons = data.number_of_seasons;
    }
    res.json(resObj);
  } catch (err) { res.status(500).json({ success: false }); }
});

app.get('/api/source/:type/:id', authenticate, async (req, res) => {
  try {
    const { type, id } = req.params;
    const { season = 1, episode = 1 } = req.query;
    
    // Only JFilms Premium (previously backup)
    const servers = [
      { 
        name: 'JFilms Premium', 
        url: type === 'tv'
          ? `https://vidgod.net/tv/${id}/${season}/${episode}`
          : `https://vidgod.net/movie/${id}`
      }
    ];
    
    res.json({ success: true, data: { file: servers[0].url, embed: true, servers: servers } });
  } catch (err) { res.status(500).json({ success: false }); }
});

app.get('/api/download/:type/:id', authenticate, async (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Login required' });
  
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const isVip = user && user.vip_expires_at && user.vip_expires_at > Math.floor(Date.now() / 1000);
  
  if (!isVip) {
    return res.status(403).json({ error: 'VIP subscription required to download' });
  }

  try {
    const { type, id } = req.params;
    const { season = 1, episode = 1 } = req.query;
    
    // Using a more reliable downloader portal
    const downloadUrl = type === 'tv'
      ? `https://vidlink.pro/download/tv/${id}/${season}/${episode}`
      : `https://vidlink.pro/download/movie/${id}`;
    
    res.json({ success: true, url: downloadUrl });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate download link' });
  }
});

app.get('/api/subtitles/:type/:id', async (req, res) => {
  try {
    const { type, id } = req.params;
    const { season = 1, episode = 1 } = req.query;
    
    // We'll use a robust subtitle proxy approach
    // Most movies have English subtitles at this known pattern
    const subtitles = [
      { language: 'English', url: `https://vidsrc.me/subtitles/${id}.vtt`, langCode: 'en' },
      { language: 'Spanish', url: `https://vidsrc.me/subtitles/${id}/es.vtt`, langCode: 'es' },
      { language: 'French', url: `https://vidsrc.me/subtitles/${id}/fr.vtt`, langCode: 'fr' }
    ];
    
    res.json({ success: true, subtitles });
  } catch (err) {
    res.json({ success: true, subtitles: [] });
  }
});

app.get('/api/recommendations/:type/:id', async (req, res) => {
  try {
    const { type, id } = req.params;
    const tmdbType = type === 'tv' ? 'tv' : 'movie';
    const data = await fetchTMDB(`/${tmdbType}/${id}/recommendations`);
    const results = (data.results || [])
      .map(i => transformTMDB(i, type))
      .slice(0, 6);
    res.json({ success: true, results });
  } catch (err) {
    res.json({ success: true, results: [] });
  }
});

// Comments & Watchlist
app.get('/api/comments/:type/:id', (req, res) => {
  try {
    const comments = db.prepare('SELECT c.*, u.email FROM comments c JOIN users u ON c.user_id = u.id WHERE content_id = ? AND content_type = ? ORDER BY timestamp DESC').all(req.params.id, req.params.type);
    res.json({ success: true, comments });
  } catch (err) { res.status(500).json({ success: false }); }
});

app.post('/api/comments/:type/:id', authenticate, (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Login required' });
  const { text, reaction } = req.body;
  db.prepare('INSERT INTO comments (content_id, content_type, user_id, text, reaction) VALUES (?, ?, ?, ?, ?)').run(req.params.id, req.params.type, req.user.id, text, reaction);
  res.json({ success: true });
});

app.get('/api/watchlist/check/:type/:id', authenticate, (req, res) => {
  if (!req.user) return res.json({ inList: false });
  const row = db.prepare('SELECT id FROM watchlist WHERE user_id = ? AND content_id = ? AND content_type = ?').get(req.user.id, req.params.id, req.params.type);
  res.json({ inList: !!row });
});

app.post('/api/watchlist/add', authenticate, (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Login required' });
  const { contentId, contentType, title, poster, year } = req.body;
  db.prepare('INSERT INTO watchlist (user_id, content_id, content_type, title, poster, year) VALUES (?, ?, ?, ?, ?, ?)').run(req.user.id, contentId, contentType, title, poster, year);
  res.json({ success: true });
});

app.post('/api/history/update', authenticate, (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Login required' });
  const { contentId, contentType, title, poster, backdrop, year, progress, duration, season, episode } = req.body;
  const existing = db.prepare('SELECT id FROM history WHERE user_id = ? AND content_id = ?' + (contentType === 'tv' ? ' AND season = ? AND episode = ?' : '')).get(req.user.id, contentId, ...(contentType === 'tv' ? [season, episode] : []));
  if (existing) {
    db.prepare('UPDATE history SET progress = ?, timestamp = (unixepoch()) WHERE id = ?').run(progress, existing.id);
  } else {
    db.prepare('INSERT INTO history (user_id, content_id, content_type, title, poster, backdrop, year, progress, duration, season, episode) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(req.user.id, contentId, contentType, title, poster, backdrop || '', year, progress, duration, season, episode);
  }
  res.json({ success: true });
});

app.post('/api/history/clear', authenticate, (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Login required' });
  try {
    db.prepare('DELETE FROM history WHERE user_id = ?').run(req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/history/delete', authenticate, (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Login required' });
  const { id } = req.body;
  try {
    db.prepare('DELETE FROM history WHERE user_id = ? AND id = ?').run(req.user.id, id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/history/continue', authenticate, (req, res) => {
  if (!req.user) return res.json({ success: true, items: [] });
  try {
    const items = db.prepare('SELECT * FROM history WHERE user_id = ? ORDER BY timestamp DESC LIMIT 14').all(req.user.id);
    res.json({ success: true, items });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/watchlist', authenticate, (req, res) => {
  if (!req.user) return res.json({ success: true, items: [] });
  try {
    const items = db.prepare('SELECT * FROM watchlist WHERE user_id = ? ORDER BY timestamp DESC').all(req.user.id);
    res.json({ success: true, items });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/status', (req, res) => res.json({ success: true, status: 'online', visitors: liveVisitors.size }));

app.post('/api/heartbeat', (req, res) => {
  const userAgent = req.headers['user-agent'] || '';
  const ip = req.ip || 'unknown';
  const visitorId = crypto.createHash('md5').update(ip + userAgent).digest('hex');
  
  // Parse user agent for device, browser, OS
  let device = 'Desktop';
  let browser = 'Unknown';
  let os = 'Unknown';
  
  if (userAgent) {
    const ua = userAgent.toLowerCase();
    
    // Device detection
    if (/mobile|android|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(ua)) {
      device = 'Mobile';
    } else if (/tablet|ipad/i.test(ua)) {
      device = 'Tablet';
    }
    
    // Browser detection
    if (/chrome/i.test(ua) && !/edge|opr|brave/i.test(ua)) {
      browser = 'Chrome';
    } else if (/safari/i.test(ua) && !/chrome/i.test(ua)) {
      browser = 'Safari';
    } else if (/firefox/i.test(ua)) {
      browser = 'Firefox';
    } else if (/edge/i.test(ua)) {
      browser = 'Edge';
    } else if (/opr|opera/i.test(ua)) {
      browser = 'Opera';
    } else if (/brave/i.test(ua)) {
      browser = 'Brave';
    }
    
    // OS detection
    if (/windows/i.test(ua)) {
      os = 'Windows';
    } else if (/mac|os x/i.test(ua)) {
      os = 'macOS';
    } else if (/linux/i.test(ua)) {
      os = 'Linux';
    } else if (/android/i.test(ua)) {
      os = 'Android';
    } else if (/iphone|ipad|ipod/i.test(ua)) {
      os = 'iOS';
    }
  }
  
  liveVisitors.set(visitorId, {
    lastSeen: Date.now(),
    ip,
    userAgent,
    device,
    browser,
    os,
    path: req.body.path || req.headers.referer?.split('/').pop() || '/',
    referrer: req.headers.referer || ''
  });
  
  res.json({ success: true });
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Admin Endpoints
const isAdmin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!user || user.email !== 'aydensatx210@gmail.com') return res.status(403).json({ error: 'Forbidden' });
  next();
};

app.get('/api/admin/stats', authenticate, isAdmin, (req, res) => {
  const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
  const vipUsers = db.prepare('SELECT COUNT(*) as count FROM users WHERE vip_expires_at > ?').get(Math.floor(Date.now() / 1000)).count;
  const recentSignups = db.prepare('SELECT COUNT(*) as count FROM users WHERE created_at > ?').get(Math.floor(Date.now() / 1000) - 86400).count;
  const activeVisitors = liveVisitors.size;
  
  // Server slot management (simple implementation)
  const totalSlots = 100;
  const freeSlots = totalSlots - activeVisitors;
  const serverFull = freeSlots <= 0;
  
  res.json({
    activeVisitors,
    totalUsers,
    vipUsers,
    recentSignups,
    serverFull,
    freeSlots,
    totalSlots
  });
});

app.get('/api/admin/users', authenticate, isAdmin, (req, res) => {
  const users = db.prepare('SELECT id, email, vip_expires_at, created_at FROM users ORDER BY created_at DESC').all();
  res.json({ users });
});

app.get('/api/admin/visitors', authenticate, isAdmin, (req, res) => {
  // Clean up visitors who haven't been seen in 5 minutes
  const now = Date.now();
  const fiveMinutes = 5 * 60 * 1000;
  for (const [id, data] of liveVisitors.entries()) {
    if (now - data.lastSeen > fiveMinutes) {
      liveVisitors.delete(id);
    }
  }
  
  const visitors = Array.from(liveVisitors.entries()).map(([id, data]) => ({
    ip: data.ip ? data.ip.substring(0, 8) + '...' : 'Unknown',
    path: data.path || '/',
    lastSeen: data.lastSeen,
    device: data.device || 'Unknown',
    browser: data.browser || 'Unknown',
    os: data.os || 'Unknown',
    referrer: data.referrer || 'Direct'
  }));
  res.json({ visitors });
});

app.get('/api/admin/activity', authenticate, isAdmin, (req, res) => {
  // Simple activity log - in production you'd store this in a database
  const activity = [
    { type: 'server', detail: 'Server status checked', timestamp: Date.now() - 60000 },
    { type: 'user', detail: 'Admin panel accessed', timestamp: Date.now() - 120000 }
  ];
  res.json({ activity });
});

app.post('/api/admin/toggle-server', authenticate, isAdmin, (req, res) => {
  // Simple toggle - in production you'd store this state
  res.json({ success: true });
});

app.post('/api/admin/grant-vip', authenticate, isAdmin, (req, res) => {
  const { userId, days } = req.body;
  const expiresAt = Math.floor(Date.now() / 1000) + (days * 86400);
  db.prepare('UPDATE users SET vip_expires_at = ? WHERE id = ?').run(expiresAt, userId);
  res.json({ success: true });
});

app.post('/api/admin/revoke-vip', authenticate, isAdmin, (req, res) => {
  const { userId } = req.body;
  db.prepare('UPDATE users SET vip_expires_at = NULL WHERE id = ?').run(userId);
  res.json({ success: true });
});

app.post('/api/admin/flixtor-cookies', authenticate, isAdmin, (req, res) => {
  const { cf_clearance, _clrnc, vipLogin } = req.body;
  // Store cookies - in production you'd encrypt these
  // For now, just acknowledge
  res.json({ success: true });
});

// Support Chat Endpoints
app.post('/api/support/chat/create', authenticate, (req, res) => {
  const existingChat = db.prepare('SELECT id FROM support_chats WHERE user_id = ? AND status = ?').get(req.user.id, 'open');
  if (existingChat) {
    return res.json({ success: true, chatId: existingChat.id });
  }
  const result = db.prepare('INSERT INTO support_chats (user_id) VALUES (?)').run(req.user.id);
  res.json({ success: true, chatId: result.lastInsertRowid });
});

app.get('/api/support/chat/:chatId', authenticate, async (req, res) => {
  const { chatId } = req.params;
  const chat = db.prepare('SELECT sc.*, u.email FROM support_chats sc JOIN users u ON sc.user_id = u.id WHERE sc.id = ?').get(chatId);
  if (!chat) return res.status(404).json({ error: 'Chat not found' });
  
  const messages = db.prepare(`
    SELECT cm.*, u.email as sender_email 
    FROM chat_messages cm 
    JOIN users u ON cm.sender_id = u.id 
    WHERE cm.chat_id = ? 
    ORDER BY cm.timestamp ASC
  `).all(chatId);
  
  res.json({ success: true, chat, messages });
});

app.post('/api/support/chat/:chatId/message', authenticate, (req, res) => {
  const { chatId } = req.params;
  const { message, imageUrl } = req.body;
  
  const chat = db.prepare('SELECT * FROM support_chats WHERE id = ?').get(chatId);
  if (!chat) return res.status(404).json({ error: 'Chat not found' });
  
  const result = db.prepare(`
    INSERT INTO chat_messages (chat_id, sender_id, sender_type, message, image_url) 
    VALUES (?, ?, ?, ?, ?)
  `).run(chatId, req.user.id, 'user', message, imageUrl);
  
  db.prepare('UPDATE support_chats SET updated_at = ? WHERE id = ?').run(Math.floor(Date.now() / 1000), chatId);
  
  const newMessage = db.prepare(`
    SELECT cm.*, u.email as sender_email 
    FROM chat_messages cm 
    JOIN users u ON cm.sender_id = u.id 
    WHERE cm.id = ?
  `).get(result.lastInsertRowid);
  
  io.to(`chat-${chatId}`).emit('new-message', newMessage);
  
  res.json({ success: true, message: newMessage });
});

app.post('/api/support/chat/:chatId/admin-message', authenticate, isAdmin, (req, res) => {
  const { chatId } = req.params;
  const { message, imageUrl } = req.body;
  
  const chat = db.prepare('SELECT * FROM support_chats WHERE id = ?').get(chatId);
  if (!chat) return res.status(404).json({ error: 'Chat not found' });
  
  const result = db.prepare(`
    INSERT INTO chat_messages (chat_id, sender_id, sender_type, message, image_url) 
    VALUES (?, ?, ?, ?, ?)
  `).run(chatId, req.user.id, 'admin', message, imageUrl);
  
  db.prepare('UPDATE support_chats SET updated_at = ? WHERE id = ?').run(Math.floor(Date.now() / 1000), chatId);
  
  const newMessage = db.prepare(`
    SELECT cm.*, u.email as sender_email 
    FROM chat_messages cm 
    JOIN users u ON cm.sender_id = u.id 
    WHERE cm.id = ?
  `).get(result.lastInsertRowid);
  
  io.to(`chat-${chatId}`).emit('new-message', newMessage);
  
  res.json({ success: true, message: newMessage });
});

app.get('/api/support/chats', authenticate, isAdmin, (req, res) => {
  const chats = db.prepare(`
    SELECT sc.*, u.email as user_email, 
      (SELECT COUNT(*) FROM chat_messages WHERE chat_id = sc.id) as message_count,
      (SELECT message FROM chat_messages WHERE chat_id = sc.id ORDER BY timestamp DESC LIMIT 1) as last_message
    FROM support_chats sc 
    JOIN users u ON sc.user_id = u.id 
    ORDER BY sc.updated_at DESC
  `).all();
  res.json({ success: true, chats });
});

app.post('/api/support/chat/:chatId/close', authenticate, isAdmin, (req, res) => {
  db.prepare('UPDATE support_chats SET status = ? WHERE id = ?').run('closed', req.params.chatId);
  res.json({ success: true });
});

// Image Upload Endpoint
app.post('/api/upload', authenticate, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  const imageUrl = `/uploads/${req.file.filename}`;
  res.json({ success: true, imageUrl });
});

// WebSocket connection handlers
io.on('connection', (socket) => {
  socket.on('join-chat', (chatId) => {
    socket.join(`chat-${chatId}`);
  });

  socket.on('leave-chat', (chatId) => {
    socket.leave(`chat-${chatId}`);
  });

  socket.on('disconnect', () => {
    // Handle disconnect
  });
});

// Stripe Checkout Endpoints
app.post('/api/checkout/create-session', authenticate, async (req, res) => {
  try {
    if (!stripe) return res.status(500).json({ error: 'Payment system not configured' });
    
    const { plan } = req.body;
    const planPrices = {
      '30d': 1000,   // $10.00
      '90d': 2000,   // $20.00
      '180d': 4000,  // $40.00
      '2yr': 6000,   // $60.00
    };
    
    const price = planPrices[plan];
    if (!price) return res.status(400).json({ error: 'Invalid plan' });
    
    const planDays = {
      '30d': 30,
      '90d': 90,
      '180d': 180,
      '2yr': 730,
    };
    
    const days = planDays[plan];
    
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: {
            name: `JFilms VIP - ${plan}`,
            description: `${days} days of VIP access`,
          },
          unit_amount: price,
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${req.headers.origin}/vip?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${req.headers.origin}/vip?canceled=true`,
      metadata: {
        userId: req.user.id,
        days: days.toString(),
      },
    });
    
    res.json({ url: session.url });
  } catch (err) {
    console.error('Stripe checkout error:', err);
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
});

app.post('/api/checkout/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    if (!stripe || !STRIPE_WEBHOOK_SECRET) {
      return res.status(500).json({ error: 'Webhook not configured' });
    }
    
    const sig = req.headers['stripe-signature'];
    const event = stripe.webhooks.constructEvent(req.body, sig, STRIPE_WEBHOOK_SECRET);
    
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const userId = session.metadata.userId;
      const days = parseInt(session.metadata.days);
      
      const expiresAt = Math.floor(Date.now() / 1000) + (days * 86400);
      db.prepare('UPDATE users SET vip_expires_at = ? WHERE id = ?').run(expiresAt, userId);
      
      console.log(`VIP granted to user ${userId} for ${days} days`);
    }
    
    res.json({ received: true });
  } catch (err) {
    console.error('Webhook error:', err);
    res.status(400).json({ error: 'Webhook error' });
  }
});

app.use('/uploads', express.static(path.resolve(__dirname, 'uploads')));
app.use(express.static(path.resolve(__dirname, 'dist')));
app.get('*', (req, res) => res.sendFile(path.resolve(__dirname, 'dist', 'index.html')));

httpServer.listen(PORT, () => console.log(`Live on ${PORT}`));
