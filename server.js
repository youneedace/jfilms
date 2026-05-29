import fs from 'fs';
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';
import * as cheerio from 'cheerio';
import https from 'https';
import http from 'http';
import crypto from 'crypto';
import Database from 'better-sqlite3';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import Stripe from 'stripe';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn, execSync, execFileSync } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'jflix-secret-key';

// URL encryption — hides upstream URLs from the browser
const URL_KEY = crypto.createHash('sha256').update(JWT_SECRET + '-url-enc').digest().slice(0, 32);
function encryptUrl(plainUrl) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', URL_KEY, iv);
  const enc = Buffer.concat([cipher.update(plainUrl, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString('base64url');
}
function decryptUrl(token) {
  const buf = Buffer.from(token, 'base64url');
  const iv = buf.slice(0, 12);
  const tag = buf.slice(12, 28);
  const enc = buf.slice(28);
  const decipher = crypto.createDecipheriv('aes-256-gcm', URL_KEY, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(enc), decipher.final()]).toString('utf8');
}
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
  // Allow content from last 2 years to be free
  if (y >= currentYear - 1) return false;
  return true;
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

const HEADERS_BASE = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/javascript, */*; q=0.01',
  'Accept-Language': 'en-US,en;q=0.9',
  'X-Requested-With': 'XMLHttpRequest',
  'Origin': 'https://flixtor.to',
  'Referer': 'https://flixtor.to/',
};

function getFlixtorCookie() {
  try {
    const data = JSON.parse(fs.readFileSync('./cookies.json', 'utf8'));
    return data.cookieString || '';
  } catch (e) {
    return '_clrnc=3abba7c177d070ecb1238eadf3308262';
  }
}

const HEADERS = new Proxy({ ...HEADERS_BASE }, {
  get(target, prop) {
    if (prop === 'Cookie') return getFlixtorCookie();
    return target[prop];
  },
  ownKeys(target) {
    return [...Object.keys(target), 'Cookie'];
  },
  getOwnPropertyDescriptor(target, prop) {
    if (prop === 'Cookie') return { configurable: true, enumerable: true, value: getFlixtorCookie() };
    return Object.getOwnPropertyDescriptor(target, prop);
  },
});

function curlFetch(url, extraHeaders = {}) {
  const cookie = getFlixtorCookie();
  const allHeaders = { ...HEADERS_BASE, Cookie: cookie, ...extraHeaders };
  const args = ['-s', '-L', '--compressed', '--max-time', '15'];
  for (const [k, v] of Object.entries(allHeaders)) {
    args.push('-H', `${k}: ${v}`);
  }
  args.push(url);
  try {
    const result = execFileSync('curl', args, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
    return result;
  } catch (e) {
    console.error(`[curlFetch] Error for ${url.substring(0, 60)}: ${e.message}`);
    throw new Error(`curlFetch failed: ${e.message}`);
  }
}

const TMDB_BASE = 'https://api.themoviedb.org/3';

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
    const url = type === 'tv'
      ? `${FLIXTOR}/watch/tv/${id}/any-slug/season-1/episode-1`
      : `${FLIXTOR}/watch/movie/${id}/any-slug`;
    
    console.log(`[Scraper] Fetching info from: ${url}`);
    const html = curlFetch(url, { 'Referer': 'https://flixtor.to/' });
    const $ = cheerio.load(html);
    
    const title = $('.poptitle, h1, .movie-title').first().text().trim() || $('title').text().replace(' - Flixtor.to', '').trim();
    
    // Improved description scraping with multiple fallbacks
    let description = '';
    const descSelectors = [
      '.d-flex.mt-1.mx-2', 
      '.description', 
      '#description', 
      '.desc', 
      '.text-muted.mt-2',
      '.p-3.lh-lg',
      '.col-12.mt-2'
    ];
    
    for (const selector of descSelectors) {
      const text = $(selector).text().trim();
      if (text && text.length > 10) {
        description = text;
        break;
      }
    }

    const dateText = $('.fa-calendar').parent().text().trim();
    const yearMatch = dateText.match(/\b(19|20)\d{2}\b/);
    const year = yearMatch ? yearMatch[0] : '';
    const ratingText = $('.fa-star').parent().text().trim();
    const rating = ratingText.match(/[\d.]+/)?.[0] || '';
    const country = $('.popcountry').text().replace(/\s+/g, ' ').trim();
    const genres = $('.popgenre, .genres').text().split(',').map(g => g.trim()).filter(Boolean);

    console.log(`[Scraper] Info success for ${title}: desc=${description.substring(0, 30)}...`);
    const info = { success: true, title, description, year, rating, country, genres };

    if (type === 'tv') {
      const episodeMap = {};
      const maxEpisodesPerSeason = {};
      
      $('.rowclick.eplist').each((_, el) => {
        const s = parseInt($(el).attr('data-pes'));
        const e = parseInt($(el).attr('data-pep'));
        const epid = $(el).attr('data-epid');
        if (s && e && epid) {
          episodeMap[`${s}-${e}`] = epid;
          maxEpisodesPerSeason[s] = Math.max(maxEpisodesPerSeason[s] || 0, e);
        }
      });

      if (Object.keys(episodeMap).length === 0) {
        const matches = html.matchAll(/data-pes="(\d+)"\s+data-pep="(\d+)"\s+data-epid="([^"]+)"/g);
        for (const match of matches) {
          const s = parseInt(match[1]);
          const e = parseInt(match[2]);
          const epid = match[3];
          episodeMap[`${s}-${e}`] = epid;
          maxEpisodesPerSeason[s] = Math.max(maxEpisodesPerSeason[s] || 0, e);
        }
      }

      info.episodeMap = episodeMap;
      info.maxEpisodesPerSeason = maxEpisodesPerSeason;
      info.seasons = Object.keys(maxEpisodesPerSeason).length;
      console.log(`[Scraper] Found ${Object.keys(episodeMap).length} real episodes for ${title} on Flixtor.to`);
    }

    res.json(info);
  } catch (err) {
    console.error(`[Scraper Error] ${err.message}`);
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

    let userIsVip = false;
    if (req.user) {
      const userRow = db.prepare('SELECT vip_expires_at FROM users WHERE id = ?').get(req.user.id);
      userIsVip = isVip(userRow);
    }

    console.log(`[Source] User VIP Status: ${userIsVip} (User: ${req.user?.email || 'Guest'})`);

    if (contentRequiresVip(year) && !userIsVip) {
      console.log(`[Source] Content requires VIP (Year: ${year}). User is not VIP.`);
      return res.json({ success: false, vipOnly: true, requiresLogin: !req.user });
    }

    const apiType = type === 'tv' ? 'e' : 'm';
    let { epid } = req.query;

    if (type === 'tv' && !epid) {
      try {
        const discoverUrl = `${FLIXTOR}/watch/tv/${id}/any/season-${season}/episode-${episode}`;
        const discHtml = curlFetch(discoverUrl, { 'Referer': 'https://flixtor.to/' });
        const $d = cheerio.load(discHtml);
        const found = $d(`.rowclick.eplist[data-pes="${season}"][data-pep="${episode}"]`).attr('data-epid');
        if (found) epid = found;
      } catch (e) {
        console.error(`[Auto-Discovery] Failed: ${e.message}`);
      }
    }

    const path = type === 'tv'
      ? `${FLIXTOR}/ajax/v4/${apiType}/${id}/${season}/${episode}`
      : `${FLIXTOR}/ajax/v4/${apiType}/${id}`;
    
    const watchUrl = type === 'tv'
      ? `${FLIXTOR}/watch/tv/${id}/any-slug/season-${season}/episode-${episode}`
      : `${FLIXTOR}/watch/movie/${id}/any-slug`;
    const raw = curlFetch(path, { 'Referer': watchUrl });
    
    if (raw.includes('VIP Only') || raw.includes('alert-info')) {
      return res.json({ success: false, vipOnly: true, error: 'VIP only content' });
    }
    const decoded = decodeFlixtor(raw.trim());
    let parsed;
    try { parsed = JSON.parse(decoded); } catch { parsed = { raw: decoded }; }

    if (parsed.file && parsed.file.includes('.m3u8')) {
      try {
        const m3u8Text = curlFetch(parsed.file, { 'Referer': 'https://flixtor.to/' });
        const qualityMatches = [...m3u8Text.matchAll(/NAME=(\d+p)/g)].map(m => m[1]);
        if (qualityMatches.length > 0) {
          const order = ['2160p','1080p','720p','480p','360p','240p'];
          parsed.qualities = qualityMatches;
          parsed.bestQuality = order.find(q => qualityMatches.includes(q)) || qualityMatches[0];
        }
      } catch (e) {
        console.error(`[Manifest Error] ${e.message}`);
      }
    }

    if (parsed.file) {
      parsed.file = `/proxy-stream?t=${encryptUrl(parsed.file)}`;
    }

    if (parsed.tracks && Array.isArray(parsed.tracks)) {
      parsed.tracks = parsed.tracks.map(t => ({
        ...t,
        file: t.file ? `/proxy-subs?t=${encryptUrl(t.file)}` : t.file,
      }));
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
  const seen = new Set();
  
  $('[data-href], a[href*="/watch/"]').each((_, el) => {
    const href = $(el).attr('data-href') || $(el).attr('href') || '';
    const parts = href.split('/').filter(Boolean);
    if (!parts.includes('watch')) return;
    
    // Find ID from parts
    const watchIdx = parts.indexOf('watch');
    const type = parts[watchIdx + 1] === 'tv' ? 'tv' : 'movie';
    const id = parts[watchIdx + 2];
    if (!id || seen.has(id)) return;
    seen.add(id);

    const slug = parts[watchIdx + 3] || '';
    const img = $(el).find('img').first();
    const title = img.attr('alt') || $(el).find('.title, .card-title, .h5').first().text().trim();
    const poster = img.attr('src') || img.attr('data-src') || img.attr('data-img') || '';
    
    // Improved metadata scraping for catalog
    const year = $(el).find('.badge-info, .year, .badge').first().text().replace(/\D/g, '').substring(0, 4);
    const ratingText = $(el).find('.fa-star').parent().text().trim();
    const rating = parseFloat(ratingText.match(/[\d.]+/)?.[0]) || 0;
    
    if (id && title) {
      results.push({ id, slug, type, title, year, rating, poster: poster || null });
    }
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
  const html = curlFetch(url, { 'Referer': 'https://flixtor.to/' });
  return parseCatalogHtml(html);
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
    if (id && title) results.push({ id, slug, type, title, year, poster: poster || null });
  });
  return results;
}

async function fetchListhome(section, tab) {
  const url = `${FLIXTOR}/ajax/listhome/${section}/${tab}`;
  const html = curlFetch(url, { 'Referer': 'https://flixtor.to/home' });
  return parseListhomeHtml(html);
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

// Stream proxy
app.get('/proxy-stream', async (req, res) => {
  const token = req.query.t;
  const directUrl = req.query.url;
  if (!token && !directUrl) return res.status(400).send('Missing token');

  try {
    const url = token ? decryptUrl(token) : directUrl;
    const isM3u8 = url.includes('.m3u8');
    
    const streamHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': '*/*',
      'Accept-Language': 'en-US,en;q=0.9',
      'Referer': 'https://flixtor.to/',
      'Origin': 'https://flixtor.to',
    };

    if (isM3u8) {
      const text = curlFetch(url, streamHeaders);
      if (!text) return res.status(403).send('Blocked by Cloudflare');

      const origin = new URL(url).origin;
      const base = url.substring(0, url.lastIndexOf('/') + 1);

      const resolveUrl = (line) => {
        if (line.startsWith('http')) return line;
        if (line.startsWith('/')) return origin + line;
        return base + line;
      };

      const rewritten = text.split('\n').map(line => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) return line;
        return `/proxy-stream?url=${encodeURIComponent(resolveUrl(trimmed))}`;
      }).join('\n');

      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
      res.send(rewritten);
    } else {
      const args = ['-s', '-L', '--max-time', '30'];
      for (const [k, v] of Object.entries(streamHeaders)) {
        args.push('-H', `${k}: ${v}`);
      }
      args.push(url);

      const child = spawn('curl', args);
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Content-Type', 'video/mp2t');
      child.stdout.pipe(res);
      child.stderr.on('data', () => {});
    }
  } catch (err) {
    console.error(`[Proxy Error] ${err.message}`);
    res.status(500).send('Proxy error');
  }
});

// Subtitle proxy
app.get('/proxy-subs', async (req, res) => {
  const token = req.query.t;
  if (!token) return res.status(400).send('Missing token');
  try {
    const url = decryptUrl(token);
    const args = ['-s', '-L', '--max-time', '15', '-H', `User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36`, '-H', 'Referer: https://flixtor.to/', url];
    const buffer = execFileSync('curl', args);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'text/vtt');
    res.send(buffer);
  } catch (err) {
    res.status(500).send('Proxy error');
  }
});

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', version: 'restored-v4-scraping' }));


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
