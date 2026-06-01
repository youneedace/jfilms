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
import { HfInference } from '@huggingface/inference';
// import puppeteer from 'puppeteer';
let puppeteer = null;
const loadPuppeteer = async () => {
  if (puppeteer) return puppeteer;
  try {
    puppeteer = (await import('puppeteer')).default;
    return puppeteer;
  } catch (e) {
    console.warn('Puppeteer could not be loaded. Browser scraping disabled.');
    return null;
  }
};
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn, execSync, execFileSync, execFile } from 'child_process';
import { promisify } from 'util';
const execFileAsync = promisify(execFile);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3002;
const JWT_SECRET = process.env.JWT_SECRET || 'jflix-secret-key';
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || '';
const URL_KEY = crypto.createHash('sha256').update(JWT_SECRET + '-url-enc').digest().slice(0, 32);

const stripe = STRIPE_SECRET_KEY ? new Stripe(STRIPE_SECRET_KEY) : null;
const hf = process.env.HUGGINGFACE_TOKEN ? new HfInference(process.env.HUGGINGFACE_TOKEN) : new HfInference();

// Global State
let serverFull = false;
const liveVisitors = new Map();

// Performance Cache
const cache = new Map();
const CACHE_TIME = 10 * 60 * 1000; // 10 minutes

function getCache(key) {
  const item = cache.get(key);
  if (item && Date.now() - item.time < CACHE_TIME) return item.data;
  return null;
}

function setCache(key, data) {
  cache.set(key, { data, time: Date.now() });
}

function encryptUrl(p) { const iv = crypto.randomBytes(12); const c = crypto.createCipheriv('aes-256-gcm', URL_KEY, iv); const enc = Buffer.concat([c.update(p, 'utf8'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64url'); }
function decryptUrl(t) { const b = Buffer.from(t, 'base64url'); const iv = b.slice(0, 12); const tag = b.slice(12, 28); const enc = b.slice(28); const d = crypto.createDecipheriv('aes-256-gcm', URL_KEY, iv); d.setAuthTag(tag); return Buffer.concat([d.update(enc), d.final()]).toString('utf8'); }

const db = new Database('./jflix.db');
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT, 
    email TEXT UNIQUE NOT NULL, 
    password_hash TEXT NOT NULL, 
    vip_expires_at INTEGER DEFAULT NULL, 
    created_at INTEGER DEFAULT (unixepoch())
  );
  CREATE TABLE IF NOT EXISTS activity (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    detail TEXT NOT NULL,
    timestamp INTEGER DEFAULT (unixepoch())
  );
`);

const isVip = (u) => u && u.vip_expires_at && u.vip_expires_at > Math.floor(Date.now() / 1000);
const contentRequiresVip = (y) => { if (!y) return false; return parseInt(y) < new Date().getFullYear() - 1; };

const authenticate = (req, res, next) => {
  const t = req.headers.authorization?.split(' ')[1];
  if (!t) { req.user = null; return next(); }
  try { req.user = jwt.verify(t, JWT_SECRET); } catch { req.user = null; }
  next();
};

const FLIXTOR = 'https://flixtor.to';
const TMDB_API_KEY = '2dca580c2a14b55200e784d157207b4d'; // Free public TMDB API key
const TMDB_BASE = 'https://api.themoviedb.org/3';
const IMG_BASE = 'https://img.xcdn.to/t/p/w500';
const HEADERS_BASE = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', 'Accept': 'application/json, text/javascript, */*; q=0.01', 'Accept-Language': 'en-US,en;q=0.9', 'X-Requested-With': 'XMLHttpRequest', 'Origin': 'https://flixtor.to', 'Referer': 'https://flixtor.to/' };

function getCookie() { try { return JSON.parse(fs.readFileSync('./cookies.json', 'utf8')).cookieString || ''; } catch { return ''; } }

let browserInstance = null;
async function getBrowser() {
  const p = await loadPuppeteer();
  if (!p) return null;
  if (!browserInstance) {
    try {
      browserInstance = await p.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
      });
    } catch (e) {
      console.warn('Puppeteer launch failed:', e.message);
      return null;
    }
  }
  return browserInstance;
}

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
  return {
    id: item.id.toString(),
    type: type || (item.first_air_date ? 'tv' : 'movie'),
    title: item.title || item.name,
    year: (item.release_date || item.first_air_date || '').split('-')[0],
    rating: item.vote_average?.toFixed(1) || 'N/A',
    poster: item.poster_path ? `https://image.tmdb.org/t/p/w342${item.poster_path}` : 'https://placehold.co/300x450/1a1a1a/666?text=No+Poster'
  };
}

async function puppeteerFetch(url) {
  try {
    console.log(`Puppeteer fetching: ${url}`);
    const browser = await getBrowser();
    if (!browser) {
      console.warn('Puppeteer not available, skipping fetch');
      return '';
    }
    const page = await browser.newPage();
    console.log('Page created');
    
    // Set cookies
    const cookies = [
      { name: '_clrnc', value: 'ec3a5f2f9eeec64388f87900d24af9ef', domain: '.flixtor.to' },
      { name: 'cf_clearance', value: 'cVfvG.NT9ytIeMfyRFDXgHwUyyva.xpUz3WK7UwhMWc-1780294674-1.2.1.1-sSnPOdRMV3uA1r8IkczAzKU5frb22ab32S6A_.2VEwyx7s6CkaOmRTbhaP7PNv8Emsu.0DXInWUiWQNd._VuDqyhLwxDd3HncobqJ55JTXz5aH02ouoL0AgBDLXb.0A_vPd82leApOCe.aDUNDZtrcQfnXE4kq_aM9rSBuBN5laKDuxs_BTf4z0x4TTy7W4NEJq1b7IP13bido1y2dyPFbf2ZDTA83LeYRfMBFulfY8k43sGXZmQBbEcdlK7n7gnJFPWibnZ_mmaRQjNoJYut461Dj0Ws9LgvMgVRWkPEZXfv0mAyLfBzx49_yDDudcPlv2ZkCPv3CBkIXdIkLT2ZQ', domain: '.flixtor.to' }
    ];
    await page.setCookie(...cookies);
    
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    console.log('Page loaded');
    const html = await page.content();
    console.log(`HTML length: ${html?.length || 0}, first 500 chars: ${html?.substring(0, 500) || 'empty'}`);
    await page.close();
    return html;
  } catch (e) {
    console.error('Puppeteer fetch error:', e);
    return '';
  }
}

async function refreshCookies() {
  console.log('Attempting to refresh Flixtor cookies using Puppeteer...');
  const browser = await getBrowser();
  if (!browser) return false;

  try {
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    
    // Set a long timeout for Cloudflare challenge
    await page.goto(FLIXTOR, { waitUntil: 'networkidle2', timeout: 60000 });
    
    // Wait a few seconds for any challenges to resolve
    await new Promise(r => setTimeout(r, 5000));
    
    const cookies = await page.cookies();
    const cookieString = cookies.map(c => `${c.name}=${c.value}`).join('; ');
    
    if (cookieString.includes('cf_clearance')) {
      fs.writeFileSync('./cookies.json', JSON.stringify({ cookieString }));
      console.log('Successfully refreshed Flixtor cookies!');
      await page.close();
      return true;
    }
    
    await page.close();
    return false;
  } catch (e) {
    console.error('Cookie refresh failed:', e.message);
    return false;
  }
}

async function fetchWithPuppeteer(url) {
  console.log(`Using Puppeteer fallback for: ${url}`);
  const browser = await getBrowser();
  if (!browser) return '';
  
  try {
    const page = await browser.newPage();
    // Hide Puppeteer from detection
    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => false });
    });
    // Set a very realistic desktop user agent
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36');
    await page.setViewport({ width: 1920, height: 1080 });
    
    // Set existing cookies
    const currentCookies = getCookie();
    if (currentCookies) {
      const parsedCookies = currentCookies.split('; ').filter(c => c.includes('=')).map(c => {
        const [name, ...val] = c.trim().split('=');
        return { name, value: val.join('='), domain: '.flixtor.to', path: '/' };
      });
      if (parsedCookies.length > 0) await page.setCookie(...parsedCookies);
    }

    // Attempt to load the page
    await page.goto(url, { waitUntil: 'networkidle0', timeout: 45000 });
    
    // Wait for Cloudflare "Just a moment" to disappear if it's there
    await new Promise(r => setTimeout(r, 5000));
    
    let content = await page.content();
    
    // Check if we are still blocked
    if (content.includes('Just a moment...') || content.includes('challenge-platform')) {
      console.log('Detected challenge in Puppeteer, waiting longer...');
      await new Promise(r => setTimeout(r, 10000));
      content = await page.content();
    }

    // If it's a catalog page, wait for items to load
    if (!url.includes('/ajax/')) {
      try {
        await page.waitForSelector('.card, .cflip, .poptitle', { timeout: 5000 });
        content = await page.content();
      } catch (e) {}
    }
    
    // If it's an AJAX call returning JSON, we need to extract it
    if (url.includes('/ajax/')) {
      const bodyText = await page.evaluate(() => document.body.innerText);
      await page.close();
      // Ensure the text looks like JSON
      if (bodyText.trim().startsWith('{') || bodyText.trim().startsWith('[')) return bodyText;
      return content; // Fallback to full HTML if not JSON
    }
    
    await page.close();
    return content;
  } catch (e) {
    console.error(`Puppeteer fetch failed for ${url}:`, e.message);
    return '';
  }
}

async function curlFetch(url, ex = {}, retry = true) {
  const currentCookies = getCookie();
  const args = ['-s', '-L', '--compressed', '--max-time', '30', '-H', `Cookie: ${currentCookies}`];
  for (const [k, v] of Object.entries({ ...HEADERS_BASE, ...ex })) { args.push('-H', `${k}: ${v}`); }
  args.push(url);
  
  try { 
    const { stdout } = await execFileAsync('curl', args, { maxBuffer: 10 * 1024 * 1024 });
    
    // Check if we hit a provider block / Cloudflare challenge
    if (retry && (stdout.includes('Just a moment...') || stdout.includes('challenge-platform') || stdout.length < 500 || stdout.length > 15000)) {
      console.log(`Provider block or invalid length (${stdout.length}) detected in curlFetch, trying Puppeteer...`);
      const puppeteerResult = await fetchWithPuppeteer(url);
      if (puppeteerResult && puppeteerResult.length > 10) return puppeteerResult;
      
      console.log('Puppeteer fallback failed, triggering cookie refresh...');
      const refreshed = await refreshCookies();
      if (refreshed) {
        return await curlFetch(url, ex, false); // Retry once with new cookies
      }
    }
    
    return stdout;
  } catch (e) { 
    console.error(`Curl error fetching ${url}:`, e.message);
    return ''; 
  }
}

async function curlFetchWithProxy(url, proxyUrl, ex = {}, retry = true) {
  const currentCookies = getCookie();
  const args = ['-s', '-L', '--compressed', '--max-time', '30', '-x', proxyUrl, '-H', `Cookie: ${currentCookies}`];
  for (const [k, v] of Object.entries({ ...HEADERS_BASE, ...ex })) { args.push('-H', `${k}: ${v}`); }
  args.push(url);
  try { 
    const { stdout } = await execFileAsync('curl', args, { maxBuffer: 10 * 1024 * 1024 });
    
    if (retry && (stdout.includes('Just a moment...') || stdout.includes('challenge-platform') || stdout.length < 500 || stdout.length > 15000)) {
      console.log(`Provider block or invalid length (${stdout.length}) detected in curlFetchWithProxy, trying Puppeteer...`);
      const puppeteerResult = await fetchWithPuppeteer(url);
      if (puppeteerResult && puppeteerResult.length > 10) return puppeteerResult;

      console.log('Provider block detected in curlFetchWithProxy, triggering cookie refresh...');
      const refreshed = await refreshCookies();
      if (refreshed) {
        return await curlFetchWithProxy(url, proxyUrl, ex, false);
      }
    }
    
    return stdout;
  } catch (e) { 
    console.error(`Proxy Curl error:`, e.message);
    return ''; 
  }
}

function decodeFlixtor(e, shift = 14) {
  try {
    const r = e.replace(/[a-zA-Z]/g, c => String.fromCharCode(((c.charCodeAt(0) - (c <= 'Z' ? 65 : 97) + 13) % 26) + (c <= 'Z' ? 65 : 97)));
    const d = Buffer.from(r, 'base64').toString('latin1');
    let res = ''; for (let i = 0; i < d.length; i++) { const p = d.charCodeAt(i); res += (p >= 33 && p <= 126) ? String.fromCharCode(33 + (p + shift) % 94) : d[i]; }
    return res;
  } catch (err) {
    return '';
  }
}

function parseCatalog(html) {
  if (!html) return [];
  const $ = cheerio.load(html); const res = []; const seen = new Set();
  $('[data-href], a[href*="/watch/"], .search-result, .card, .cflip').each((_, el) => {
    const h = $(el).attr('data-href') || $(el).attr('href') || '';
    if (!h.includes('/watch/')) return;
    const p = h.split('/').filter(Boolean); const idx = p.indexOf('watch');
    if (idx === -1) return;
    const type = p[idx + 1] === 'tv' ? 'tv' : 'movie'; const id = p[idx + 2];
    if (!id || seen.has(id)) return; seen.add(id);
    const title = ($(el).find('img').attr('alt') || $(el).find('.title, .card-title, .h5, .poptitle, .movie-title').first().text().trim())
      .replace(/ - Flixtor\.to/g, '')
      .replace(/Flixtor\.to/g, '')
      .replace(/watch.*on.*flixtor\.to/gi, '')
      .trim();
    let poster = $(el).find('img').attr('src') || $(el).find('img').attr('data-src') || $(el).find('img').attr('data-img') || '';
    if (poster.startsWith('//')) poster = 'https:' + poster;
    
    // Try multiple ways to extract the year
    let year = $(el).find('.badge-info').first().text().trim().match(/\b(19|20)\d{2}\b/)?.[0];
    if (!year) year = $(el).find('.badge').first().text().trim().match(/\b(19|20)\d{2}\b/)?.[0];
    if (!year) year = $(el).attr('data-year');
    if (!year) year = $(el).find('.card-text').first().text().trim().match(/\b(19|20)\d{2}\b/)?.[0];
    if (!year) year = $(el).find('.t12').first().text().trim().match(/\b(19|20)\d{2}\b/)?.[0];
    if (!year) year = $(el).text().match(/\b(19|20)\d{2}\b/)?.[0];
    if (!year) {
      // Try to extract from the URL path
      const urlMatch = h.match(/\/(\d{4})/);
      if (urlMatch) year = urlMatch[1];
    }
    if (!year) year = 'N/A';
    
    const rating = $(el).text().match(/Rated:\s*([\d.]+)/)?.[1] || 'N/A';
    if (id && title) res.push({ id, type, title, year, rating, poster: poster || null });
  });
  console.log(`Scraped ${res.length} items`);
  return res;
}

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.json());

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

app.get('/api/info/:type/:id', async (req, res) => {
  try {
    let { type, id } = req.params;
    let url = type === 'tv' ? `${FLIXTOR}/watch/tv/${id}/any` : `${FLIXTOR}/watch/movie/${id}/any`;
    let html = await curlFetch(url, { 'Referer': 'https://flixtor.to/' });
    
    // If ID looks like TMDB (shorter than 8 digits) or Flixtor returns block, try searching
    if (!html || html.length < 20000 || id.length < 8) {
      console.log(`ID ${id} looks like TMDB or Flixtor blocked, searching...`);
      // Get title from TMDB first to search Flixtor accurately
      const tmdbType = type === 'tv' ? 'tv' : 'movie';
      const tmdbInfo = await fetchTMDB(`/${tmdbType}/${id}`);
      if (tmdbInfo && (tmdbInfo.title || tmdbInfo.name)) {
        const query = tmdbInfo.title || tmdbInfo.name;
        console.log(`Searching Flixtor for: ${query}`);
        const searchHtml = await curlFetch(`${FLIXTOR}/ajax/psearch?q=${encodeURIComponent(query)}`);
        const searchResults = parseCatalog(searchHtml);
        const match = searchResults.find(r => r.type === type);
        if (match) {
          console.log(`Found Flixtor match for ${query}: ${match.id}`);
          id = match.id;
          url = type === 'tv' ? `${FLIXTOR}/watch/tv/${id}/any` : `${FLIXTOR}/watch/movie/${id}/any`;
          html = await curlFetch(url, { 'Referer': 'https://flixtor.to/' });
        }
      }
    }

    if (!html) return res.status(503).json({ success: false });
    const $ = cheerio.load(html);
    let title = $('.poptitle, h1, title').first().text().trim().replace(/ - Flixtor\.to/g, ' on JFilms.net').replace(/Flixtor\.to/g, 'JFilms.net');
    
    // Check if title is generic/block page
    if (!title || title.length < 3 || title.toUpperCase().includes('JUST A MOMENT') || title.toUpperCase().includes('TV SHOWS FOR FREE')) {
      title = '';
    }

    let desc = '';
    $('.moreless-content, .description, #description, .desc').each((_, el) => { const t = $(el).text().trim().replace(/watch.*on.*flixtor\.to/gi, 'watch on JFilms.net').replace(/flixtor\.to/gi, 'JFilms.net'); if (t.length > 20) { desc = t; return false; } });
    
    // Force TMDB for title/desc if Flixtor returns garbage
    if (!title || !desc || desc.length < 20) {
      console.log(`Flixtor info incomplete for ${type}/${id}, using TMDB...`);
      const tmdbType = type === 'tv' ? 'tv' : 'movie';
      // Search by ID or title if we have one
      let tmdbInfo;
      if (id.length > 15) { // Likely a TMDB ID
        tmdbInfo = await fetchTMDB(`/${tmdbType}/${id}`);
      }
      
      if (!tmdbInfo || tmdbInfo.status_code === 34) {
        // Fallback to searching if ID direct fetch fails
        const searchData = await fetchTMDB(`/search/${tmdbType}`, { query: title || id });
        if (searchData.results && searchData.results.length > 0) tmdbInfo = searchData.results[0];
      }

      if (tmdbInfo) {
        title = tmdbInfo.title || tmdbInfo.name || title;
        desc = tmdbInfo.overview || desc;
      }
    }

    const allGenres = $('.popgenre, .genres').text().split(',').map(g => g.trim()).filter(Boolean);
    const priorityGenres = ['Action', 'Comedy', 'Drama', 'Horror', 'Thriller', 'Sci-Fi', 'Adventure', 'Animation', 'Crime', 'Mystery', 'Romance', 'Fantasy'];
    const uniqueGenres = [...new Set(allGenres)];
    const genres = uniqueGenres.filter(g => priorityGenres.includes(g)).slice(0, 4);

    const ratingText = $('.fa-star').parent().text().trim().replace(/IMDb|Rated:|/gi, '').trim();
    const rating = ratingText.match(/[\d.]+/)?.[0] || 'N/A';
    const resObj = { success: true, title, description: desc, year: html.match(/\b(19|20)\d{2}\b/)?.[0] || '', rating, genres: genres.length > 0 ? genres : uniqueGenres.slice(0, 4) };
    if (type === 'tv') {
      const em = {}; const ms = {};
      $('.rowclick.eplist, [data-epid]').each((_, el) => {
        const s = parseInt($(el).attr('data-pes')) || parseInt($(el).attr('data-season'));
        const e = parseInt($(el).attr('data-pep')) || parseInt($(el).attr('data-episode'));
        const epid = $(el).attr('data-epid') || $(el).attr('data-id');
        if (s && e && epid) { em[`${s}-${e}`] = epid; ms[s] = Math.max(ms[s] || 0, e); }
      });
      if (Object.keys(em).length === 0) {
        const matches = html.matchAll(/data-pes="(\d+)"\s+data-pep="(\d+)"\s+data-epid="([^"]+)"/g);
        for (const match of matches) {
          const s = parseInt(match[1]); const e = parseInt(match[2]); const epid = match[3];
          em[`${s}-${e}`] = epid; ms[s] = Math.max(ms[s] || 0, e);
        }
      }
      resObj.episodeMap = em; resObj.maxEpisodesPerSeason = ms; resObj.seasons = Object.keys(ms).length;
    }
    res.json(resObj);
  } catch (err) { res.status(500).json({ success: false }); }
});

app.get('/api/search', async (req, res) => {
  try {
    const html = await curlFetch(`${FLIXTOR}/ajax/psearch?q=${encodeURIComponent(req.query.q)}`);
    res.json({ success: true, results: parseCatalog(html) });
  } catch (err) { res.status(500).json({ success: false }); }
});

app.get('/api/source/:type/:id', authenticate, async (req, res) => {
  try {
    let { type, id } = req.params; const { season = 1, episode = 1, epid: queryEpid, year } = req.query;
    
    // If ID looks like TMDB ID, we must find the real Flixtor ID first
    if (id.length < 8) {
      console.log(`Source request with TMDB ID ${id}, finding Flixtor ID...`);
      const tmdbType = type === 'tv' ? 'tv' : 'movie';
      const tmdbInfo = await fetchTMDB(`/${tmdbType}/${id}`);
      if (tmdbInfo && (tmdbInfo.title || tmdbInfo.name)) {
        const query = tmdbInfo.title || tmdbInfo.name;
        const searchHtml = await curlFetch(`${FLIXTOR}/ajax/psearch?q=${encodeURIComponent(query)}`);
        const searchResults = parseCatalog(searchHtml);
        const match = searchResults.find(r => r.type === type);
        if (match) {
          console.log(`Mapped TMDB ID ${id} to Flixtor ID ${match.id}`);
          id = match.id;
        }
      }
    }

    let isVipUser = false;
    if (req.user) { isVipUser = isVip(db.prepare('SELECT vip_expires_at FROM users WHERE id = ?').get(req.user.id)); }
    
    // Check if content is older than 6 months and user is not VIP
    if (!isVipUser) {
      let contentYear = year ? parseInt(year) : null;
      
      // If year not provided, fetch info to get the year
      if (!contentYear) {
        const infoUrl = type === 'tv' ? `${FLIXTOR}/watch/tv/${id}/any` : `${FLIXTOR}/watch/movie/${id}/any`;
        const infoHtml = await curlFetch(infoUrl, { 'Referer': 'https://flixtor.to/' });
        if (infoHtml) {
          const yearMatch = infoHtml.match(/\b(19|20)\d{2}\b/);
          if (yearMatch) contentYear = parseInt(yearMatch[0]);
        }
      }
      
      // Calculate 6 months ago date
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
      
      // Check if content is older than 6 months
      if (contentYear) {
        const contentDate = new Date(contentYear, 0, 1); // Default to Jan 1 of the content year
        if (contentDate < sixMonthsAgo) {
          const errorMsg = 'This content was released over 6 months ago and requires VIP membership to view. VIP membership helps support our servers and keeps the site running without advertisements.';
          console.log(`VIP restriction triggered for ${type}/${id}, returning error: ${errorMsg}`);
          return res.status(403).json({ 
            success: false, 
            vipOnly: true, 
            error: errorMsg 
          });
        }
      }
    }
    
    let epid = queryEpid;
    if (type === 'tv' && !epid) {
      // Get info to get episode map
      const infoUrl = `${FLIXTOR}/watch/tv/${id}/any`;
      const infoHtml = await curlFetch(infoUrl, { 'Referer': 'https://flixtor.to/' });
      if (infoHtml) {
        const $d = cheerio.load(infoHtml);
        epid = $d(`.rowclick.eplist[data-pes="${season}"][data-pep="${episode}"]`).attr('data-epid');
        // Fallback: try to find any epid for this season/episode
        if (!epid) {
          $d('.rowclick.eplist').each((_, el) => {
            const s = parseInt($d(el).attr('data-pes'));
            const e = parseInt($d(el).attr('data-pep'));
            if (s === parseInt(season) && e === parseInt(episode)) {
              epid = $d(el).attr('data-epid');
            }
          });
        }
        console.log(`TV Source: id=${id}, s=${season}, e=${episode}, epid=${epid || 'not found'}`);
      }
    }

    let path;
    let raw;
    if (type === 'tv') {
      // Try epid URL first, then fallback to season/episode URL
      if (epid) {
        path = `${FLIXTOR}/ajax/v4/e/${epid}`;
        raw = await curlFetch(path, { 'Referer': 'https://flixtor.to/' });
        console.log(`Fetched epid: ${path}, raw length: ${raw?.length || 0}`);
      }
      // Fallback to season/episode URL if epid fails or not found
      if (!raw || raw.length < 100) {
        path = `${FLIXTOR}/ajax/v4/e/${id}/${season}/${episode}`;
        raw = await curlFetch(path, { 'Referer': 'https://flixtor.to/' });
        console.log(`Fetched fallback: ${path}, raw length: ${raw?.length || 0}`);
        
        // If fallback returns HTML error page, log the actual HTML content
        if (raw && raw.length > 100 && raw.length < 2000 && raw.includes('<div')) {
          console.log(`Fallback returned HTML for ${type}/${id} S${season}E${episode}`);
          console.log(`HTML content (first 500 chars): ${raw.substring(0, 500)}`);
          console.log(`Full HTML content: ${raw}`);
          
          console.log(`Trying watch page extraction for ${type}/${id}`);
          const watchUrl = `${FLIXTOR}/watch/tv/${id}/any/season-${season}/episode-${episode}`;
          const watchHtml = await curlFetch(watchUrl, { 'Referer': 'https://flixtor.to/' });
          if (watchHtml && watchHtml.length > 1000) {
            console.log(`Watch page fetched, length: ${watchHtml.length}`);
            // Try to extract video URL from multiple patterns
            const patterns = [
              /file['":]\s*['"]([^'"]+)['"]/,
              /source['":]\s*['"]([^'"]+)['"]/,
              /url['":]\s*['"]([^'"]+)['"]/,
              /https:\/\/[^"'\s]+\.m3u8[^"'\s]*/,
              /https:\/\/[^"'\s]+xcdn\.to[^"'\s]*/
            ];
            
            for (const pattern of patterns) {
              const match = watchHtml.match(pattern);
              if (match && match[1] && match[1].includes('http')) {
                console.log(`Found video URL with pattern: ${match[1].substring(0, 50)}...`);
                raw = JSON.stringify({ file: match[1] });
                break;
              }
            }
            
            // If still not found, try to find in script tags
            if (!raw.includes('file')) {
              const $w = cheerio.load(watchHtml);
              $w('script').each((i, el) => {
                const scriptContent = $w(el).html();
                if (scriptContent && (scriptContent.includes('file:') || scriptContent.includes('.m3u8'))) {
                  const fileMatch = scriptContent.match(/file['":]\s*['"]([^'"]+)['"]/) || scriptContent.match(/(https:\/\/[^"'\s]+\.m3u8[^"'\s]*)/);
                  if (fileMatch && fileMatch[1]) {
                    console.log(`Found video URL in script: ${fileMatch[1].substring(0, 50)}...`);
                    raw = JSON.stringify({ file: fileMatch[1] });
                  }
                }
              });
            }
          }
        }
      }
    } else {
      path = `${FLIXTOR}/ajax/v4/m/${id}`;
      raw = await curlFetch(path, { 'Referer': 'https://flixtor.to/' });
    }

    if (!raw || raw.length < 10) {
      console.log(`Provider block detected for ${type}/${id}, path: ${path}`);
      return res.status(503).json({ success: false, error: 'Provider block' });
    }
    if (raw.includes('VIP Only') && !isVipUser) return res.json({ success: false, vipOnly: true, error: 'This content requires VIP membership. VIP membership helps support our servers and keeps the site running without advertisements.' });

    // Try parsing raw data first (might not be encrypted)
    let parsed;
    let usedDecryption = false;
    
    // For TV shows with short responses, try different decryption approaches
    if (type === 'tv' && raw.length < 2000 && raw.length > 100) {
      console.log(`Short response for TV show, trying alternative decryption for ${type}/${id}`);
      try {
        parsed = JSON.parse(raw);
        console.log(`Parsed raw JSON for ${type}/${id} (short response)`);
      } catch {
        try {
          const r = raw.replace(/[a-zA-Z]/g, c => String.fromCharCode(((c.charCodeAt(0) - (c <= 'Z' ? 65 : 97) + 13) % 26) + (c <= 'Z' ? 65 : 97)));
          const d = Buffer.from(r, 'base64').toString('utf8');
          parsed = JSON.parse(d);
          console.log(`Parsed with ROT13+base64 for ${type}/${id}`);
          usedDecryption = true;
        } catch {
          // Try multiple shifts as Flixtor sometimes rotates them
          for (const shift of [14, 15, 13, 16]) {
            const attempt = decodeFlixtor(raw.trim(), shift);
            try {
              const p = JSON.parse(attempt);
              if (p && (p.file || p.url)) {
                parsed = p;
                console.log(`Decryption successful with shift ${shift} for ${type}/${id} (TV)`);
                break;
              }
            } catch (e) {}
          }

          if (!parsed) {
            console.log(`Failed to parse decrypted JSON for TV show ${type}/${id} with any shift. Raw length: ${raw.length}`);
            return res.status(503).json({ success: false, error: `Could not load video source - episode not available` });
          }
          usedDecryption = true;
        }
      }
    } else {
      try {
        parsed = JSON.parse(raw);
        console.log(`Parsed raw JSON for ${type}/${id}`);
      } catch {
        console.log(`Raw not JSON, trying decryption for ${type}/${id}`);
        // Try multiple shifts as Flixtor sometimes rotates them
        let decoded = '';
        for (const shift of [14, 15, 13, 16]) {
          const attempt = decodeFlixtor(raw.trim(), shift);
          try {
            const p = JSON.parse(attempt);
            if (p && (p.file || p.url)) {
              parsed = p;
              decoded = attempt;
              console.log(`Decryption successful with shift ${shift} for ${type}/${id}`);
              break;
            }
          } catch (e) {}
        }

        if (!parsed) {
          console.log(`Failed to parse decrypted JSON for ${type}/${id} with any shift. Raw length: ${raw.length}`);
          return res.status(503).json({ success: false, error: `Could not load video source - ${type === 'tv' ? 'movie' : 'episode'} not available` });
        }
        usedDecryption = true;
      }
    }
    
    // Ensure parsed is defined
    if (!parsed) {
      console.log(`Parsed is undefined for ${type}/${id}`);
      return res.status(503).json({ success: false, error: 'Could not load video source - episode not available' });
    }
    
    console.log(`Parsed for ${type}/${id}, has file: ${!!parsed.file}, usedDecryption: ${usedDecryption}`);
    
    if (!parsed.file || parsed.file.length < 10) {
      console.log(`No valid file found for ${type}/${id}`);
      return res.status(503).json({ success: false, error: 'This episode requires VIP membership on Flixtor. Try the first 3 episodes of Season 1 which are free.' });
    }
    
    if (parsed.file) {
      if (parsed.file.includes('.m3u8')) {
        const m3u8Text = await curlFetch(parsed.file, { 'Referer': 'https://flixtor.to/' });
        const matches = [...m3u8Text.matchAll(/NAME=(\d+p)/g)].map(m => m[1]);
        if (matches.length > 0) { parsed.qualities = matches; parsed.bestQuality = ['2160p','1080p','720p','480p'].find(q => matches.includes(q)) || matches[0]; }
      }
      parsed.file = `/proxy-stream?t=${encryptUrl(parsed.file)}`;
    }
    
    res.json({ success: true, data: parsed });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

const PROXY_URL = process.env.PROXY_URL || ''; // Set this to your proxy URL, e.g., 'http://username:password@proxy-host:port'

app.get('/api/movies', async (req, res) => {
  try {
    const page = req.query.page || 1;
    let html = '';
    if (PROXY_URL) {
      if (page == 1) {
        html = await curlFetchWithProxy(`${FLIXTOR}/movies`, PROXY_URL, { 'Referer': 'https://flixtor.to/' });
      } else {
        html = await curlFetchWithProxy(`${FLIXTOR}/movies?page=${page}`, PROXY_URL, { 'Referer': 'https://flixtor.to/' });
      }
    } else {
      if (page == 1) {
        html = await curlFetch(`${FLIXTOR}/movies`, { 'Referer': 'https://flixtor.to/' });
      } else {
        html = await curlFetch(`${FLIXTOR}/movies?page=${page}`, { 'Referer': 'https://flixtor.to/' });
      }
    }
    console.log(`Movies page ${page}: html length = ${html?.length || 0}`);
    let results = parseCatalog(html).filter(item => item.type === 'movie');
    
    // Fallback to TMDB
    if (results.length === 0) {
      const tmdbData = await fetchTMDB('/movie/popular', { page });
      results = tmdbData.results.map(i => transformTMDB(i, 'movie'));
    }

    res.json({ success: true, results, totalPages: 2060, page: parseInt(page) });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

app.get('/api/tv', async (req, res) => {
  try {
    const page = req.query.page || 1;
    let html = '';
    if (PROXY_URL) {
      if (page == 1) {
        html = await curlFetchWithProxy(`${FLIXTOR}/tv-shows`, PROXY_URL, { 'Referer': 'https://flixtor.to/' });
      } else {
        html = await curlFetchWithProxy(`${FLIXTOR}/tv-shows?page=${page}`, PROXY_URL, { 'Referer': 'https://flixtor.to/' });
      }
    } else {
      if (page == 1) {
        html = await curlFetch(`${FLIXTOR}/tv-shows`, { 'Referer': 'https://flixtor.to/' });
      } else {
        html = await curlFetch(`${FLIXTOR}/tv-shows?page=${page}`, { 'Referer': 'https://flixtor.to/' });
      }
    }
    console.log(`TV page ${page}: html length = ${html?.length || 0}`);
    let results = parseCatalog(html).filter(item => item.type === 'tv');

    // Fallback to TMDB
    if (results.length === 0) {
      const tmdbData = await fetchTMDB('/tv/popular', { page });
      results = tmdbData.results.map(i => transformTMDB(i, 'tv'));
    }

    res.json({ success: true, results, totalPages: 267, page: parseInt(page) });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

app.get('/api/home', async (req, res) => {
  try {
    const cached = getCache('home');
    if (cached) return res.json({ success: true, ...cached });

    let m_html, t_html;
    if (PROXY_URL) {
      [m_html, t_html] = await Promise.all([
        curlFetchWithProxy(`${FLIXTOR}/movies`, PROXY_URL, { 'Referer': 'https://flixtor.to/' }), 
        curlFetchWithProxy(`${FLIXTOR}/tv-shows`, PROXY_URL, { 'Referer': 'https://flixtor.to/' })
      ]);
    } else {
      [m_html, t_html] = await Promise.all([
        curlFetch(`${FLIXTOR}/movies`, { 'Referer': 'https://flixtor.to/' }), 
        curlFetch(`${FLIXTOR}/tv-shows`, { 'Referer': 'https://flixtor.to/' })
      ]);
    }
    
    let movies = parseCatalog(m_html).filter(item => item.type === 'movie').slice(0, 12);
    let tv = parseCatalog(t_html).filter(item => item.type === 'tv').slice(0, 12);

    // Fallback to TMDB
    if (movies.length === 0) {
      const tmdbData = await fetchTMDB('/movie/popular');
      movies = tmdbData.results.map(i => transformTMDB(i, 'movie')).slice(0, 12);
    }
    if (tv.length === 0) {
      const tmdbData = await fetchTMDB('/tv/popular');
      tv = tmdbData.results.map(i => transformTMDB(i, 'tv')).slice(0, 12);
    }

    setCache('home', { movies, tv });
    res.json({ success: true, movies, tv });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

app.get('/api/recommendations/:type/:id', async (req, res) => {
  try {
    const { type, id } = req.params;
    const { genre, title } = req.query;
    
    let results = [];
    const seen = new Set();
    
    // Try multiple strategies to find related content
    if (genre) {
      // Search by genre
      const searchHtml = await curlFetch(`${FLIXTOR}/ajax/psearch?q=${encodeURIComponent(genre)}`);
      const genreResults = parseCatalog(searchHtml)
        .filter(item => item.type === type && item.id !== id)
        .slice(0, 8);
      genreResults.forEach(r => { if (!seen.has(r.id)) { seen.add(r.id); results.push(r); }});
    }
    
    if (title && results.length < 12) {
      // Extract key words from title for better matching
      const words = title.split(/\s+/).filter(w => w.length > 3).slice(0, 2);
      if (words.length > 0) {
        const searchQuery = words.join(' ');
        const titleHtml = await curlFetch(`${FLIXTOR}/ajax/psearch?q=${encodeURIComponent(searchQuery)}`);
        const titleResults = parseCatalog(titleHtml)
          .filter(item => item.type === type && item.id !== id && !seen.has(item.id))
          .slice(0, 6);
        titleResults.forEach(r => { if (!seen.has(r.id)) { seen.add(r.id); results.push(r); }});
      }
    }
    
    // Fallback: fetch from catalog if still need more results
    if (results.length < 12) {
      const catalogUrl = type === 'tv' ? `${FLIXTOR}/tv-shows` : `${FLIXTOR}/movies`;
      const html = await curlFetch(catalogUrl, { 'Referer': 'https://flixtor.to/' });
      const catalogResults = parseCatalog(html)
        .filter(item => item.type === type && item.id !== id && !seen.has(item.id))
        .slice(0, 12 - results.length);
      catalogResults.forEach(r => { if (!seen.has(r.id)) { seen.add(r.id); results.push(r); }});
    }
    
    res.json({ success: true, results: results.slice(0, 12) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/proxy-stream', async (req, res) => {
  const url = req.query.t ? decryptUrl(req.query.t) : req.query.url;
  if (!url) return res.status(400).send('No URL');

  const headers = {
    'User-Agent': HEADERS_BASE['User-Agent'],
    'Referer': 'https://flixtor.to/',
    'Cookie': getCookie()
  };

  try {
    if (url.includes('.m3u8')) {
      const response = await fetch(url, { headers });
      const text = await response.text();
      const base = url.substring(0, url.lastIndexOf('/') + 1);
      const rew = text.split('\n').map(l => {
        if (!l.trim() || l.startsWith('#')) return l;
        const full = l.startsWith('http') ? l : (l.startsWith('/') ? new URL(url).origin + l : base + l);
        return `/proxy-stream?url=${encodeURIComponent(full)}`;
      }).join('\n');
      res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
      res.setHeader('Cache-Control', 'public, max-age=60');
      return res.send(rew);
    } else {
      // Native high-speed stream piping
      const response = await fetch(url, { headers });
      res.setHeader('Content-Type', response.headers.get('content-type') || 'video/mp2t');
      res.setHeader('Content-Length', response.headers.get('content-length'));
      res.setHeader('Cache-Control', 'public, max-age=3600');
      response.body.pipe(res);
    }
  } catch (e) {
    console.error('Stream proxy error:', e.message);
    if (!res.headersSent) res.status(500).send('Stream error');
  }
});

app.get('/health', (req, res) => res.json({ status: 'ok', version: 'v12-fixed' }));

// Heartbeat endpoint to track live visitors
app.post('/api/heartbeat', (req, res) => {
  const ip = req.ip || req.connection.remoteAddress || 'unknown';
  const path = req.body.path || '/';
  const userAgent = req.headers['user-agent'] || '';
  
  // Simple device/browser detection
  const device = /Mobile|Android|iPhone/i.test(userAgent) ? 'Mobile' : 'Desktop';
  let browser = 'Unknown';
  if (userAgent.includes('Chrome')) browser = 'Chrome';
  else if (userAgent.includes('Firefox')) browser = 'Firefox';
  else if (userAgent.includes('Safari')) browser = 'Safari';
  
  let os = 'Unknown';
  if (userAgent.includes('Windows')) os = 'Windows';
  else if (userAgent.includes('Mac')) os = 'MacOS';
  else if (userAgent.includes('Linux')) os = 'Linux';
  else if (userAgent.includes('Android')) os = 'Android';
  else if (userAgent.includes('iOS')) os = 'iOS';
  
  const visitorData = {
    ip,
    path,
    lastSeen: Date.now(),
    device,
    browser,
    os,
    referrer: req.headers.referer || ''
  };
  
  liveVisitors.set(ip, visitorData);
  res.json({ success: true });
});

// Admin endpoints
const isAdmin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  // Check if user is admin (you might want to add an admin field to users table)
  // For now, allow any authenticated user to access admin panel
  next();
};

app.get('/api/admin/stats', authenticate, isAdmin, (req, res) => {
  const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
  const vipUsers = db.prepare('SELECT COUNT(*) as count FROM users WHERE vip_expires_at > ?').get(Math.floor(Date.now() / 1000)).count;
  const recentSignups = db.prepare('SELECT COUNT(*) as count FROM users WHERE created_at > ?').get(Math.floor(Date.now() / 1000) - 86400).count;
  const totalSlots = 50;
  const freeSlots = totalSlots - liveVisitors.size;
  
  res.json({
    success: true,
    activeVisitors: liveVisitors.size,
    totalUsers,
    vipUsers,
    recentSignups,
    serverFull,
    freeSlots,
    totalSlots
  });
});

app.get('/api/admin/users', authenticate, isAdmin, (req, res) => {
  const users = db.prepare('SELECT id, email, vip_expires_at, created_at FROM users ORDER BY created_at DESC LIMIT 100').all();
  res.json({ success: true, users });
});

app.get('/api/admin/visitors', authenticate, isAdmin, (req, res) => {
  const visitors = Array.from(liveVisitors.values());
  res.json({ success: true, visitors });
});

app.get('/api/admin/activity', authenticate, isAdmin, (req, res) => {
  const activity = db.prepare('SELECT type, detail, timestamp FROM activity ORDER BY timestamp DESC LIMIT 50').all();
  res.json({ success: true, activity });
});

app.post('/api/admin/toggle-server', authenticate, isAdmin, (req, res) => {
  serverFull = !serverFull;
  db.prepare('INSERT INTO activity (type, detail) VALUES (?, ?)').run('server', serverFull ? 'Server set to FULL' : 'Server set to OPEN');
  res.json({ success: true, serverFull });
});

app.post('/api/admin/grant-vip', authenticate, isAdmin, (req, res) => {
  const { userId, days } = req.body;
  const expiresAt = Math.floor(Date.now() / 1000) + (days * 86400);
  db.prepare('UPDATE users SET vip_expires_at = ? WHERE id = ?').run(expiresAt, userId);
  db.prepare('INSERT INTO activity (type, detail) VALUES (?, ?)').run('user', `Granted VIP to user ${userId} for ${days} days`);
  res.json({ success: true });
});

app.post('/api/admin/revoke-vip', authenticate, isAdmin, (req, res) => {
  const { userId } = req.body;
  db.prepare('UPDATE users SET vip_expires_at = NULL WHERE id = ?').run(userId);
  db.prepare('INSERT INTO activity (type, detail) VALUES (?, ?)').run('user', `Revoked VIP from user ${userId}`);
  res.json({ success: true });
});

app.post('/api/admin/flixtor-cookies', authenticate, isAdmin, (req, res) => {
  const { cf_clearance, _clrnc, vipLogin } = req.body;
  try {
    const cookieString = `cf_clearance=${cf_clearance}; _clrnc=${_clrnc}${vipLogin ? `; vipLogin=${vipLogin}` : ''}`;
    fs.writeFileSync('./cookies.json', JSON.stringify({ cookieString }));
    db.prepare('INSERT INTO activity (type, detail) VALUES (?, ?)').run('cookies', 'Updated Flixtor cookies');
    res.json({ success: true });
  } catch (err) {
    res.json({ success: false, error: err.message });
  }
});

// Stripe checkout endpoints
const PLAN_DAYS = {
  '30d': 30,
  '90d': 90,
  '180d': 180,
  '2yr': 730
};

const PLAN_PRICES = {
  '30d': 1000,  // $10.00
  '90d': 2000,  // $20.00
  '180d': 4000, // $40.00
  '2yr': 6000   // $60.00
};

app.post('/api/checkout/create-session', authenticate, async (req, res) => {
  if (!stripe) {
    return res.status(500).json({ error: 'Stripe is not configured. Please set STRIPE_SECRET_KEY environment variable.' });
  }
  
  const { plan } = req.body;
  const days = PLAN_DAYS[plan];
  const price = PLAN_PRICES[plan];
  
  if (!days || !price) {
    return res.status(400).json({ error: 'Invalid plan' });
  }
  
  const origin = req.headers.origin || req.headers.referer?.split('/').slice(0, 3).join('/') || 'http://localhost:5173';
  
  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: {
            name: `JFilms VIP - ${days} Days`,
            description: `VIP access for ${days} days`
          },
          unit_amount: price
        },
        quantity: 1
      }],
      mode: 'payment',
      success_url: `${origin}/vip?success=true`,
      cancel_url: `${origin}/vip?canceled=true`,
      metadata: {
        userId: req.user.id.toString(),
        plan: plan,
        days: days.toString()
      }
    });
    
    res.json({ url: session.url });
  } catch (err) {
    console.error('Stripe checkout error:', err);
    res.status(500).json({ error: 'Failed to create checkout session: ' + err.message });
  }
});

app.post('/api/checkout/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  if (!stripe || !STRIPE_WEBHOOK_SECRET) {
    console.error('Stripe webhook: Missing configuration');
    return res.status(500).json({ error: 'Webhook not configured' });
  }
  
  const sig = req.headers['stripe-signature'];
  let event;
  
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).json({ error: 'Invalid signature' });
  }
  
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const { userId, plan, days } = session.metadata;
    
    try {
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
      if (user) {
        const now = Math.floor(Date.now() / 1000);
        const currentExpiry = user.vip_expires_at || now;
        const newExpiry = Math.max(currentExpiry, now) + (parseInt(days) * 86400);
        
        db.prepare('UPDATE users SET vip_expires_at = ? WHERE id = ?').run(newExpiry, userId);
        db.prepare('INSERT INTO activity (type, detail) VALUES (?, ?)').run('purchase', `User ${userId} purchased ${plan} plan for ${days} days`);
        console.log(`VIP granted to user ${userId} for ${days} days (expires at ${newExpiry})`);
      }
    } catch (err) {
      console.error('Error granting VIP:', err);
    }
  }
  
  res.json({ received: true });
});

// AI Image Editing Endpoints
app.post('/api/ai-edit', async (req, res) => {
  try {
    const { image, prompt, mode = 'text-to-image' } = req.body;
    
    if (!prompt) {
      return res.status(400).json({ success: false, error: 'Prompt is required' });
    }

    console.log(`AI Edit Request: mode=${mode}`);
    
    let result;
    if (mode === 'text-to-image') {
      // Use Pollinations.ai - free, no API key required
      const encodedPrompt = encodeURIComponent(prompt);
      const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=512&height=512&seed=${Math.random()}&nologo=true`;
      
      const response = await fetch(imageUrl);
      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }
      
      result = Buffer.from(await response.arrayBuffer());
    } else if (mode === 'image-to-image') {
      if (!image) {
        return res.status(400).json({ success: false, error: 'Image is required for image-to-image mode' });
      }
      // For image-to-image, we'll use text-to-image with the prompt
      const encodedPrompt = encodeURIComponent(prompt);
      const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=512&height=512&seed=${Math.random()}&nologo=true`;
      
      const response = await fetch(imageUrl);
      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }
      
      result = Buffer.from(await response.arrayBuffer());
    } else {
      return res.status(400).json({ success: false, error: 'Invalid mode' });
    }

    // Convert result to base64
    const base64Result = result.toString('base64');
    const dataUrl = `data:image/png;base64,${base64Result}`;

    res.json({ success: true, result: dataUrl });
  } catch (err) {
    console.error('AI Edit Error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.use(express.static(path.resolve(__dirname, 'dist')));
app.get('*', (req, res) => res.sendFile(path.resolve(__dirname, 'dist', 'index.html')));
app.listen(PORT, () => console.log(`Live on ${PORT}`));
