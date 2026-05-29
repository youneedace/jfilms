import fs from 'fs';

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';
import * as cheerio from 'cheerio';
import https from 'https';
import http from 'http';
import Database from 'better-sqlite3';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import Stripe from 'stripe';
import path from 'path';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'jflix-secret-key';
const stripe = process.env.STRIPE_SECRET_KEY?.startsWith('sk_')
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

// --- Database ---
const db = new Database('./jflix.db');
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    vip_expires_at INTEGER DEFAULT NULL,
    created_at INTEGER DEFAULT (unixepoch())
  )
`);

// --- VIP Plans ---
const VIP_PLANS = {
  '30d':  { days: 30,  price: 1000, label: '30 Days'  },
  '90d':  { days: 90,  price: 2000, label: '90 Days'  },
  '180d': { days: 180, price: 4000, label: '180 Days' },
  '2yr':  { days: 730, price: 6000, label: '2 Years'  },
};

// --- Helpers ---
const isVip = (user) => user && user.vip_expires_at && user.vip_expires_at > Math.floor(Date.now() / 1000);

const contentRequiresVip = (year) => {
  if (!year) return false;
  const y = parseInt(year);
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  if (y < currentYear - 1) return true;
  if (y === currentYear - 1 && currentMonth >= 6) return true;
  return false;
};

// --- Auth middleware (optional — attaches user if token present) ---
const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) { req.user = null; return next(); }
  try { req.user = jwt.verify(token, JWT_SECRET); } catch { req.user = null; }
  next();
};

const FLIXTOR = 'https://flixtor.to';
const IMG_BASE = 'https://img.xcdn.to/t/p/w500';
const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG = 'https://image.tmdb.org/t/p';
const TMDB_KEY = 'f89018e692f8d10b749d643d922989c4';

const tmdb = async (path) => {
  const sep = path.includes('?') ? '&' : '?';
  const r = await fetch(`${TMDB_BASE}${path}${sep}api_key=${TMDB_KEY}`);
  if (!r.ok) throw new Error(`TMDB ${r.status}`);
  return r.json();
};

const formatTmdb = (item) => {
  const isTV = !!item.first_air_date;
  return {
    id: item.id,
    tmdbId: item.id,
    title: item.title || item.name,
    type: isTV ? 'tv' : 'movie',
    poster: item.poster_path ? `${TMDB_IMG}/w342${item.poster_path}` : null,
    backdrop: item.backdrop_path ? `${TMDB_IMG}/w1280${item.backdrop_path}` : null,
    rating: item.vote_average ? item.vote_average.toFixed(1) : 'N/A',
    year: (item.release_date || item.first_air_date || '').substring(0, 4),
    overview: item.overview || '',
  };
};

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'X-Requested-With': 'XMLHttpRequest',
  'Referer': 'https://flixtor.to/',
  'Cookie': '_clrnc=3abba7c177d070ecb1238eadf3308262',
};

app.use(cors({ origin: '*' }));

// Stripe webhook must receive raw body BEFORE express.json()
app.post('/api/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  let event;
  try {
    if (stripe && process.env.STRIPE_WEBHOOK_SECRET?.startsWith('whsec_')) {
      event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET);
    } else {
      event = JSON.parse(req.body.toString());
    }
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const userId = parseInt(session.metadata.userId);
    const days = parseInt(session.metadata.days);
    const now = Math.floor(Date.now() / 1000);
    const user = db.prepare('SELECT vip_expires_at FROM users WHERE id = ?').get(userId);
    const base = Math.max(user?.vip_expires_at || now, now);
    db.prepare('UPDATE users SET vip_expires_at = ? WHERE id = ?').run(base + days * 86400, userId);
    console.log(`VIP granted: user ${userId} +${days} days`);
  }
  res.json({ received: true });
});

app.use(express.json());

// ── Auth routes ──────────────────────────────────────────────────────────────
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
    const hash = await bcrypt.hash(password, 10);
    const result = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)').run(email.toLowerCase().trim(), hash);
    const token = jwt.sign({ id: result.lastInsertRowid, email: email.toLowerCase() }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ success: true, token, user: { email: email.toLowerCase(), vip_expires_at: null } });
  } catch (err) {
    if (err.message.includes('UNIQUE')) return res.status(400).json({ error: 'Email already registered' });
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase().trim());
    if (!user || !(await bcrypt.compare(password, user.password_hash)))
      return res.status(401).json({ error: 'Invalid email or password' });
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ success: true, token, user: { email: user.email, vip_expires_at: user.vip_expires_at } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', authenticate, (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
  const user = db.prepare('SELECT email, vip_expires_at FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ success: true, user });
});

// ── Stripe checkout ───────────────────────────────────────────────────────────
app.post('/api/checkout/create-session', authenticate, async (req, res) => {
  if (!stripe) return res.status(503).json({ error: 'Payments not configured yet. Add STRIPE_SECRET_KEY to .env' });
  if (!req.user) return res.status(401).json({ error: 'You must be logged in to purchase' });
  const plan = VIP_PLANS[req.body.plan];
  if (!plan) return res.status(400).json({ error: 'Invalid plan' });
  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{ price_data: { currency: 'usd', product_data: { name: `JFilms VIP — ${plan.label}` }, unit_amount: plan.price }, quantity: 1 }],
      mode: 'payment',
      success_url: `http://localhost:5176/account?success=1`,
      cancel_url: `http://localhost:5176/vip`,
      metadata: { userId: req.user.id, plan: req.body.plan, days: plan.days },
    });
    res.json({ url: session.url });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Decode Flixtor's encrypted video source response
function decodeFlixtor(encoded) {
  const rot13 = encoded.replace(/[a-zA-Z]/g, c => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
  });
  const decoded = Buffer.from(rot13, 'base64').toString('latin1');
  let result = '';
  for (let i = 0; i < decoded.length; i++) {
    const p = decoded.charCodeAt(i);
    result += (p >= 33 && p <= 126)
      ? String.fromCharCode(33 + (p + 14) % 94)
      : decoded[i];
  }
  return result;
}

// Parse psearch HTML
function parsePsearchHtml(html) {
  const $ = cheerio.load(html);
  const results = [];
  $('.search-result[data-href]').each((_, el) => {
    const href = $(el).attr('data-href') || '';
    const parts = href.split('/').filter(Boolean);
    const type = parts[1] === 'tv' ? 'tv' : 'movie';
    const id = parts[2];
    const slug = parts[3];
    const imgPath = $(el).find('img').attr('data-img') || '';
    const title = $(el).find('.title').text().trim();
    const year = $(el).find('.caption').first().text().replace(/\D/g, '').substring(0, 4);
    const ratingText = $(el).find('.fa-star').parent().text().trim();
    const rating = ratingText.match(/[\d.]+/)?.[0] || 'N/A';
    if (id && title) results.push({ id, slug, type, title, year, rating, poster: imgPath ? `${IMG_BASE}${imgPath}` : null });
  });
  return results;
}

// Server status — free slot count
const SERVER_CAPACITY = { total: 50, free: 50 };
app.get('/api/status', (req, res) => {
  res.json({
    serverFull: SERVER_CAPACITY.free <= 0,
    freeSlots: SERVER_CAPACITY.free,
    totalSlots: SERVER_CAPACITY.total,
  });
});

// Movie/Show info (description, year, rating, country)
app.get('/api/info/:type/:id', async (req, res) => {
  try {
    const { type, id } = req.params;
    const typeChar = type === 'tv' ? 't' : 'm';
    const url = `${FLIXTOR}/ajax/info/${typeChar}/${id}`;
    const resp = await fetch(url, {
      headers: { ...HEADERS, 'X-Requested-With': 'XMLHttpRequest', 'Referer': 'https://flixtor.to/' },
    });
    const html = await resp.text();
    const $ = cheerio.load(html);
    const description = $('.d-flex.mt-1.mx-2').text().trim();
    const title = $('.poptitle').text().trim();
    const dateText = $('.fa-calendar').parent().text().trim();
    const yearMatch = dateText.match(/\b(19|20)\d{2}\b/);
    const year = yearMatch ? yearMatch[0] : '';
    const ratingText = $('.fa-star').parent().text().trim();
    const rating = ratingText.match(/[\d.]+/)?.[0] || '';
    const country = $('.popcountry').text().replace(/\s+/g, ' ').trim();
    res.json({ success: true, title, description, year, rating, country });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Search Flixtor — runs multiple psearch variations for better coverage
app.get('/api/search', async (req, res) => {
  try {
    const { q, type } = req.query;
    if (!q) return res.status(400).json({ success: false, error: 'Missing query' });

    // Build query variations: full query, each word individually, first two words
    const words = q.trim().split(/\s+/).filter(w => w.length > 1);
    const queries = [...new Set([
      q,
      ...words,
      words.slice(0, 2).join(' '),
      words.slice(0, 3).join(' '),
    ])].filter(Boolean);

    const seen = new Set();
    const all = [];
    await Promise.all(queries.map(async variant => {
      try {
        const resp = await fetch(`${FLIXTOR}/ajax/psearch?q=${encodeURIComponent(variant)}`, { headers: HEADERS });
        parsePsearchHtml(await resp.text()).forEach(item => {
          if (!seen.has(item.id)) { seen.add(item.id); all.push(item); }
        });
      } catch { /* skip */ }
    }));

    // Sort: exact title match first, then partial match, then by rating
    const qLow = q.toLowerCase();
    all.sort((a, b) => {
      const aExact = a.title.toLowerCase() === qLow ? 0 : a.title.toLowerCase().startsWith(qLow) ? 1 : 2;
      const bExact = b.title.toLowerCase() === qLow ? 0 : b.title.toLowerCase().startsWith(qLow) ? 1 : 2;
      if (aExact !== bExact) return aExact - bExact;
      return (parseFloat(b.rating) || 0) - (parseFloat(a.rating) || 0);
    });

    const filtered = type && type !== 'multi' ? all.filter(r => r.type === type) : all;
    res.json({ success: true, results: filtered, total: filtered.length });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get video source
app.get('/api/source/:type/:id', authenticate, async (req, res) => {
  try {
    const { type, id } = req.params;
    const { season = 1, episode = 1, year } = req.query;

    if (contentRequiresVip(year)) {
      const userRow = req.user ? db.prepare('SELECT vip_expires_at FROM users WHERE id = ?').get(req.user.id) : null;
      if (!isVip(userRow)) {
        return res.json({ success: false, vipOnly: true, requiresLogin: !req.user });
      }
    }
    const apiType = type === 'tv' ? 'e' : 'm';
    const path = type === 'tv'
      ? `${FLIXTOR}/ajax/v4/${apiType}/${id}/${season}/${episode}`
      : `${FLIXTOR}/ajax/v4/${apiType}/${id}`;
    const watchUrl = type === 'tv'
      ? `${FLIXTOR}/watch/tv/${id}/season-${season}/episode-${episode}`
      : `${FLIXTOR}/watch/movie/${id}/`;
    const resp = await fetch(path, {
      headers: { ...HEADERS, 'Referer': watchUrl },
    });
    const raw = await resp.text();
    if (raw.includes('VIP Only') || raw.includes('alert-info')) {
      return res.json({ success: false, vipOnly: true, error: 'VIP only content' });
    }
    const decoded = decodeFlixtor(raw.trim());
    let parsed;
    try { parsed = JSON.parse(decoded); } catch { parsed = { raw: decoded }; }

    // Fetch HLS master manifest to detect available qualities
    if (parsed.file && parsed.file.includes('.m3u8')) {
      try {
        const m3u8Resp = await fetch(parsed.file, { headers: { 'Referer': 'https://flixtor.to/' } });
        const m3u8Text = await m3u8Resp.text();
        const qualityMatches = [...m3u8Text.matchAll(/NAME=(\d+p)/g)].map(m => m[1]);
        if (qualityMatches.length > 0) {
          const order = ['2160p','1080p','720p','480p','360p','240p'];
          parsed.qualities = qualityMatches;
          parsed.bestQuality = order.find(q => qualityMatches.includes(q)) || qualityMatches[0];
        }
      } catch { /* quality detection optional */ }
    }

    res.json({ success: true, data: parsed });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── Flixtor Catalog ───────────────────────────────────────────────────────────
function parseCatalogHtml(html) {
  const $ = cheerio.load(html);
  const results = [];
  $('[data-href]').each((_, el) => {
    const href = $(el).attr('data-href') || '';
    const parts = href.split('/').filter(Boolean);
    if (parts[0] !== 'watch') return;
    const type = parts[1] === 'tv' ? 'tv' : 'movie';
    const id = parts[2];
    const slug = parts[3];
    const img = $(el).find('img.card-img-top').first();
    const title = img.attr('alt') || '';
    const poster = img.attr('src') || '';
    const year = $(el).find('.badge-info').first().text().trim();
    const ratingText = $(el).find('.fa-star').parent().text().trim();
    const rating = parseFloat(ratingText.match(/[\d.]+/)?.[0]) || 0;
    if (id && title) results.push({ id, slug, type, title, year, rating, poster: poster || null });
  });
  return results;
}

const CATALOG_HEADERS = {
  ...HEADERS,
  'Accept': 'text/html,application/xhtml+xml',
};

async function fetchCatalogPage(mediaType, page, sort = 'latest', filters = {}) {
  const sortKey = sort === 'rated' ? 'best' : sort === 'name' ? 'name' : 'latest';
  const from = filters.from || 1800;
  const to = filters.to || 2099;
  const rating = filters.rating || 0;
  const genre = filters.genre || 'all';
  const url = `${FLIXTOR}/ajax/show/${mediaType}/all/from/${from}/to/${to}/rating/${rating}/votes/0/language/all/type/all/genre/${genre}/${sortKey}/page/${page}`;
  const resp = await fetch(url, { headers: CATALOG_HEADERS });
  if (!resp.ok) throw new Error(`Catalog fetch failed: ${resp.status}`);
  return parseCatalogHtml(await resp.text());
}

// Parse home page listhome HTML (cflip card structure)
function parseListhomeHtml(html) {
  const $ = cheerio.load(html);
  const results = [];
  const seen = new Set();
  $('[data-href]').each((_, el) => {
    const href = $(el).attr('data-href') || '';
    const parts = href.split('/').filter(Boolean);
    if (parts[0] !== 'watch') return;
    const type = parts[1] === 'tv' ? 'tv' : 'movie';
    const id = parts[2];
    if (!id || seen.has(id)) return;
    seen.add(id);
    const slug = parts[3];
    const img = $(el).find('img').first();
    const title = img.attr('alt') || $(el).find('.card-footer, .h4, .h5, .m-0.h5').first().text().trim();
    const poster = img.attr('src') || '';
    const year = $(el).find('.badge-info, .badge').first().text().replace(/\D/g, '').substring(0, 4);
    const ratingMatch = $(el).text().match(/Rated:\s*([\d.]+)/);
    const rating = ratingMatch ? parseFloat(ratingMatch[1]) : 0;
    if (id && title) results.push({ id, slug, type, title, year, rating, poster: poster || null });
  });
  return results;
}

async function fetchListhome(section, tab) {
  const url = `${FLIXTOR}/ajax/listhome/${section}/${tab}`;
  const resp = await fetch(url, {
    headers: { ...CATALOG_HEADERS, 'Referer': 'https://flixtor.to/home' },
  });
  if (!resp.ok) throw new Error(`listhome ${resp.status}`);
  return parseListhomeHtml(await resp.text());
}

// Home sections — mirrors Flixtor's home page exactly
// tab options for movies/tv: new | p | p7 | d | r
app.get('/api/home', async (req, res) => {
  try {
    const movieTab = req.query.movieTab || 'new';
    const tvTab = req.query.tvTab || 'new';
    const [movies, tv] = await Promise.all([
      movieTab === 'skip' ? Promise.resolve([]) : fetchListhome('m', movieTab),
      tvTab === 'skip' ? Promise.resolve([]) : fetchListhome('t', tvTab),
    ]);
    res.json({ success: true, movies, tv });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Trending — first page of latest movies + TV
app.get('/api/trending', async (req, res) => {
  try {
    const [movies, tv] = await Promise.all([
      fetchCatalogPage('movies', 1, 'latest'),
      fetchCatalogPage('tvshows', 1, 'latest'),
    ]);
    res.json({ success: true, movies: movies.slice(0, 20), tv: tv.slice(0, 20) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Movies catalog — proxies Flixtor's real paginated catalog (2060+ pages)
app.get('/api/movies', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const sort = req.query.sort || 'latest';
    const filters = { from: req.query.from, to: req.query.to, rating: req.query.rating, genre: req.query.genre };
    const results = await fetchCatalogPage('movies', page, sort, filters);
    res.json({ success: true, results, totalPages: 2060, page });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// TV Shows catalog — proxies Flixtor's real paginated catalog (267+ pages)
app.get('/api/tv', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const sort = req.query.sort || 'latest';
    const filters = { from: req.query.from, to: req.query.to, rating: req.query.rating, genre: req.query.genre };
    const results = await fetchCatalogPage('tvshows', page, sort, filters);
    res.json({ success: true, results, totalPages: 267, page });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Chrome-like HTTPS agent to pass TLS fingerprinting
const chromeAgent = new https.Agent({
  ciphers: [
    'TLS_AES_128_GCM_SHA256',
    'TLS_AES_256_GCM_SHA384',
    'TLS_CHACHA20_POLY1305_SHA256',
    'ECDHE-ECDSA-AES128-GCM-SHA256',
    'ECDHE-RSA-AES128-GCM-SHA256',
    'ECDHE-ECDSA-AES256-GCM-SHA384',
    'ECDHE-RSA-AES256-GCM-SHA384',
    'ECDHE-ECDSA-CHACHA20-POLY1305',
    'ECDHE-RSA-CHACHA20-POLY1305',
  ].join(':'),
  honorCipherOrder: false,
  minVersion: 'TLSv1.2',
});

// Stream proxy — fetches m3u8/segments from CDN with proper headers, rewrites URLs
app.get('/proxy-stream', async (req, res) => {
  const url = req.query.url;
  if (!url) return res.status(400).send('Missing url');

  const streamHeaders = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': '*/*',
    'Accept-Language': 'en-US,en;q=0.9',
    'Accept-Encoding': 'gzip, deflate, br',
    'Referer': 'https://flixtor.to/',
    'Origin': 'https://flixtor.to',
    'sec-ch-ua': '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"',
    'sec-ch-ua-mobile': '?0',
    'sec-ch-ua-platform': '"Windows"',
    'sec-fetch-dest': 'empty',
    'sec-fetch-mode': 'cors',
    'sec-fetch-site': 'cross-site',
  };

  const agent = url.startsWith('https') ? chromeAgent : new http.Agent();

  try {
    const upstream = await fetch(url, { headers: streamHeaders, agent });
    if (!upstream.ok) return res.status(upstream.status).send(`Upstream ${upstream.status}`);

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', '*');

    const ct = upstream.headers.get('content-type') || '';
    res.setHeader('Content-Type', ct);

    const isM3u8 = url.includes('.m3u8') || ct.includes('mpegurl');

    if (isM3u8) {
      const text = await upstream.text();
      const parsed = new URL(url);
      const origin = parsed.origin;
      const base = url.substring(0, url.lastIndexOf('/') + 1);

      const resolveUrl = (line) => {
        if (line.startsWith('http')) return line;
        if (line.startsWith('/')) return origin + line;
        return base + line;
      };

      const rewritten = text.split('\n').map(line => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) return line;
        const host = process.env.RENDER_EXTERNAL_URL || `http://localhost:${PORT}`;
        return `${host}/proxy-stream?url=${encodeURIComponent(resolveUrl(trimmed))}`;
      }).join('\n');

      res.send(rewritten);
    } else {
      upstream.body.pipe(res);
    }
  } catch (err) {
    res.status(500).send('Proxy error: ' + err.message);
  }
});

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', version: 'restored-v3-absolute' }));


// Serve React frontend
app.use(express.static(path.resolve(__dirname, 'dist')));
app.get('*', (req, res) => {
  res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
});

console.log('__dirname:', __dirname);
console.log('cwd:', process.cwd());
if (fs.existsSync(path.resolve(__dirname, 'dist/index.html'))) {
  console.log('Frontend dist/index.html found');
} else {
  console.log('Frontend dist/index.html NOT FOUND');
}

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
