import fs from 'fs';
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
let puppeteer;
try {
  const pExtra = (await import('puppeteer-extra')).default;
  const StealthPlugin = (await import('puppeteer-extra-plugin-stealth')).default;
  pExtra.use(StealthPlugin());
  puppeteer = pExtra;
  console.log('[Puppeteer] Using puppeteer-extra with stealth plugin');
} catch (e) {
  try {
    puppeteer = (await import('puppeteer')).default;
    console.log('[Puppeteer] Using standard puppeteer (no stealth)');
  } catch (e2) {
    try {
      puppeteer = (await import('puppeteer-core')).default;
    } catch (e3) {
      console.warn('[Puppeteer] Not available - stream extraction will use HTTP fallback');
    }
  }
}
import fetch from 'node-fetch';
import crypto from 'crypto';
import * as cheerio from 'cheerio';
import Database from 'better-sqlite3';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import Stripe from 'stripe';
import nodemailer from 'nodemailer';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer } from 'http';
import { Server } from 'socket.io';
import multer from 'multer';
import http from 'http';
import https from 'https';
import { spawn, execSync, execFileSync, execFile } from 'child_process';

// Persistent Keep-Alive connection pool agents
const keepAliveHttpsAgent = new https.Agent({
  keepAlive: true,
  maxSockets: 128,
  maxFreeSockets: 16,
  timeout: 60000,
  freeSocketTimeout: 30000
});

const keepAliveHttpAgent = new http.Agent({
  keepAlive: true,
  maxSockets: 128,
  maxFreeSockets: 16,
  timeout: 60000,
  freeSocketTimeout: 30000
});

const getAgent = (urlStr) => {
  try {
    return String(urlStr).startsWith('https') ? keepAliveHttpsAgent : keepAliveHttpAgent;
  } catch (e) {
    return keepAliveHttpsAgent;
  }
};

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const HLS_CACHE_DIR = path.resolve(__dirname, 'uploads', 'hls_cache');
if (!fs.existsSync(HLS_CACHE_DIR)) {
  fs.mkdirSync(HLS_CACHE_DIR, { recursive: true });
}

// Global handlers to prevent server crashes on unhandled errors/rejections
process.on('uncaughtException', (err) => {
  console.error('CRITICAL: Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('CRITICAL: Unhandled Rejection at:', promise, 'reason:', reason);
});

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);
const PORT = process.env.PORT || 3002;
const JWT_SECRET = process.env.JWT_SECRET || 'jflix-secret-key';
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || '';

const stripe = STRIPE_SECRET_KEY ? new Stripe(STRIPE_SECRET_KEY) : null;

// Email Transporter Configuration for sending VIP keys/receipts
const SMTP_HOST = process.env.SMTP_HOST || 'mail.jfilms.net';
const SMTP_PORT = parseInt(process.env.SMTP_PORT || '465');
const SMTP_SECURE = process.env.SMTP_SECURE !== 'false'; // defaults to true (SSL) for 465
const SMTP_USER = process.env.SMTP_USER || 'support@jfilms.net';
const SMTP_PASS = process.env.SMTP_PASS || '';

const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_SECURE,
  auth: {
    user: SMTP_USER,
    pass: SMTP_PASS
  }
});

async function sendVipKeyEmail(toEmail, vipKey, days) {
  const mailOptions = {
    from: `"JFilms Support" <support@jfilms.net>`,
    to: toEmail,
    subject: 'Your JFilms VIP Access Key',
    text: `Hello,\n\nThank you for purchasing VIP Access on JFilms!\n\nHere is your VIP Key which acts as your login password:\n\nVIP Key: ${vipKey}\n\nThis key is active for ${days} days.\n\nYou can log in with your email (${toEmail}) and this VIP Key to enjoy VIP benefits like skipping server queues and viewing high-quality streaming.\n\nIf you have any questions, feel free to reply to this email.\n\nBest regards,\nJFilms Support`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #222; background-color: #0c0c0c; color: #fff; border-radius: 10px;">
        <div style="text-align: center; border-bottom: 1px solid #333; padding-bottom: 20px;">
          <h1 style="color: #f59e0b; margin: 0;">JFilms VIP Access</h1>
        </div>
        <div style="padding: 20px 0; line-height: 1.6;">
          <p>Hello,</p>
          <p>Thank you for purchasing VIP Access on <strong>JFilms</strong>!</p>
          <p>Here is your VIP Key which will serve as your login password:</p>
          <div style="background-color: #1a1a1a; border: 1px dashed #f59e0b; padding: 15px; text-align: center; font-size: 20px; font-weight: bold; letter-spacing: 2px; color: #f59e0b; margin: 20px 0; border-radius: 5px;">
            ${vipKey}
          </div>
          <p><strong>Subscription details:</strong></p>
          <ul>
            <li><strong>Username / Email:</strong> ${toEmail}</li>
            <li><strong>Duration:</strong> ${days} days</li>
          </ul>
          <p>To start watching, visit the website, click <strong>Login</strong>, and enter your email and the VIP key above.</p>
          <p>Enjoy your premium benefits, including skipping queue restrictions when servers are full!</p>
        </div>
        <div style="text-align: center; border-top: 1px solid #333; padding-top: 20px; font-size: 12px; color: #666;">
          <p>Sent automatically by JFilms. Need support? Reply to this email or contact <a href="mailto:support@jfilms.net" style="color: #f59e0b;">support@jfilms.net</a>.</p>
        </div>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`Email sent successfully to ${toEmail}: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error(`Error sending email to ${toEmail}:`, error);
    logAdminActivity('billing', `Failed to send VIP Key email to ${toEmail}. Error: ${error.message}`);
    return false;
  }
}

async function sendVipExtensionEmail(toEmail, days) {
  const mailOptions = {
    from: `"JFilms Support" <support@jfilms.net>`,
    to: toEmail,
    subject: 'Your JFilms VIP Access Has Been Extended!',
    text: `Hello,\n\nThank you for your purchase!\n\nYour VIP Access on JFilms has been extended by ${days} days.\n\nYou can continue logging in with your email (${toEmail}) and your existing VIP Key.\n\nBest regards,\nJFilms Support`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #222; background-color: #0c0c0c; color: #fff; border-radius: 10px;">
        <div style="text-align: center; border-bottom: 1px solid #333; padding-bottom: 20px;">
          <h1 style="color: #f59e0b; margin: 0;">VIP Access Extended</h1>
        </div>
        <div style="padding: 20px 0; line-height: 1.6;">
          <p>Hello,</p>
          <p>Thank you for your purchase on <strong>JFilms</strong>!</p>
          <p>Your VIP Access has been successfully extended by <strong>${days} days</strong>.</p>
          <p>You can continue using your existing login email and VIP Key to access the website.</p>
        </div>
        <div style="text-align: center; border-top: 1px solid #333; padding-top: 20px; font-size: 12px; color: #666;">
          <p>Sent automatically by JFilms. Need support? Contact <a href="mailto:support@jfilms.net" style="color: #f59e0b;">support@jfilms.net</a>.</p>
        </div>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`Extension email sent successfully to ${toEmail}: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error(`Error sending extension email to ${toEmail}:`, error);
    logAdminActivity('billing', `Failed to send VIP Extension email to ${toEmail}. Error: ${error.message}`);
    return false;
  }
}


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
  if (item) {
    if (Date.now() - item.time < CACHE_TIME) {
      return item.data;
    } else {
      cache.delete(key);
    }
  }
  return null;
}

function setCache(key, data) {
  cache.set(key, { data, time: Date.now() });
}

const db = new Database('./jflix.db');
db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');
db.pragma('temp_store = MEMORY');
db.pragma('cache_size = -2000');

// Prepared statements auto-caching to avoid query compiling overhead
const originalPrepare = db.prepare.bind(db);
const preparedCache = new Map();
db.prepare = function(sql) {
  let stmt = preparedCache.get(sql);
  if (!stmt) {
    stmt = originalPrepare(sql);
    preparedCache.set(sql, stmt);
  }
  return stmt;
};

const analyzeManifestAndSave = async (tmdbId, m3u8Url) => {
  if (!m3u8Url) return;
  try {
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      'Referer': 'https://flixtor.to/'
    };
    const res = await fetch(m3u8Url, { headers, timeout: 4000, agent: getAgent(m3u8Url) });
    if (res.ok) {
      const text = await res.text();
      let isCamVal = null;
      if (text.includes('#EXT-X-STREAM-INF')) {
        const resolutionMatches = text.matchAll(/RESOLUTION=(\d+)x(\d+)/gi);
        let hasHd = false;
        let hasResolutions = false;
        for (const match of resolutionMatches) {
          hasResolutions = true;
          const width = parseInt(match[1]);
          const height = parseInt(match[2]);
          if (height >= 720 || width >= 1280) {
            hasHd = true;
          }
        }
        if (hasResolutions && !hasHd) {
          isCamVal = 1;
          console.log(`[Manifest Analyzer] TMDB ${tmdbId} has manifest but no HD resolutions (CAM).`);
        } else if (hasResolutions && hasHd) {
          isCamVal = 0;
          console.log(`[Manifest Analyzer] TMDB ${tmdbId} has manifest with HD resolutions (HD).`);
        }
      }
      
      if (isCamVal !== null) {
        db.prepare('UPDATE stream_resolutions SET is_cam = ? WHERE tmdb_id = ?').run(isCamVal, tmdbId.toString());
        
        // Clear home/movies caches so changes reflect immediately!
        for (const key of cache.keys()) {
          if (key.startsWith('tmdb_movies') || key.startsWith('tmdb_upcoming') || key === 'tmdb_home') {
            cache.delete(key);
          }
        }
      }
    } else {
      console.warn(`[Manifest Analyzer] Fetch returned non-OK status: ${res.status}`);
    }
  } catch (err) {
    console.error(`[Manifest Analyzer] Error analyzing manifest for TMDB ${tmdbId}:`, err.message);
  }
};

const updateResolutionStatus = (tmdbId, isAvailable, m3u8Url = null) => {
  if (!tmdbId) return;
  try {
    const now = Math.floor(Date.now() / 1000);
    let isCamVal = null;
    
    if (isAvailable && m3u8Url) {
      const lowerUrl = m3u8Url.toLowerCase();
      if (lowerUrl.includes('/cam/') || lowerUrl.includes('_cam') || lowerUrl.includes('-cam') || lowerUrl.includes('camrip') || lowerUrl.includes('hdcam') || lowerUrl.includes('hdts') || lowerUrl.includes('tc-')) {
        isCamVal = 1;
      }
    }
    
    // Check if record exists
    const existing = db.prepare('SELECT is_cam FROM stream_resolutions WHERE tmdb_id = ?').get(tmdbId.toString());
    
    if (existing) {
      const finalIsCam = isCamVal !== null ? isCamVal : existing.is_cam;
      db.prepare('UPDATE stream_resolutions SET is_available = ?, last_checked = ?, is_cam = ? WHERE tmdb_id = ?')
        .run(isAvailable ? 1 : 0, now, finalIsCam, tmdbId.toString());
    } else {
      db.prepare('INSERT INTO stream_resolutions (tmdb_id, is_available, last_checked, is_cam) VALUES (?, ?, ?, ?)')
        .run(tmdbId.toString(), isAvailable ? 1 : 0, now, isCamVal);
    }
    
    // Clear home/movies caches so changes reflect immediately!
    for (const key of cache.keys()) {
      if (key.startsWith('tmdb_movies') || key.startsWith('tmdb_upcoming') || key === 'tmdb_home' || key.startsWith('tv_') || key.includes('_episodes')) {
        cache.delete(key);
      }
    }

    // If stream is available and we don't have a verified is_cam status yet, analyze manifest in background
    if (isAvailable && m3u8Url && isCamVal === null && (!existing || existing.is_cam === null)) {
      analyzeManifestAndSave(tmdbId, m3u8Url);
    }
  } catch (e) {
    console.error('Failed to update resolution status:', e.message);
  }
};

// --- Flixtor Integration Helpers ---
const FLIXTOR = 'https://flixtor.to';
const IMG_BASE = 'https://img.xcdn.to/t/p/w500';
const flixtorIdMap = new Map();

const HEADERS_BASE = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/javascript, */*; q=0.01',
  'Accept-Language': 'en-US,en;q=0.9',
  'X-Requested-With': 'XMLHttpRequest',
  'Origin': 'https://flixtor.to',
  'Referer': 'https://flixtor.to/',
};

let inMemoryCookies = '';

function getFlixtorCookie() {
  if (inMemoryCookies) return inMemoryCookies;
  if (process.env.FLIXTOR_COOKIES) return process.env.FLIXTOR_COOKIES;
  try {
    const cookieFilePath = path.join(__dirname, 'cookies.json');
    const data = JSON.parse(fs.readFileSync(cookieFilePath, 'utf8'));
    return data.cookieString || '';
  } catch (e) {
    return '_clrnc=3abba7c177d070ecb1238eadf3308262';
  }
}

function curlFetch(url, extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const cookie = getFlixtorCookie();
    const allHeaders = { ...HEADERS_BASE, Cookie: cookie, ...extraHeaders };
    const args = ['-4', '-s', '-L', '--compressed', '--max-time', '15'];
    for (const [k, v] of Object.entries(allHeaders)) {
      args.push('-H', `${k}: ${v}`);
    }
    args.push(url);
    execFile('curl', args, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }, (e, stdout, stderr) => {
      if (e) {
        console.error(`[curlFetch] Error for ${url.substring(0, 60)}: ${e.message}`);
        reject(new Error(`curlFetch failed: ${e.message}`));
      } else {
        resolve(stdout);
      }
    });
  });
}

function decryptFlixtor(h) {
  const rot13 = h.replace(/[a-zA-Z]/g, function(f) {
    return String.fromCharCode(
      ("Z" >= f ? 90 : 122) >= (f = f.charCodeAt(0) + 13) ? f : f - 26
    );
  });
  
  const binary = Buffer.from(rot13, 'base64').toString('binary');
  const b64 = decodeURIComponent(escape(binary));
  
  const r = [];
  for (let n = 0; n < b64.length; n++) {
    const p = b64.charCodeAt(n);
    r[n] = (33 <= p && 126 >= p) 
      ? String.fromCharCode(33 + (p + 14) % 94) 
      : String.fromCharCode(p);
  }
  return r.join("");
}

// Fast AJAX-based Flixtor stream resolver — no browser navigation, instant response
async function ajaxFlixtorGetStream(tmdbId, type, season, episode, clientUA) {
  // Try the old ID lookup first (cached or curl)
  let flixtorId = await getFlixtorId(type, tmdbId, clientUA);

  // Helper to try fetching the stream with a given Flixtor ID
  async function tryStreamWithId(id) {
    const apiType = type === 'tv' ? 'e' : 'm';
    const ajaxUrl = type === 'tv'
      ? `${FLIXTOR}/ajax/v4/${apiType}/${id}/${season}/${episode}`
      : `${FLIXTOR}/ajax/v4/${apiType}/${id}`;
    console.log(`[Flixtor AJAX] Fetching stream: ${ajaxUrl}`);

    let raw = '';
    try {
      raw = await curlFetch(ajaxUrl, {
        'Referer': `${FLIXTOR}/watch/${type === 'tv' ? 'tv' : 'movie'}/${id}`,
      });
    } catch (e) {}

    if (!raw || raw.includes('<!DOCTYPE') || raw.includes('cf-') || raw.length < 10) {
      // Use established page for AJAX
      try {
        const page = await ensureFlixtorPage();
        raw = await page.evaluate(async (url) => {
          try {
            const resp = await fetch(url, {
              headers: { 'X-Requested-With': 'XMLHttpRequest' },
              credentials: 'include',
            });
            return resp.text();
          } catch(e) { return ''; }
        }, ajaxUrl);
      } catch (e) {}
    }

    if (!raw || raw.includes('VIP Only') || raw.includes('alert-info') || raw.length < 10) return null;
    try {
      const decoded = decryptFlixtor(raw.trim());
      const parsed = JSON.parse(decoded);
      if (parsed && parsed.file) {
        console.log(`[Flixtor AJAX] Got stream URL: ${parsed.file.substring(0, 80)}...`);
        return { file: parsed.file, flixtorId: id };
      }
      return null;
    } catch (e) { return null; }
  }

  // If we got an ID from search, try it
  if (flixtorId) {
    const result = await tryStreamWithId(flixtorId);
    if (result) return result;
  }

  // ===== NEW: Navigate directly to the movie page and intercept the stream =====
  // Skip search entirely — go to flixtor.to/watch/movie/IMDB_ID or browse to find it
  console.log(`[Flixtor Direct] Search failed or returned wrong ID, trying direct navigation...`);

  try {
    const tmdbType = type === 'tv' ? 'tv' : 'movie';
    const tmdbInfo = await fetchTMDB(`/${tmdbType}/${tmdbId}`);
    const imdbId = tmdbInfo?.imdb_id || '';
    const title = tmdbInfo?.title || tmdbInfo?.name || '';
    const year = (tmdbInfo?.release_date || tmdbInfo?.first_air_date || '').substring(0, 4);
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

    const page = await ensureFlixtorPage();

    // Set up response interception for the AJAX stream endpoint
    let streamData = null;
    const streamPromise = new Promise((resolve) => {
      const timeout = setTimeout(() => resolve(null), 20000);
      const handler = async (response) => {
        const url = response.url();
        if (url.includes('/ajax/v4/m/') || url.includes('/ajax/v4/e/')) {
          try {
            const text = await response.text();
            if (text && text.length > 10 && !text.includes('<!DOCTYPE')) {
              console.log(`[Flixtor Direct] Intercepted stream AJAX: ${url}`);
              // Extract the Flixtor ID from the intercepted URL
              const idMatch = url.match(/\/ajax\/v4\/[me]\/(\d+)/);
              const interceptedId = idMatch ? idMatch[1] : null;
              page.off('response', handler);
              clearTimeout(timeout);
              // Decrypt it
              try {
                const decoded = decryptFlixtor(text.trim());
                const parsed = JSON.parse(decoded);
                if (parsed && parsed.file) {
                  console.log(`[Flixtor Direct] Got stream: ${parsed.file.substring(0, 80)}...`);
                  resolve({ file: parsed.file, flixtorId: interceptedId });
                  return;
                }
              } catch(e) {}
            }
          } catch(e) {}
        }
      };
      page.on('response', handler);
    });

    // Try multiple URL patterns to find the movie page on Flixtor
    const urlsToTry = [];
    if (imdbId) {
      // Flixtor sometimes supports /watch/movie/IMDB_ID
      urlsToTry.push(`${FLIXTOR}/watch/${type === 'tv' ? 'tv' : 'movie'}/${imdbId}`);
    }
    // Try slug-based URLs
    if (slug && year) {
      urlsToTry.push(`${FLIXTOR}/watch/${type === 'tv' ? 'tv' : 'movie'}/${slug}-${year}`);
    }
    // Try the search page URL
    urlsToTry.push(`${FLIXTOR}/search/${encodeURIComponent(title)}`);
    // Try the filter page
    urlsToTry.push(`${FLIXTOR}/filter?keyword=${encodeURIComponent(title)}&type%5B%5D=${type === 'tv' ? 'tv' : 'movie'}`);

    for (const tryUrl of urlsToTry) {
      console.log(`[Flixtor Direct] Trying: ${tryUrl}`);
      try {
        const resp = await page.goto(tryUrl, { waitUntil: 'domcontentloaded', timeout: 12000 });
        await new Promise(r => setTimeout(r, 2000));

        // Check if we landed on a watch page (has a video player or stream AJAX fired)
        const pageUrl = page.url();
        console.log(`[Flixtor Direct] Landed on: ${pageUrl}`);

        if (pageUrl.includes('/watch/')) {
          // We're on a watch page! Extract the Flixtor ID from the URL
          const urlParts = pageUrl.split('/').filter(Boolean);
          const watchIdx = urlParts.indexOf('watch');
          if (watchIdx >= 0 && urlParts[watchIdx + 2]) {
            const directId = urlParts[watchIdx + 2];
            if (/^\d+$/.test(directId)) {
              console.log(`[Flixtor Direct] Found Flixtor ID from URL: ${directId}`);
              // Cache it
              const cacheKey = `${type}_${tmdbId}`;
              flixtorIdMap.set(cacheKey, directId);

              // Wait a bit for the stream AJAX to fire, or call it ourselves
              const intercepted = await Promise.race([
                streamPromise,
                new Promise(r => setTimeout(() => r(null), 3000))
              ]);
              if (intercepted) return intercepted;

              // Stream didn't auto-fire, call it ourselves
              return await tryStreamWithId(directId);
            }
          }
        }

        // Check if we're on a search/filter results page
        if (pageUrl.includes('/search/') || pageUrl.includes('/filter')) {
          // Scrape search results from the page
          const results = await page.evaluate((targetTitle, targetYear, targetType) => {
            const normalize = s => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            const items = [];
            // Look for movie/show cards with links
            document.querySelectorAll('a[href*="/watch/"], [data-href*="/watch/"]').forEach(el => {
              const href = el.getAttribute('href') || el.getAttribute('data-href') || '';
              const parts = href.split('/').filter(Boolean);
              const watchIdx = parts.indexOf('watch');
              if (watchIdx >= 0 && parts[watchIdx + 2]) {
                const elType = parts[watchIdx + 1] === 'tv' ? 'tv' : 'movie';
                const id = parts[watchIdx + 2];
                // Get title from various sources
                let elTitle = '';
                const titleEl = el.querySelector('.title, h3, h4, strong, .film-name, .name');
                if (titleEl) elTitle = titleEl.textContent.trim();
                if (!elTitle) elTitle = el.getAttribute('title') || '';
                if (!elTitle) { const img = el.querySelector('img'); if (img) elTitle = img.alt || ''; }
                // Get year
                let elYear = '';
                const yearEl = el.querySelector('.caption, .year, .meta, small');
                if (yearEl) elYear = yearEl.textContent.replace(/\D/g, '').substring(0, 4);
                if (id && !items.find(i => i.id === id)) {
                  items.push({ id, type: elType, title: elTitle, year: elYear });
                }
              }
            });
            // Find best match
            const titleNorm = normalize(targetTitle);
            const typeMatches = items.filter(i => i.type === targetType);
            // Exact title + year
            let match = typeMatches.find(i => normalize(i.title) === titleNorm && i.year === targetYear);
            if (!match) match = typeMatches.find(i => normalize(i.title).includes(titleNorm) && i.year === targetYear);
            if (!match) match = typeMatches.find(i => normalize(i.title) === titleNorm);
            if (!match) match = typeMatches.find(i => normalize(i.title).includes(titleNorm));
            if (!match && typeMatches.length > 0) match = typeMatches[0];
            return match ? { id: match.id, title: match.title, year: match.year } : null;
          }, title, year, type);

          if (results) {
            console.log(`[Flixtor Direct] Found from search page: ${results.title} (${results.year}) id=${results.id}`);
            const cacheKey = `${type}_${tmdbId}`;
            flixtorIdMap.set(cacheKey, results.id);
            return await tryStreamWithId(results.id);
          }
        }
      } catch (e) {
        console.log(`[Flixtor Direct] ${tryUrl} failed: ${e.message}`);
      }
    }

    // Navigate back to homepage for future use
    await page.goto(`${FLIXTOR}/`, { waitUntil: 'domcontentloaded', timeout: 10000 }).catch(() => {});
  } catch(e) {
    console.error(`[Flixtor Direct] Error: ${e.message}`);
  }

  console.log(`[Flixtor AJAX] No Flixtor ID found for TMDB ${tmdbId}`);
  return null;
}

// Fetch a Flixtor URL using the stealth browser (bypasses Cloudflare)
async function browserFlixtorFetch(url) {
  // Type in the REAL search box and intercept the AJAX response the site sends
  // This is the ONLY way that works — mimics exactly what a real user does
  const page = await ensureFlixtorPage();
  const queryMatch = url.match(/[?&]q=([^&]+)/);
  if (!queryMatch) return '';
  const query = decodeURIComponent(queryMatch[1]);
  console.log(`[browserFlixtorFetch] Intercepting search AJAX for: ${query}`);

  try {
    // Make sure we're on the flixtor homepage
    const currentUrl = page.url();
    if (!currentUrl.startsWith('https://flixtor.to')) {
      await page.goto('https://flixtor.to/', { waitUntil: 'domcontentloaded', timeout: 15000 });
      await new Promise(r => setTimeout(r, 2000));
    }

    // Set up response interception BEFORE typing
    const responsePromise = new Promise((resolve) => {
      const timeout = setTimeout(() => { page.removeAllListeners('response'); resolve(''); }, 12000);
      const handler = async (response) => {
        try {
          if (response.url().includes('/ajax/psearch')) {
            const text = await response.text();
            if (text && text.length > 10 && !text.includes('<!DOCTYPE')) {
              console.log(`[browserFlixtorFetch] Intercepted psearch response: ${text.length} chars`);
              page.off('response', handler);
              clearTimeout(timeout);
              resolve(text);
            }
          }
        } catch(e) {}
      };
      page.on('response', handler);
    });

    // Focus search input via JavaScript — try many selectors
    const focused = await page.evaluate(() => {
      const selectors = [
        'input[name="q"]', 'input[type="search"]', 'input.search-input',
        'input[placeholder*="earch"]', '#search-input', 'input[name="search"]',
        '.search input', 'header input', 'nav input', 'input[type="text"]'
      ];
      for (const sel of selectors) {
        const el = document.querySelector(sel);
        if (el && (el.offsetParent !== null || getComputedStyle(el).display !== 'none')) {
          el.focus();
          el.value = '';
          el.dispatchEvent(new Event('focus', { bubbles: true }));
          return sel;
        }
      }
      // Last resort: find ANY visible input
      for (const inp of document.querySelectorAll('input')) {
        if (inp.offsetParent !== null && inp.type !== 'hidden') {
          inp.focus();
          inp.value = '';
          inp.dispatchEvent(new Event('focus', { bubbles: true }));
          return 'fallback-input';
        }
      }
      return null;
    });
    console.log(`[browserFlixtorFetch] Focused: ${focused}`);
    if (!focused) return '';

    // Clear any existing text with keyboard
    await page.keyboard.down('Control');
    await page.keyboard.press('KeyA');
    await page.keyboard.up('Control');
    await page.keyboard.press('Backspace');
    await new Promise(r => setTimeout(r, 200));

    // Type search query with realistic delay — triggers autocomplete
    await page.keyboard.type(query, { delay: 60 });

    // Wait for the intercepted AJAX response
    const result = await responsePromise;
    console.log(`[browserFlixtorFetch] Final result: ${result ? result.length : 0} chars`);

    // Clean up — clear search and blur
    await page.evaluate(() => {
      const active = document.activeElement;
      if (active && active.tagName === 'INPUT') {
        active.value = '';
        active.dispatchEvent(new Event('input', { bubbles: true }));
        active.blur();
      }
      // Close any dropdown
      const esc = new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true });
      document.dispatchEvent(esc);
    });

    return result;
  } catch(e) {
    console.error(`[browserFlixtorFetch] Error: ${e.message}`);
    return '';
  }
}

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

let flixtorPage = null;
let flixtorPageReady = false;

async function ensureFlixtorPage() {
  const browser = await getBrowser();
  if (!browser) throw new Error('Browser not available');

  if (flixtorPage && !flixtorPage.isClosed()) {
    if (flixtorPageReady) return flixtorPage;
  }

  flixtorPageReady = false;
  if (flixtorPage && !flixtorPage.isClosed()) await flixtorPage.close().catch(() => {});

  const page = await browser.newPage();
  flixtorPage = page;

  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');

  const cookie = getFlixtorCookie();
  const cookiePairs = cookie.split('; ').map(pair => {
    const [name, ...rest] = pair.split('=');
    return { name: name.trim(), value: rest.join('='), domain: '.flixtor.to', path: '/' };
  }).filter(c => c.name && c.value);
  if (cookiePairs.length > 0) await page.setCookie(...cookiePairs);

  console.log('[Flixtor Browser] Navigating to flixtor.to to establish session...');
  await page.goto('https://flixtor.to/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  // Wait for Cloudflare challenge to resolve
  await page.waitForFunction(() => !document.title.includes('Just a moment'), { timeout: 30000 }).catch(() => {});
  await new Promise(r => setTimeout(r, 2000));

  const title = await page.title();
  console.log(`[Flixtor Browser] Page loaded, title: "${title}"`);

  // Check if VIP is active
  const pageContent = await page.content();
  const isVip = pageContent.includes('isVip":true') || pageContent.includes('vip-badge') || pageContent.includes('VIP');
  console.log(`[Flixtor Browser] VIP status: ${isVip}`);

  flixtorPageReady = true;
  return page;
}

async function browserFlixtorGetStream(title, type, season, episode) {
  const browser = await getBrowser();
  if (!browser) throw new Error('Browser not available');
  const page = await browser.newPage();
  try {
    console.log(`[Flixtor Browser] Mode: ${isRealBrowser ? 'REAL browser (your Edge/Chrome)' : 'headless'}`);

    if (!isRealBrowser) {
      await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');
    }

    let m3u8Url = null;
    await page.setRequestInterception(true);
    page.on('request', req => {
      const url = req.url();
      if ((url.includes('.m3u8') || url.includes('xcdn.to')) && !m3u8Url) {
        console.log(`[Flixtor Browser] Captured stream: ${url.substring(0, 120)}...`);
        m3u8Url = url;
      }
      req.continue();
    });

    // Navigate to Flixtor — real browser already has VIP session
    await page.goto('https://flixtor.to/', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(() => !document.title.includes('Just a moment'), { timeout: 30000 }).catch(() => {});
    await new Promise(r => setTimeout(r, 1500));

    const pageText = await page.evaluate(() => document.body.innerText.substring(0, 300));
    const hasSearch = !(pageText.includes('servers are full'));
    console.log(`[Flixtor Browser] Site accessible: ${hasSearch}`);

    if (!hasSearch) {
      console.log('[Flixtor Browser] Servers are full — cannot stream right now');
      if (!isRealBrowser) {
        // Headless can't bypass this, give up
        return null;
      }
      // Real browser — wait a bit and retry once
      await new Promise(r => setTimeout(r, 5000));
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 20000 });
      await page.waitForFunction(() => !document.title.includes('Just a moment'), { timeout: 15000 }).catch(() => {});
      const retryText = await page.evaluate(() => document.body.innerText.substring(0, 300));
      if (retryText.includes('servers are full')) {
        console.log('[Flixtor Browser] Still full after retry');
        return null;
      }
    }

    // Type into search box
    console.log(`[Flixtor Browser] Searching: ${title}`);
    await page.evaluate(() => {
      const icons = document.querySelectorAll('a[href*="search"], .search-btn, .search-icon, [class*="search"] i');
      icons.forEach(i => i.click());
    });
    await new Promise(r => setTimeout(r, 500));

    const inputSel = await page.evaluate(() => {
      for (const s of ['input[name="q"]', 'input[type="search"]', 'input[placeholder*="earch"]', '#search-input', 'input[name="search"]', 'header input', 'nav input']) {
        const el = document.querySelector(s);
        if (el) return s;
      }
      return null;
    });

    if (inputSel) {
      console.log(`[Flixtor Browser] Typing into: ${inputSel}`);
      await page.click(inputSel);
      await page.evaluate(s => { document.querySelector(s).value = ''; }, inputSel);
      await page.type(inputSel, title, { delay: 30 });
      await new Promise(r => setTimeout(r, 3000));
    } else {
      console.log(`[Flixtor Browser] No search input, trying URL...`);
      await page.goto(`https://flixtor.to/search/${encodeURIComponent(title)}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
      await new Promise(r => setTimeout(r, 3000));
    }

    // Find movie/show link in results
    const watchUrl = await page.evaluate((sType, sTitle) => {
      const links = [...document.querySelectorAll('a[href*="/watch/"]')];
      const target = sType === 'tv' ? 'tv' : 'movie';
      const filtered = links.filter(a => (a.getAttribute('href') || '').includes(`/watch/${target}/`));
      if (filtered.length === 0) return null;
      const lower = sTitle.toLowerCase();
      const match = filtered.find(a => a.textContent.toLowerCase().includes(lower));
      return (match || filtered[0]).getAttribute('href');
    }, type, title);

    if (!watchUrl) {
      const pageText = await page.evaluate(() => document.body.innerText.substring(0, 300));
      console.log(`[Flixtor Browser] No results. Page: ${pageText}`);
      return null;
    }

    console.log(`[Flixtor Browser] Found: ${watchUrl}`);
    const parts = watchUrl.split('/').filter(Boolean);
    const wIdx = parts.indexOf('watch');
    const flixtorId = wIdx >= 0 ? parts[wIdx + 2] : null;

    // Navigate to watch page (adjust for TV episodes)
    let targetUrl = watchUrl.startsWith('http') ? watchUrl : `https://flixtor.to${watchUrl}`;
    if (type === 'tv' && season && episode && flixtorId) {
      targetUrl = `https://flixtor.to/watch/tv/${flixtorId}/season-${season}/episode-${episode}`;
    }
    console.log(`[Flixtor Browser] Loading watch page: ${targetUrl}`);
    await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });

    // Wait for stream to be intercepted
    for (let i = 0; i < 30 && !m3u8Url; i++) await new Promise(r => setTimeout(r, 500));

    if (!m3u8Url) {
      // Try clicking play
      await page.evaluate(() => {
        document.querySelectorAll('.play-btn, .btn-play, [class*="play"], .jw-icon-display').forEach(b => b.click());
      });
      for (let i = 0; i < 20 && !m3u8Url; i++) await new Promise(r => setTimeout(r, 500));
    }

    if (!m3u8Url) {
      // Check page source for m3u8
      m3u8Url = await page.evaluate(() => {
        const match = document.documentElement.innerHTML.match(/(https?:\/\/[^\s"']+\.m3u8[^\s"']*)/);
        return match ? match[1] : null;
      });
    }

    if (m3u8Url) {
      console.log(`[Flixtor Browser] Stream: ${m3u8Url.substring(0, 100)}...`);
      return { file: m3u8Url, flixtorId };
    }
    console.log(`[Flixtor Browser] No stream captured`);
    return null;
  } finally {
    await page.close().catch(() => {});
  }
}

async function browserFlixtorSearch(title, type) {
  const page = await ensureFlixtorPage();
  console.log(`[Flixtor Browser] Typing search for: ${title}`);

  // Make sure we're on the flixtor homepage
  const currentUrl = page.url();
  if (!currentUrl.includes('flixtor.to')) {
    await page.goto('https://flixtor.to/', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await new Promise(r => setTimeout(r, 2000));
  }

  // Use Puppeteer's page.type() for real keystrokes instead of setting input.value
  const inputSelector = 'input[name="q"], input[type="search"], input.search-input, input[placeholder*="earch"], #search-input, input[name="search"]';

  // Try clicking search icon first if input not visible
  try {
    const inputEl = await page.$(inputSelector);
    if (!inputEl) {
      const searchBtn = await page.$('.search-btn, .search-icon, [data-toggle="search"], a[href*="search"], .nav-search, button[aria-label*="earch"]');
      if (searchBtn) await searchBtn.click();
      await new Promise(r => setTimeout(r, 500));
    }
  } catch(e) {}

  // Clear existing text and type the search query with real keystrokes
  try {
    await page.click(inputSelector, { clickCount: 3 }); // Select all existing text
    await page.keyboard.press('Backspace');
    await page.type(inputSelector, title, { delay: 50 }); // Real keystrokes with delay
  } catch(e) {
    console.log(`[Flixtor Browser] Could not type in search:`, e.message);
    // Fallback to evaluate-based typing
    await page.evaluate((searchTitle) => {
      const input = document.querySelector('input[name="q"], input[type="search"], input.search-input, input[placeholder*="earch"], #search-input, input[name="search"]');
      if (input) {
        input.value = '';
        input.focus();
        input.value = searchTitle;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('keyup', { bubbles: true }));
      }
    }, title);
  }

  // Wait for autocomplete results
  await new Promise(r => setTimeout(r, 2000));

  // Extract results from the page
  const searchResults = await page.evaluate(async () => {

    // Look for search results in any dropdown/autocomplete container
    const items = [];
    const selectors = [
      '.search-results a', '.autocomplete a', '.dropdown a',
      '.search-dropdown a', '.suggestions a', '[class*="search"] a[href*="/watch/"]',
      '[class*="result"] a[href*="/watch/"]', '.ps-container a',
      'a[href*="/watch/movie/"]', 'a[href*="/watch/tv/"]',
      '[data-href*="/watch/"]'
    ];

    // Helper: extract title and year from URL slug (e.g. /watch/movie/123/the-passenger-2025)
    function titleFromSlug(parts, watchIdx) {
      const slug = parts[watchIdx + 3] || '';
      if (!slug) return { title: '', year: '' };
      // Check if last part of slug is a 4-digit year
      const slugParts = slug.split('-');
      let year = '';
      const lastPart = slugParts[slugParts.length - 1];
      if (/^(19|20)\d{2}$/.test(lastPart)) {
        year = lastPart;
        slugParts.pop();
      }
      // Convert remaining slug to title (hyphens to spaces, capitalize words)
      const title = slugParts.join(' ').replace(/\b\w/g, c => c.toUpperCase());
      return { title, year };
    }

    // Helper: extract title from any element using multiple strategies
    function extractTitle(el, parts, watchIdx) {
      // Strategy 1: DOM child elements
      const titleEl = el.querySelector('.title, .name, h3, h4, strong, span:not(.btn):not(.badge)');
      let elTitle = titleEl ? titleEl.textContent.trim() : '';
      // Strategy 2: img alt text
      if (!elTitle || elTitle === 'Watch Now') {
        const img = el.querySelector('img');
        elTitle = img ? (img.alt || '').trim() : '';
      }
      // Strategy 3: element title attribute
      if (!elTitle || elTitle === 'Watch Now') {
        elTitle = el.getAttribute('title') || '';
      }
      // Strategy 4: aria-label
      if (!elTitle || elTitle === 'Watch Now') {
        elTitle = el.getAttribute('aria-label') || '';
      }
      // Strategy 5: URL slug (always works)
      if (!elTitle || elTitle === 'Watch Now' || elTitle === 'Unknown') {
        const fromSlug = titleFromSlug(parts, watchIdx);
        return fromSlug;
      }
      // Extract year from caption elements
      const captionEl = el.querySelector('.caption, .year, .meta, small');
      const yearText = captionEl ? captionEl.textContent.replace(/\D/g, '').substring(0, 4) : '';
      return { title: elTitle, year: yearText || titleFromSlug(parts, watchIdx).year };
    }

    // First try .search-result elements (Flixtor's psearch structure)
    document.querySelectorAll('.search-result[data-href], [data-href*="/watch/"]').forEach(el => {
      const href = el.getAttribute('data-href') || '';
      if (href.includes('/watch/')) {
        const parts = href.split('/').filter(Boolean);
        const watchIdx = parts.indexOf('watch');
        if (watchIdx >= 0 && parts[watchIdx + 1] && parts[watchIdx + 2]) {
          const elType = parts[watchIdx + 1] === 'tv' ? 'tv' : 'movie';
          const id = parts[watchIdx + 2];
          const { title: elTitle, year: yearText } = extractTitle(el, parts, watchIdx);
          if (id && !items.find(i => i.id === id)) {
            items.push({ id, type: elType, title: elTitle || 'Unknown', year: yearText });
          }
        }
      }
    });

    // Fallback: anchor elements with /watch/ in href
    if (items.length === 0) {
      for (const sel of selectors) {
        document.querySelectorAll(sel).forEach(el => {
          const href = el.getAttribute('href') || el.getAttribute('data-href') || '';
          if (href.includes('/watch/')) {
            const parts = href.split('/').filter(Boolean);
            const watchIdx = parts.indexOf('watch');
            if (watchIdx >= 0 && parts[watchIdx + 1] && parts[watchIdx + 2]) {
              const elType = parts[watchIdx + 1] === 'tv' ? 'tv' : 'movie';
              const id = parts[watchIdx + 2];
              const { title: elTitle, year: yearText } = extractTitle(el, parts, watchIdx);
              if (id && !items.find(i => i.id === id)) {
                items.push({ id, type: elType, title: elTitle || 'Unknown', year: yearText });
              }
            }
          }
        });
      }
    }

    return { items, inputFound: true };
  }, title);

  if (searchResults.error) {
    console.log(`[Flixtor Browser] Search error: ${searchResults.error}`);
    console.log(`[Flixtor Browser] Page snippet: ${searchResults.html}`);
    return [];
  }

  const results = searchResults.items || [];
  console.log(`[Flixtor Browser] Interactive search found ${results.length} results: ${JSON.stringify(results).substring(0, 300)}`);
  return results;
}

async function getFlixtorId(type, tmdbId, clientUA) {
  const cacheKey = `${type}_${tmdbId}`;
  if (flixtorIdMap.has(cacheKey)) {
    return flixtorIdMap.get(cacheKey);
  }

  try {
    const tmdbType = type === 'tv' ? 'tv' : 'movie';
    const tmdbInfo = await fetchTMDB(`/${tmdbType}/${tmdbId}`);
    if (tmdbInfo && (tmdbInfo.title || tmdbInfo.name)) {
      const title = tmdbInfo.title || tmdbInfo.name;
      const imdbId = tmdbInfo.imdb_id || '';
      console.log(`[Flixtor Map] Searching Flixtor for: ${title}${imdbId ? ` (IMDB: ${imdbId})` : ''}`);

      let searchResults = [];

      // Strategy 1: Try curl AJAX search (fastest if not blocked)
      for (const query of [title, imdbId].filter(Boolean)) {
        if (searchResults.length > 0) break;
        try {
          const searchHtml = await curlFetch(`${FLIXTOR}/ajax/psearch?q=${encodeURIComponent(query)}`, clientUA ? { 'User-Agent': clientUA } : {});
          if (searchHtml && !searchHtml.includes('<!DOCTYPE') && !searchHtml.includes('cf-') && searchHtml.length >= 10) {
            searchResults = parsePsearchHtml(searchHtml);
            if (searchResults.length > 0) {
              console.log(`[Flixtor Map] curl search worked for: ${query}`);
            }
          }
        } catch (e) {}
      }

      // Strategy 2: Try browser AJAX fetch (navigates to psearch URL directly)
      if (searchResults.length === 0) {
        console.log(`[Flixtor Map] curl blocked by Cloudflare, trying browser navigation to psearch...`);
        for (const query of [title, imdbId].filter(Boolean)) {
          if (searchResults.length > 0) break;
          try {
            const fetchUrl = `${FLIXTOR}/ajax/psearch?q=${encodeURIComponent(query)}`;
            console.log(`[Flixtor Map] Browser fetching: ${fetchUrl}`);
            const searchHtml = await browserFlixtorFetch(fetchUrl);
            const isCloudflare = searchHtml && (searchHtml.includes('<!DOCTYPE') || searchHtml.includes('cf-'));
            console.log(`[Flixtor Map] Browser result: ${searchHtml ? searchHtml.length : 0} chars, cloudflare=${isCloudflare}`);
            if (searchHtml && !isCloudflare && searchHtml.length >= 10) {
              searchResults = parsePsearchHtml(searchHtml);
              console.log(`[Flixtor Map] Parsed ${searchResults.length} results from browser AJAX for: ${query}`);
              if (searchResults.length > 0) {
                console.log(`[Flixtor Map] Browser AJAX search worked! First result: ${searchResults[0].title} (${searchResults[0].year})`);
              }
            }
          } catch (e) {
            console.error(`[Flixtor Map] Browser AJAX error for ${query}: ${e.message}`);
          }
        }
      }

      // Strategy 3: Browser DOM search with real keystrokes (final fallback)
      if (searchResults.length === 0) {
        console.log(`[Flixtor Map] AJAX failed, trying browser search with real keystrokes...`);
        try {
          searchResults = await browserFlixtorSearch(title, type);
        } catch (e) {
          console.error(`[Flixtor Map] Browser search failed:`, e.message);
        }
      }

      console.log(`[Flixtor Map] Found ${searchResults.length} results: ${searchResults.map(r => `${r.title} (${r.year || ''}) [${r.type}] id=${r.id}`).join(', ')}`);
      const matches = searchResults.filter(r => r.type === type);
      if (matches.length > 0) {
        let matchedId = matches[0].id;
        const releaseYear = (tmdbInfo.release_date || tmdbInfo.first_air_date || '').substring(0, 4);
        const titleLower = title.toLowerCase().trim();

        // Normalize for comparison (lowercase, remove non-alphanumeric)
        const normalize = s => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const titleNorm = normalize(title);

        // 1. Best match: exact title + year
        if (releaseYear) {
          const exactMatch = matches.find(m =>
            m.year === releaseYear && normalize(m.title) === titleNorm
          );
          if (exactMatch) { matchedId = exactMatch.id; }
          else {
            // 2. Title contains match + year
            const titleYearMatch = matches.find(m =>
              m.year === releaseYear && m.title && normalize(m.title).includes(titleNorm)
            );
            if (titleYearMatch) { matchedId = titleYearMatch.id; }
            else {
              // 2b. Search title contains result title + year (for partial slug titles)
              const reverseTitleYear = matches.find(m =>
                m.year === releaseYear && m.title && titleNorm.includes(normalize(m.title))
              );
              if (reverseTitleYear) { matchedId = reverseTitleYear.id; }
              else {
                // 3. Year only match (first movie of same type with matching year)
                const yearMatch = matches.find(m => m.year === releaseYear);
                if (yearMatch) { matchedId = yearMatch.id; }
                else {
                  // 4. Title only match (no year available in results)
                  const titleMatch = matches.find(m => normalize(m.title) === titleNorm);
                  if (titleMatch) matchedId = titleMatch.id;
                  else {
                    // 4b. Partial title match
                    const partialMatch = matches.find(m =>
                      m.title && (normalize(m.title).includes(titleNorm) || titleNorm.includes(normalize(m.title)))
                    );
                    if (partialMatch) matchedId = partialMatch.id;
                  }
                }
              }
            }
          }
        } else {
          // No release year from TMDB — match by title
          const titleMatch = matches.find(m => normalize(m.title) === titleNorm);
          if (titleMatch) matchedId = titleMatch.id;
        }

        console.log(`[Flixtor Map] Mapped TMDB ${tmdbId} to Flixtor ${matchedId}`);
        flixtorIdMap.set(cacheKey, matchedId);
        return matchedId;
      }
    }
  } catch (err) {
    console.error(`[Flixtor Map] Error mapping TMDB ID ${tmdbId}:`, err.message);
  }
  return null;
}

const isResolutionStatusExpired = (resStatus, releaseDateStr) => {
  if (!resStatus) return true;
  if (resStatus.is_available === 1) return false;

  const now = Math.floor(Date.now() / 1000);
  const age = now - resStatus.last_checked;

  if (!releaseDateStr) {
    return age >= 24 * 60 * 60;
  }

  try {
    const releaseDate = new Date(releaseDateStr);
    const today = new Date();
    const diffTime = Math.abs(today - releaseDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 30) {
      return age >= 7 * 24 * 60 * 60; // 7 days cache for fresh releases
    } else if (diffDays < 90) {
      return age >= 3 * 24 * 60 * 60; // 3 days cache
    } else {
      return age >= 24 * 60 * 60; // 24 hours cache
    }
  } catch (err) {
    return age >= 24 * 60 * 60;
  }
};

const resolutionQueue = [];
let isQueueProcessing = false;

const addToResolutionQueue = (type, id, prioritize = false) => {
  if (!id) return;
  const existingIdx = resolutionQueue.findIndex(item => String(item.id) === String(id) && item.type === type);
  
  if (existingIdx !== -1) {
    if (prioritize && existingIdx > 0) {
      const [item] = resolutionQueue.splice(existingIdx, 1);
      resolutionQueue.unshift(item);
      console.log(`[Queue Manager] Prioritizing TMDB ID ${id} (${type}) by moving to front of queue.`);
    }
    return;
  }
  
  if (prioritize) {
    console.log(`[Queue Manager] Prioritizing and adding TMDB ID ${id} (${type}) to front of queue.`);
    resolutionQueue.unshift({ type, id: id.toString() });
  } else {
    console.log(`[Queue Manager] Adding TMDB ID ${id} (${type}) to end of queue.`);
    resolutionQueue.push({ type, id: id.toString() });
  }
  triggerQueueProcessing();
};

const triggerQueueProcessing = async () => {
  if (isQueueProcessing) return;
  isQueueProcessing = true;
  
  while (resolutionQueue.length > 0) {
    const item = resolutionQueue.shift();
    let checkSuccess = false;
    try {
      const url = item.type === 'tv'
        ? `https://flixtor.to/tv/${item.id}/1/1`
        : `https://flixtor.to/movie/${item.id}`;
      
      const port = process.env.PORT || 3002;
      const resolveUrl = `http://127.0.0.1:${port}/api/resolve-stream?url=${encodeURIComponent(url)}`;
      
      console.log(`[Queue Resolver] Processing check for TMDB ${item.id} (${item.type})...`);
      const res = await fetch(resolveUrl, { timeout: 45000, agent: getAgent(resolveUrl) });
      const data = await res.json();
      checkSuccess = !!data.success;
      console.log(`[Queue Resolver] Completed check for TMDB ${item.id}:`, checkSuccess ? 'Stream Available' : 'No Stream');
    } catch (err) {
      console.error(`[Queue Resolver] Error checking TMDB ${item.id}:`, err.message);
    }
    
    // Wait between checks if there are more items:
    // 2 seconds for successes (fast Layer 1 resolution), 30 seconds for failures (Layer 2 Puppeteer fallback)
    if (resolutionQueue.length > 0) {
      const delay = checkSuccess ? 2000 : 30000;
      console.log(`[Queue Resolver] Waiting ${delay / 1000}s before next check...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  isQueueProcessing = false;
};

const scanComingSoonMovies = async () => {
  try {
    console.log('[Coming Soon Scanner] Initiating scan for unreleased theatrical and upcoming releases...');
    const apiKey = '2dca580c2a14b55200e784d157207b4d';
    const urls = [
      `https://api.themoviedb.org/3/trending/movie/day?api_key=${apiKey}`,
      `https://api.themoviedb.org/3/movie/upcoming?api_key=${apiKey}`
    ];
    
    const allItems = [];
    for (const url of urls) {
      try {
        const res = await fetch(url, { timeout: 10000, agent: getAgent(url) });
        if (res.ok) {
          const data = await res.json();
          if (data.results) {
            allItems.push(...data.results);
          }
        }
      } catch (e) {
        console.error(`[Coming Soon Scanner] Failed to fetch url ${url}:`, e.message);
      }
    }
    
    // Deduplicate by ID
    const uniqueItems = [];
    const seenIds = new Set();
    for (const item of allItems) {
      if (item.id && !seenIds.has(item.id)) {
        seenIds.add(item.id);
        uniqueItems.push(item);
      }
    }

    const todayStr = new Date().toISOString().split('T')[0];
    for (const item of uniqueItems) {
      const dateStr = item.release_date || '';
      
      let isCandidate = false;
      if (dateStr) {
        const releaseDate = new Date(dateStr);
        const today = new Date();
        const diffTime = releaseDate - today;
        const diffDays = diffTime / (1000 * 60 * 60 * 24);
        
        if (diffDays <= 0) {
          const daysSinceRelease = Math.ceil(Math.abs(diffDays));
          if (daysSinceRelease < 60) {
            isCandidate = true;
          }
        } else {
          if (diffDays <= 15) {
            isCandidate = true;
          }
        }
      }

      if (isCandidate) {
        const resStatus = db.prepare('SELECT is_available, last_checked FROM stream_resolutions WHERE tmdb_id = ?').get(item.id.toString());
        const now = Math.floor(Date.now() / 1000);
        
        // Queue if:
        // 1. Never checked before
        // 2. Marked as unavailable, and last check was more than 12 hours ago
        if (!resStatus || (resStatus.is_available === 0 && (now - resStatus.last_checked) > 12 * 60 * 60)) {
          console.log(`[Coming Soon Scanner] Found candidate unverified release: "${item.title}" (ID: ${item.id}, Date: ${dateStr}). Queueing check.`);
          addToResolutionQueue('movie', item.id.toString());
        }
      }
    }
  } catch (err) {
    console.error('[Coming Soon Scanner] Error during scan:', err.message);
  }
};

// Schedule Coming Soon scanning
setTimeout(() => {
  scanComingSoonMovies().catch(console.error);
}, 30000); // 30s delay on startup to let server fully initialize
setInterval(() => {
  scanComingSoonMovies().catch(console.error);
}, 4 * 60 * 60 * 1000); // every 4 hours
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
  CREATE TABLE IF NOT EXISTS stream_resolutions (
    tmdb_id TEXT PRIMARY KEY,
    is_available INTEGER,
    last_checked INTEGER,
    is_cam INTEGER DEFAULT NULL
  );
  CREATE TABLE IF NOT EXISTS system_settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );
  CREATE TABLE IF NOT EXISTS activity_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    detail TEXT NOT NULL,
    timestamp INTEGER DEFAULT (unixepoch())
  );
  CREATE TABLE IF NOT EXISTS session_replays (
    session_id TEXT PRIMARY KEY,
    visitor_id TEXT NOT NULL,
    ip TEXT,
    device TEXT,
    browser TEXT,
    os TEXT,
    current_path TEXT,
    created_at INTEGER,
    updated_at INTEGER
  );

  CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
  CREATE INDEX IF NOT EXISTS idx_comments_content ON comments(content_id, content_type);
  CREATE INDEX IF NOT EXISTS idx_comments_user_id ON comments(user_id);
  CREATE INDEX IF NOT EXISTS idx_watchlist_user_id ON watchlist(user_id);
  CREATE INDEX IF NOT EXISTS idx_history_user_id ON history(user_id);
  CREATE INDEX IF NOT EXISTS idx_history_timestamp ON history(timestamp);
  CREATE INDEX IF NOT EXISTS idx_support_chats_user ON support_chats(user_id);
  CREATE INDEX IF NOT EXISTS idx_chat_messages_chat ON chat_messages(chat_id);
  CREATE INDEX IF NOT EXISTS idx_activity_log_timestamp ON activity_log(timestamp);
  CREATE INDEX IF NOT EXISTS idx_watchlist_user_content ON watchlist(user_id, content_id, content_type);
  CREATE INDEX IF NOT EXISTS idx_history_user_content ON history(user_id, content_id, season, episode);
  CREATE INDEX IF NOT EXISTS idx_session_replays_updated ON session_replays(updated_at);
`);

// Seed admin VIP account from env vars on startup
try {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPass = process.env.ADMIN_PASSWORD;
  if (adminEmail && adminPass) {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
    if (!existing) {
      const hash = bcrypt.hashSync(adminPass, 10);
      const vipExpires = Math.floor(Date.now() / 1000) + (10 * 365 * 24 * 60 * 60);
      db.prepare('INSERT INTO users (email, password_hash, vip_expires_at, created_at) VALUES (?, ?, ?, ?)').run(adminEmail, hash, vipExpires, Math.floor(Date.now() / 1000));
      console.log('Admin VIP account created:', adminEmail);
    } else {
      db.prepare('UPDATE users SET vip_expires_at = ? WHERE email = ?').run(Math.floor(Date.now() / 1000) + (10 * 365 * 24 * 60 * 60), adminEmail);
    }
  }
} catch (e) {
  console.error('Admin seed error:', e.message);
}

// Seed default settings if not exists
try {
  const hasSlots = db.prepare("SELECT value FROM system_settings WHERE key = 'totalSlots'").get();
  if (!hasSlots) {
    db.prepare("INSERT INTO system_settings (key, value) VALUES ('totalSlots', '100')").run();
  }
  const hasOverride = db.prepare("SELECT value FROM system_settings WHERE key = 'serverFullOverride'").get();
  if (!hasOverride) {
    db.prepare("INSERT INTO system_settings (key, value) VALUES ('serverFullOverride', '0')").run();
  }
  const hasAnnText = db.prepare("SELECT value FROM system_settings WHERE key = 'announcementText'").get();
  if (!hasAnnText) {
    db.prepare("INSERT INTO system_settings (key, value) VALUES ('announcementText', 'Welcome to JFilms.net!')").run();
  }
  const hasAnnActive = db.prepare("SELECT value FROM system_settings WHERE key = 'announcementActive'").get();
  if (!hasAnnActive) {
    db.prepare("INSERT INTO system_settings (key, value) VALUES ('announcementActive', '0')").run();
  }
} catch (e) {
  console.error("Error seeding system_settings:", e);
}

const getSystemSetting = (key, defaultVal) => {
  try {
    const row = db.prepare('SELECT value FROM system_settings WHERE key = ?').get(key);
    return row ? row.value : defaultVal;
  } catch (e) {
    return defaultVal;
  }
};

const logAdminActivity = (type, detail) => {
  try {
    db.prepare('INSERT INTO activity_log (type, detail) VALUES (?, ?)').run(type, detail);
  } catch (err) {
    console.error('Failed to log admin activity:', err.message);
  }
};

try {
  db.exec('ALTER TABLE history ADD COLUMN backdrop TEXT;');
} catch (e) {
  // Column already exists
}

try {
  db.exec('ALTER TABLE history ADD COLUMN category TEXT DEFAULT "general";');
} catch (e) {
  // Column already exists
}

try {
  db.exec('ALTER TABLE stream_resolutions ADD COLUMN is_cam INTEGER;');
} catch (e) {
  // Column already exists
}

try {
  db.exec('ALTER TABLE users ADD COLUMN reset_token TEXT DEFAULT NULL;');
} catch (e) {
  // Column already exists
}

try {
  db.exec('ALTER TABLE users ADD COLUMN reset_token_expires INTEGER DEFAULT NULL;');
} catch (e) {
  // Column already exists
}

// Database query optimization indexes
try {
  db.exec('CREATE INDEX IF NOT EXISTS idx_comments_content ON comments(content_id);');
} catch (e) {}

try {
  db.exec('CREATE INDEX IF NOT EXISTS idx_watchlist_user ON watchlist(user_id);');
} catch (e) {}

try {
  db.exec('CREATE INDEX IF NOT EXISTS idx_history_user ON history(user_id);');
} catch (e) {}

try {
  db.exec('CREATE INDEX IF NOT EXISTS idx_history_lookup ON history(user_id, content_id, content_type);');
} catch (e) {}

const isVip = (u) => u && u.vip_expires_at && u.vip_expires_at > Math.floor(Date.now() / 1000);

const authenticate = (req, res, next) => {
  let t = req.cookies?.token;
  if (!t) {
    t = req.headers.authorization?.split(' ')[1];
  }
  if (!t && req.query.token) {
    t = req.query.token;
  }
  if (!t || t === 'logged-in') { req.user = null; return next(); }
  try { req.user = jwt.verify(t, JWT_SECRET); } catch { req.user = null; }
  next();
};

const TMDB_API_KEY = '2dca580c2a14b55200e784d157207b4d';
const TMDB_BASE = 'https://api.themoviedb.org/3';

const tmdbCache = new Map();
const TMDB_CACHE_TTL = 10 * 60 * 1000; // 10 minutes cache TTL for public TMDB listings/metadata

async function fetchTMDB(endpoint, params = {}) {
  const url = new URL(`${TMDB_BASE}${endpoint}`);
  url.searchParams.append('api_key', TMDB_API_KEY);
  for (const [k, v] of Object.entries(params)) url.searchParams.append(k, v);
  const cacheKey = url.toString();

  // Return cached result if fresh
  const cached = tmdbCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < TMDB_CACHE_TTL) {
    return cached.data;
  }

  try {
    const res = await fetch(cacheKey, { timeout: 10000, agent: getAgent(cacheKey) });
    const data = await res.json();
    
    // Don't cache error statuses
    if (data && data.success === false && data.status_code) {
      return data;
    }

    tmdbCache.set(cacheKey, { data, timestamp: Date.now() });
    return data;
  } catch (e) {
    console.error('TMDB Fetch Error:', e);
    return { results: [] };
  }
}

function transformTMDB(item, type) {
  const dateStr = item.release_date || item.first_air_date || '';
  let isReleased = false;
  
  if (dateStr) {
    const todayStr = new Date().toISOString().split('T')[0];
    isReleased = dateStr <= todayStr;
  }

  // Force Scary Movie reboot (ID 1273221) to be unreleased (Coming Soon only)
  if (item.id && String(item.id) === '1273221') {
    isReleased = false;
  }

  let isCam = false;
  if (item.id) {
    try {
      const resStatus = db.prepare('SELECT is_available, last_checked, is_cam FROM stream_resolutions WHERE tmdb_id = ?').get(item.id.toString());
      if (resStatus && resStatus.is_cam !== null) {
        isCam = resStatus.is_cam === 1;
      }



      if (resStatus) {
        if (resStatus.is_available === 1) {
          isReleased = true;
        } else {
          const isMovieType = type === 'movie' || (!type && !item.first_air_date);
          let isRecentTheatrical = false;
          if (isMovieType && dateStr) {
            const releaseDate = new Date(dateStr);
            const today = new Date();
            const diffTime = Math.abs(today - releaseDate);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            isRecentTheatrical = diffDays < 60;
          }

          if (isRecentTheatrical) {
            isReleased = false;
          } else if (isReleased) {
            let isOlderRelease = false;
            if (dateStr) {
              const releaseDate = new Date(dateStr);
              const today = new Date();
              const diffTime = Math.abs(today - releaseDate);
              const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
              isOlderRelease = diffDays > 60;
            }
            if (resStatus.is_available === 0 && !isResolutionStatusExpired(resStatus, dateStr) && !isOlderRelease) {
              isReleased = false;
            }
          }
        }
      }
    } catch (e) {
      // Ignore
    }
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
    isReleased,
    originalLanguage: item.original_language || '',
    isCam
  };
}

app.use(compression({
  filter: (req, res) => {
    // Never compress video/episode downloads, proxy streams, or static uploads
    if (req.path.startsWith('/api/download') || req.path.startsWith('/api/hls-stream') || req.path.startsWith('/uploads')) {
      return false;
    }
    return compression.filter(req, res);
  }
}));
app.use(cookieParser());

app.use(cors({
  origin: (origin, callback) => {
    // Allow any origin dynamically to prevent CORS blockages on the cloud server IP or custom domains
    callback(null, true);
  },
  credentials: true
}));

// Stripe Webhook Endpoint needs raw body parser, and MUST be defined before global express.json()
app.post(['/api/webhook', '/api/checkout/webhook'], express.raw({ type: 'application/json' }), async (req, res) => {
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
      const email = session.customer_details?.email?.toLowerCase();
      
      const expiresAt = Math.floor(Date.now() / 1000) + (days * 86400);
      
      if (userId) {
        // Logged-in user purchase
        db.prepare('UPDATE users SET vip_expires_at = ? WHERE id = ?').run(expiresAt, userId);
        console.log(`VIP granted to user ID ${userId} for ${days} days`);
        logAdminActivity('billing', `VIP extended for user ID ${userId} (${days} days) via Stripe`);
        const user = db.prepare('SELECT email FROM users WHERE id = ?').get(userId);
        if (user && user.email) {
          sendVipExtensionEmail(user.email, days);
        }
      } else if (email) {
        // Guest purchase
        const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
        if (user) {
          db.prepare('UPDATE users SET vip_expires_at = ? WHERE id = ?').run(expiresAt, user.id);
          console.log(`VIP granted to existing user ${email} for ${days} days`);
          logAdminActivity('billing', `VIP extended for existing user ${email} (${days} days) via Stripe`);
          sendVipExtensionEmail(email, days);
        } else {
          // Create new user account with generated VIP key / password
          const randomKey = 'JF-' + Math.random().toString(36).substring(2, 10).toUpperCase();
          const hash = await bcrypt.hash(randomKey, 10);
          db.prepare('INSERT INTO users (email, password_hash, vip_expires_at) VALUES (?, ?, ?)')
            .run(email, hash, expiresAt);
          
          console.log(`New VIP user created via Stripe webhook: ${email}`);
          logAdminActivity('billing', `New account created for ${email} (${days} days VIP) via Stripe. A secure VIP Key was generated and sent via email.`);
          sendVipKeyEmail(email, randomKey, days);
        }
      }
    }
    
    res.json({ received: true });
  } catch (err) {
    console.error('Webhook error:', err);
    res.status(400).json({ error: 'Webhook error' });
  }
});

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Security Headers Middleware: Protect from iframe embedding and other security threats
app.use((req, res, next) => {
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Content-Security-Policy', "frame-ancestors 'self'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  next();
});

// HTML escaping helper to prevent Cross-Site Scripting (XSS)
const escapeHtml = (unsafe) => {
  return String(unsafe || '')
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

// Rate Limiters for Security
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // Limit each IP to 20 requests per 15 minutes
  message: { success: false, message: 'Too many authentication attempts from this IP, please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { trustProxy: false },
});

const searchLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 30, // Limit each IP to 30 requests per minute
  message: { success: false, message: 'Too many search requests from this IP, please try again in a minute.' },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { trustProxy: false },
});

const commentLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 10, // Limit each IP to 10 comment requests per minute
  message: { success: false, message: 'Too many comments requests from this IP, please try again in a minute.' },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { trustProxy: false },
});

const chatLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 15, // Limit each IP to 15 chat requests per minute
  message: { success: false, message: 'Too many support chat requests from this IP, please try again in a minute.' },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { trustProxy: false },
});

// Apply rate limiters to endpoints
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/search', searchLimiter);
app.use('/api/comments', commentLimiter);
app.use('/api/support', chatLimiter);

// Auth Endpoints
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!password || password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }
    const hash = await bcrypt.hash(password, 10);
    const result = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)').run(email.toLowerCase(), hash);
    const token = jwt.sign({ id: result.lastInsertRowid, email: email.toLowerCase() }, JWT_SECRET, { expiresIn: '7d' });
    
    res.cookie('token', token, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    logAdminActivity('user', `New user registered: ${email.toLowerCase()}`);
    res.json({ success: true, token: 'logged-in', user: { email: email.toLowerCase(), vip_expires_at: null } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
    if (!user || !(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({ error: 'Invalid creds' });
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    
    res.cookie('token', token, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    res.json({ success: true, token: 'logged-in', user: { email: user.email, vip_expires_at: user.vip_expires_at } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: true,
    sameSite: 'strict'
  });
  res.json({ success: true, message: 'Logged out successfully' });
});

app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email address is required.' });

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
    
    // Check if user exists and is VIP (Resets are for VIP only)
    if (!user) {
      return res.status(400).json({ error: 'This email does not have a VIP account.' });
    }
    
    const now = Math.floor(Date.now() / 1000);
    const hasVip = user.vip_expires_at && user.vip_expires_at > now;
    if (!hasVip) {
      return res.status(400).json({ error: 'Password resets are restricted to active VIP accounts only.' });
    }

    // Generate token
    const token = crypto.randomBytes(32).toString('hex');
    const expires = now + 3600; // 1 hour expiration

    db.prepare('UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE id = ?')
      .run(token, expires, user.id);

    // Resolve Origin
    let origin = req.headers.origin;
    if (!origin && req.headers.referer) {
      try {
        const refUrl = new URL(req.headers.referer);
        origin = refUrl.origin;
      } catch (e) {}
    }
    if (!origin) {
      const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
      origin = `${proto}://${req.get('host')}`;
    }

    const baseUrl = process.env.APP_URL || origin;
    const resetLink = `${baseUrl}/resetpassword?token=${token}`;

    // Send Mail
    const mailOptions = {
      from: `"JFilms Support" <support@jfilms.net>`,
      to: user.email,
      subject: 'Reset Your JFilms Password',
      text: `Hello,\n\nYou requested to reset your password on JFilms.\n\nPlease click the link below to set a new password:\n\n${resetLink}\n\nThis link will expire in 1 hour.\n\nIf you did not request this, please ignore this email.\n\nBest regards,\nJFilms Support`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #222; background-color: #0c0c0c; color: #fff; border-radius: 10px;">
          <div style="text-align: center; border-bottom: 1px solid #333; padding-bottom: 20px;">
            <h1 style="color: #f59e0b; margin: 0;">Reset Your JFilms Password</h1>
          </div>
          <div style="padding: 20px 0; line-height: 1.6;">
            <p>Hello,</p>
            <p>You requested to reset your password (VIP Key) on <strong>JFilms</strong>.</p>
            <p>Please click the button below to set a new password:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetLink}" style="background-color: #f59e0b; color: #000; text-decoration: none; font-weight: bold; padding: 12px 30px; border-radius: 5px; font-size: 16px; display: inline-block;">Reset Password</a>
            </div>
            <p>This password reset link will expire in 1 hour.</p>
            <p>If you did not request this password reset, please ignore this email; your password will remain unchanged.</p>
          </div>
          <div style="text-align: center; border-top: 1px solid #333; padding-top: 20px; font-size: 12px; color: #666;">
            <p>Sent automatically by JFilms. Need support? Contact <a href="mailto:support@jfilms.net" style="color: #f59e0b;">support@jfilms.net</a>.</p>
          </div>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Password reset link sent successfully to ${user.email}`);
    res.json({ success: true, message: 'Password reset link sent to your email.' });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: 'Failed to request password reset.' });
  }
});

app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token) return res.status(400).json({ error: 'Reset token is required.' });
    if (!password || password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }

    const now = Math.floor(Date.now() / 1000);
    const user = db.prepare('SELECT * FROM users WHERE reset_token = ? AND reset_token_expires > ?').get(token, now);
    
    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired password reset token.' });
    }

    const hash = await bcrypt.hash(password, 10);
    db.prepare('UPDATE users SET password_hash = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?')
      .run(hash, user.id);

    logAdminActivity('user', `Password reset successfully for ${user.email}`);
    res.json({ success: true, message: 'Your password has been reset successfully.' });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Failed to reset password.' });
  }
});

app.get('/api/auth/me', authenticate, (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'No user' });
  const user = db.prepare('SELECT email, vip_expires_at FROM users WHERE id = ?').get(req.user.id);
  if (!user) {
    res.clearCookie('token');
    return res.status(401).json({ error: 'account_deleted' });
  }
  res.json({ success: true, user });
});

// Catalog Endpoints (TMDB Only)
app.get('/api/home', async (req, res) => {
  try {
    const cached = getCache('tmdb_home');
    if (cached) return res.json({ success: true, ...cached });
    const [m_data, t_data, u_data, sm_data, pass_data] = await Promise.all([
      fetchTMDB('/trending/movie/week'),
      fetchTMDB('/trending/tv/week'),
      fetchTMDB('/movie/upcoming'),
      fetchTMDB('/movie/1273221'),
      fetchTMDB('/movie/1368314')
    ]);
    const trendingMovies = m_data.results.map(i => transformTMDB(i, 'movie'));
    const trendingTv = t_data.results.map(i => transformTMDB(i, 'tv'));
    const allUpcoming = u_data.results.map(i => transformTMDB(i, 'movie'));
    
    let scaryMovie = null;
    if (sm_data && sm_data.id) {
      scaryMovie = transformTMDB(sm_data, 'movie');
    }
    
    let passengerMovie = null;
    if (pass_data && pass_data.id) {
      passengerMovie = transformTMDB(pass_data, 'movie');
    }
    
    const moviesList = trendingMovies.filter(m => {
      const isAsian = ['ja', 'ko', 'zh', 'cn'].includes(m.originalLanguage);
      const hasPoster = m.poster && !m.poster.includes('placehold.co');
      return m.isReleased && !isAsian && hasPoster;
    });

    if (passengerMovie) {
      const idx = moviesList.findIndex(m => m.id === passengerMovie.id);
      if (idx !== -1) moviesList.splice(idx, 1);
      moviesList.unshift(passengerMovie);
    }

    const movies = moviesList.slice(0, 12);

    const tv = trendingTv.filter(t => {
      const isAsian = ['ja', 'ko', 'zh', 'cn'].includes(t.originalLanguage);
      const hasPoster = t.poster && !t.poster.includes('placehold.co');
      return t.isReleased && !isAsian && hasPoster;
    }).slice(0, 12);

    const comingSoonRaw = [...trendingMovies, ...allUpcoming].filter(m => {
      const isAsian = ['ja', 'ko', 'zh', 'cn'].includes(m.originalLanguage);
      const hasPoster = m.poster && !m.poster.includes('placehold.co');
      return !m.isReleased && !isAsian && hasPoster;
    });

    if (scaryMovie && !scaryMovie.isReleased) {
      comingSoonRaw.unshift(scaryMovie);
    }

    const seen = new Set();
    const comingSoon = [];
    for (const m of comingSoonRaw) {
      if (!seen.has(m.id)) { seen.add(m.id); comingSoon.push(m); }
    }
    
    setCache('tmdb_home', { movies, tv, comingSoon: comingSoon.slice(0, 12) });
    res.json({ success: true, movies, tv, comingSoon: comingSoon.slice(0, 12) });
  } catch (err) { res.status(500).json({ success: false }); }
});

const MOVIE_GENRES = {
  'Action': 28,
  'Adventure': 12,
  'Animation': 16,
  'Comedy': 35,
  'Crime': 80,
  'Documentary': 99,
  'Drama': 18,
  'Family': 10751,
  'Fantasy': 14,
  'History': 36,
  'Horror': 27,
  'Music': 10402,
  'Mystery': 9648,
  'Romance': 10749,
  'Science-Fiction': 878,
  'Thriller': 53,
  'War': 10752,
  'Western': 37
};

const TV_GENRES = {
  'Action': 10759,
  'Adventure': 10759,
  'Animation': 16,
  'Comedy': 35,
  'Crime': 80,
  'Documentary': 99,
  'Drama': 18,
  'Family': 10751,
  'Fantasy': 10765,
  'Horror': 9648,
  'Music': 10766,
  'Mystery': 9648,
  'Romance': 10766,
  'Science-Fiction': 10765,
  'Thriller': 9648,
  'War': 10768,
  'Western': 37
};

app.get('/api/movies', async (req, res) => {
  try {
    const { sort = 'latest', genre = 'All', from = 'all', to = 'all', rating = 'all', page = 1 } = req.query;
    const cacheKey = `tmdb_movies_${sort}_${genre}_${from}_${to}_${rating}_page_${page}`;
    const cached = getCache(cacheKey);
    if (cached) {
      return res.json({ success: true, results: cached.results, totalPages: cached.totalPages, page: parseInt(page) });
    }

    const hasFilters = genre !== 'All' || from !== 'all' || to !== 'all' || rating !== 'all' || sort === 'name';
    
    let results = [];
    let totalPages = 500;

    if (!hasFilters) {
      // Use curated endpoints for default views
      let endpoint = '/movie/now_playing';
      if (sort === 'rated') {
        endpoint = '/movie/top_rated';
      } else if (sort === 'popularity' || sort === 'new' || sort === 'p' || sort === 'p7') {
        endpoint = '/movie/popular';
      }
      
      const data = await fetchTMDB(endpoint, { page });
      results = (data.results || [])
        .map(i => transformTMDB(i, 'movie'))
        .filter(m => m.isReleased);
      
      totalPages = Math.min(data.total_pages || 1, 500);
    } else {
      // Use discover endpoint with filters and Western language constraint
      const todayStr = new Date().toISOString().split('T')[0];
      let maxReleaseDate = todayStr;
      
      if (sort === 'latest') {
        const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
        maxReleaseDate = sixtyDaysAgo.toISOString().split('T')[0];
      }

      const params = {
        page,
        'primary_release_date.lte': maxReleaseDate,
        with_original_language: 'en|es|fr|de|it|pt|nl|sv|no|da|fi|ru|pl'
      };

      // Sort mapping
      if (sort === 'latest') {
        params.sort_by = 'primary_release_date.desc';
      } else if (sort === 'rated') {
        params.sort_by = 'vote_average.desc';
        params['vote_count.gte'] = 100;
      } else if (sort === 'name') {
        params.sort_by = 'title.asc';
      } else {
        params.sort_by = 'popularity.desc';
      }

      // Genre mapping
      if (genre !== 'All' && MOVIE_GENRES[genre]) {
        params.with_genres = MOVIE_GENRES[genre];
      }

      // Year range mapping
      if (from !== 'all') {
        params['primary_release_date.gte'] = `${from}-01-01`;
      }
      if (to !== 'all') {
        const toDateStr = `${to}-12-31`;
        params['primary_release_date.lte'] = toDateStr < maxReleaseDate ? toDateStr : maxReleaseDate;
      }

      // Rating mapping
      if (rating !== 'all') {
        params['vote_average.gte'] = parseFloat(rating);
      }

      const data = await fetchTMDB('/discover/movie', params);
      results = (data.results || [])
        .map(i => transformTMDB(i, 'movie'))
        .filter(m => m.isReleased);
      
      totalPages = Math.min(data.total_pages || 1, 500);
    }

    // Post-filter to strictly exclude Asian content and ensure poster exists
    results = results.filter(m => {
      const isAsian = ['ja', 'ko', 'zh', 'cn'].includes(m.originalLanguage);
      const hasPoster = m.poster && !m.poster.includes('placehold.co');
      return !isAsian && hasPoster;
    });

    setCache(cacheKey, { results, totalPages });
    res.json({ success: true, results, totalPages, page: parseInt(page) });
  } catch (err) {
    console.error('Movies API error:', err);
    res.status(500).json({ success: false });
  }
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
    const { sort = 'latest', genre = 'All', from = 'all', to = 'all', rating = 'all', page = 1 } = req.query;
    const cacheKey = `tmdb_tv_${sort}_${genre}_${from}_${to}_${rating}_page_${page}`;
    const cached = getCache(cacheKey);
    if (cached) {
      return res.json({ success: true, results: cached.results, totalPages: cached.totalPages, page: parseInt(page) });
    }

    const hasFilters = genre !== 'All' || from !== 'all' || to !== 'all' || rating !== 'all' || sort === 'name';
    
    let results = [];
    let totalPages = 500;

    if (!hasFilters) {
      // Use curated endpoints for default views
      let endpoint = '/tv/on_the_air';
      if (sort === 'rated') {
        endpoint = '/tv/top_rated';
      } else if (sort === 'popularity' || sort === 'new' || sort === 'p' || sort === 'p7') {
        endpoint = '/tv/popular';
      }
      
      const data = await fetchTMDB(endpoint, { page });
      results = (data.results || [])
        .map(i => transformTMDB(i, 'tv'))
        .filter(t => t.isReleased);
      
      totalPages = Math.min(data.total_pages || 1, 500);
    } else {
      // Use discover endpoint with filters and Western language constraint
      const todayStr = new Date().toISOString().split('T')[0];
      const params = {
        page,
        'first_air_date.lte': todayStr,
        with_original_language: 'en|es|fr|de|it|pt|nl|sv|no|da|fi|ru|pl'
      };

      // Sort mapping
      if (sort === 'latest') {
        params.sort_by = 'first_air_date.desc';
      } else if (sort === 'rated') {
        params.sort_by = 'vote_average.desc';
        params['vote_count.gte'] = 50;
      } else if (sort === 'name') {
        params.sort_by = 'name.asc';
      } else {
        params.sort_by = 'popularity.desc';
      }

      // Genre mapping
      if (genre !== 'All' && TV_GENRES[genre]) {
        params.with_genres = TV_GENRES[genre];
      }

      // Year range mapping
      if (from !== 'all') {
        params['first_air_date.gte'] = `${from}-01-01`;
      }
      if (to !== 'all') {
        params['first_air_date.lte'] = `${to}-12-31`;
      }

      // Rating mapping
      if (rating !== 'all') {
        params['vote_average.gte'] = parseFloat(rating);
      }

      const data = await fetchTMDB('/discover/tv', params);
      results = (data.results || [])
        .map(i => transformTMDB(i, 'tv'))
        .filter(t => t.isReleased);
      
      totalPages = Math.min(data.total_pages || 1, 500);
    }

    // Post-filter to strictly exclude Asian content and ensure poster exists
    results = results.filter(t => {
      const isAsian = ['ja', 'ko', 'zh', 'cn'].includes(t.originalLanguage);
      const hasPoster = t.poster && !t.poster.includes('placehold.co');
      return !isAsian && hasPoster;
    });

    setCache(cacheKey, { results, totalPages });
    res.json({ success: true, results, totalPages, page: parseInt(page) });
  } catch (err) {
    console.error('TV API error:', err);
    res.status(500).json({ success: false });
  }
});

app.get('/api/asian', async (req, res) => {
  try {
    const page = req.query.page || 1;
    const category = req.query.category || 'all'; // 'all', 'kdrama', 'anime', 'donghua'
    const sort = req.query.sort || 'popularity'; // 'popularity', 'latest', 'rated'
    
    const cacheKey = `tmdb_asian_${category}_${sort}_${page}`;
    const cached = getCache(cacheKey);
    if (cached) {
      return res.json({ success: true, results: cached, totalPages: 500, page: parseInt(page) });
    }

    const todayStr = new Date().toISOString().split('T')[0];
    let sort_by = 'popularity.desc';
    const params = { 
      page, 
      sort_by,
      'first_air_date.lte': todayStr // Ensure the shows have already started airing
    };

    if (sort === 'latest') {
      params.sort_by = 'first_air_date.desc';
    } else if (sort === 'rated') {
      params.sort_by = 'vote_average.desc';
      params['vote_count.gte'] = 50; // Filter out low-vote entries
    }

    if (category === 'kdrama') {
      params.with_original_language = 'ko';
    } else if (category === 'anime') {
      params.with_original_language = 'ja';
      params.with_genres = '16'; // Animation
    } else if (category === 'donghua') {
      params.with_original_language = 'zh|cn';
      params.with_genres = '16'; // Animation
    } else {
      params.with_original_language = 'ko|ja|zh|cn';
    }

    const data = await fetchTMDB('/discover/tv', params);
    const results = (data.results || [])
      .map(i => transformTMDB(i, 'tv'))
      .filter(t => t.isReleased);

    setCache(cacheKey, results);
    res.json({ success: true, results, totalPages: Math.min(data.total_pages || 1, 500), page: parseInt(page) });
  } catch (err) {
    console.error('Asian API error:', err);
    res.status(500).json({ success: false });
  }
});

// --- COMICS CACHING HELPERS FOR NATIVE CHAPTERS ---
const nativeMangaCache = new Map();

async function hasNativeChapters(mangaId) {
  if (nativeMangaCache.has(mangaId)) {
    return nativeMangaCache.get(mangaId);
  }

  const feedUrl = `https://api.mangadex.org/manga/${mangaId}/feed?limit=1&translatedLanguage[]=en&includeExternalUrl=0`;
  try {
    const response = await fetch(feedUrl, {
      headers: { 'User-Agent': 'JFilms/1.0 (contact: support@jfilms.tv)' },
      agent: getAgent(feedUrl)
    });
    if (!response.ok) {
      return true; // Fallback so we don't accidentally hide valid manga on transient error
    }
    const data = await response.json();
    const hasNative = (data.total || 0) > 0;
    nativeMangaCache.set(mangaId, hasNative);
    return hasNative;
  } catch (err) {
    console.error(`Error checking native chapters for manga ${mangaId}:`, err);
    return true; // Fallback
  }
}

async function filterNativeManga(mangaList) {
  const filtered = [];
  const cacheChecked = [];
  const uncached = [];

  for (const m of mangaList) {
    if (nativeMangaCache.has(m.id)) {
      if (nativeMangaCache.get(m.id)) {
        cacheChecked.push(m);
      }
    } else {
      uncached.push(m);
    }
  }

  // Fetch uncached items with limited concurrency (3) and a delay between chunks
  const concurrency = 3;
  for (let i = 0; i < uncached.length; i += concurrency) {
    const chunk = uncached.slice(i, i + concurrency);
    const chunkResults = await Promise.all(chunk.map(async (m) => {
      const isNative = await hasNativeChapters(m.id);
      return isNative ? m : null;
    }));
    for (const res of chunkResults) {
      if (res) {
        cacheChecked.push(res);
      }
    }
    if (i + concurrency < uncached.length) {
      await new Promise(resolve => setTimeout(resolve, 150));
    }
  }

  // Preserve the original order of the mangaList
  const orderMap = new Map(mangaList.map((m, idx) => [m.id, idx]));
  cacheChecked.sort((a, b) => orderMap.get(a.id) - orderMap.get(b.id));

  return cacheChecked;
}

// --- COMICS ENDPOINTS ---
app.get('/api/comics', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const category = req.query.category || 'all'; // 'all', 'manga', 'manhwa', 'manhua'
    const sort = req.query.sort || 'popularity'; // 'popularity', 'latest'
    const q = req.query.q || '';

    const cacheKey = `mangadex_list_${category}_${sort}_${page}_${q}`;
    const cached = getCache(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const limit = 24;
    const offset = (page - 1) * limit;

    const queryParams = [
      `limit=${limit}`,
      `offset=${offset}`,
      `includes[]=cover_art`,
      `contentRating[]=safe`,
      `contentRating[]=suggestive`,
      `contentRating[]=erotica`,
      `availableTranslatedLanguage[]=en`,
      `hasAvailableChapters=true`
    ];

    if (q) {
      queryParams.push(`title=${encodeURIComponent(q)}`);
    }

    if (category === 'manga') {
      queryParams.push(`originalLanguage[]=ja`);
    } else if (category === 'manhwa') {
      queryParams.push(`originalLanguage[]=ko`);
    } else if (category === 'manhua') {
      queryParams.push(`originalLanguage[]=zh`);
      queryParams.push(`originalLanguage[]=zh-hk`);
    } else {
      queryParams.push(`originalLanguage[]=ja`);
      queryParams.push(`originalLanguage[]=ko`);
      queryParams.push(`originalLanguage[]=zh`);
      queryParams.push(`originalLanguage[]=zh-hk`);
    }

    if (sort === 'latest') {
      queryParams.push(`order[createdAt]=desc`);
    } else {
      queryParams.push(`order[followedCount]=desc`);
    }

    const mangaUrl = `https://api.mangadex.org/manga?${queryParams.join('&')}`;
    const response = await fetch(mangaUrl, {
      headers: { 'User-Agent': 'JFilms/1.0 (contact: support@jfilms.tv)' },
      agent: getAgent(mangaUrl)
    });

    if (!response.ok) {
      throw new Error(`MangaDex returned status ${response.status}`);
    }

    const data = await response.json();
    let results = (data.data || []).map(m => {
      const title = m.attributes.title.en || m.attributes.title.ja || Object.values(m.attributes.title)[0] || 'Untitled';
      let description = '';
      if (m.attributes.description) {
        description = m.attributes.description.en || Object.values(m.attributes.description)[0] || '';
      }
      const coverRel = m.relationships?.find(r => r.type === 'cover_art');
      const fileName = coverRel?.attributes?.fileName;
      const followedCount = m.attributes.followedCount || 0;
      const rating = (7.5 + Math.min(followedCount / 20000, 2.3)).toFixed(1);

      return {
        id: m.id,
        title,
        description,
        originalLanguage: m.attributes.originalLanguage,
        status: m.attributes.status,
        year: m.attributes.year || 'N/A',
        rating,
        poster: fileName 
          ? `/api/comics/image-loader?url=${encodeURIComponent(`https://uploads.mangadex.org/covers/${m.id}/${fileName}.256.jpg`)}`
          : 'https://placehold.co/256x384/0a0a0a/fff?text=No+Cover',
        posterFull: fileName 
          ? `/api/comics/image-loader?url=${encodeURIComponent(`https://uploads.mangadex.org/covers/${m.id}/${fileName}`)}`
          : 'https://placehold.co/256x384/0a0a0a/fff?text=No+Cover'
      };
    });

    // Filter out external-only manga
    results = await filterNativeManga(results);

    const total = data.total || 0;
    const totalPages = Math.min(Math.ceil(total / limit), 416);
    const responseData = { success: true, results, totalPages, page };
    setCache(cacheKey, responseData);
    res.json(responseData);
  } catch (err) {
    console.error('Comics API error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/comics/manga/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const cacheKey = `mangadex_detail_${id}`;
    const cached = getCache(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const detailUrl = `https://api.mangadex.org/manga/${id}?includes[]=cover_art`;
    const response = await fetch(detailUrl, {
      headers: { 'User-Agent': 'JFilms/1.0 (contact: support@jfilms.tv)' },
      agent: getAgent(detailUrl)
    });

    if (!response.ok) {
      throw new Error(`MangaDex detail returned status ${response.status}`);
    }

    const data = await response.json();
    const m = data.data;
    if (!m) {
      return res.status(404).json({ success: false, error: 'Manga not found' });
    }

    const title = m.attributes.title.en || m.attributes.title.ja || Object.values(m.attributes.title)[0] || 'Untitled';
    let description = '';
    if (m.attributes.description) {
      description = m.attributes.description.en || Object.values(m.attributes.description)[0] || '';
    }
    const coverRel = m.relationships?.find(r => r.type === 'cover_art');
    const fileName = coverRel?.attributes?.fileName;
    const rating = '8.5';

    const result = {
      id: m.id,
      title,
      description,
      originalLanguage: m.attributes.originalLanguage,
      status: m.attributes.status,
      year: m.attributes.year || 'N/A',
      rating,
      poster: fileName 
        ? `/api/comics/image-loader?url=${encodeURIComponent(`https://uploads.mangadex.org/covers/${m.id}/${fileName}.256.jpg`)}`
        : 'https://placehold.co/256x384/0a0a0a/fff?text=No+Cover',
      posterFull: fileName 
        ? `/api/comics/image-loader?url=${encodeURIComponent(`https://uploads.mangadex.org/covers/${m.id}/${fileName}`)}`
        : 'https://placehold.co/256x384/0a0a0a/fff?text=No+Cover'
    };

    const responseData = { success: true, result };
    setCache(cacheKey, responseData);
    res.json(responseData);
  } catch (err) {
    console.error('Comics Detail API error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/comics/manga/:id/chapters', async (req, res) => {
  try {
    const { id } = req.params;
    const cacheKey = `mangadex_chapters_${id}`;
    const cached = getCache(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const feedUrl = `https://api.mangadex.org/manga/${id}/feed?limit=500&translatedLanguage[]=en&order[chapter]=asc&includeExternalUrl=0`;
    const response = await fetch(feedUrl, {
      headers: { 'User-Agent': 'JFilms/1.0 (contact: support@jfilms.tv)' },
      agent: getAgent(feedUrl)
    });

    if (!response.ok) {
      throw new Error(`MangaDex feed returned status ${response.status}`);
    }

    const data = await response.json();
    const chapters = [];
    const seenChapters = new Set();
    
    for (const ch of (data.data || [])) {
      const chNum = ch.attributes.chapter;
      if (!chNum) continue;

      // Failsafe filter to exclude chapters with external links or 0 pages
      if (ch.attributes.pages === 0 || ch.attributes.externalUrl) {
        continue;
      }

      if (!seenChapters.has(chNum)) {
        seenChapters.add(chNum);
        chapters.push({
          id: ch.id,
          chapter: chNum,
          title: ch.attributes.title || `Chapter ${chNum}`,
          volume: ch.attributes.volume || '',
          pages: ch.attributes.pages,
          externalUrl: null
        });
      }
    }

    // Sort chapters naturally by chapter number
    chapters.sort((a, b) => {
      const aNum = parseFloat(a.chapter) || 0;
      const bNum = parseFloat(b.chapter) || 0;
      return aNum - bNum;
    });

    const responseData = { success: true, chapters };
    setCache(cacheKey, responseData);
    res.json(responseData);
  } catch (err) {
    console.error('Comics Chapters API error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/comics/chapter/:chapterId/pages', async (req, res) => {
  try {
    const { chapterId } = req.params;
    const cacheKey = `mangadex_pages_${chapterId}`;
    const cached = getCache(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const pagesUrl = `https://api.mangadex.org/at-home/server/${chapterId}`;
    const response = await fetch(pagesUrl, {
      headers: { 'User-Agent': 'JFilms/1.0 (contact: support@jfilms.tv)' },
      agent: getAgent(pagesUrl)
    });

    if (!response.ok) {
      throw new Error(`MangaDex at-home returned status ${response.status}`);
    }

    const data = await response.json();
    const baseUrl = data.baseUrl;
    const hash = data.chapter?.hash;
    const files = data.chapter?.data || [];

    if (!baseUrl || !hash || files.length === 0) {
      return res.status(400).json({ success: false, error: 'External chapters or chapters without pages are not supported.' });
    }

    const pages = files.map(file => {
      const originalUrl = `${baseUrl}/data/${hash}/${file}`;
      return `/api/comics/image-loader?url=${encodeURIComponent(originalUrl)}`;
    });

    const responseData = { success: true, pages };
    setCache(cacheKey, responseData);
    res.json(responseData);
  } catch (err) {
    console.error('Comics Pages API error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/comics/image-loader', async (req, res) => {
  const imageUrl = req.query.url;
  if (!imageUrl) {
    return res.status(400).send('Missing url parameter');
  }

  try {
    const parsed = new URL(imageUrl);
    const hostname = parsed.hostname;
    if (!hostname.endsWith('mangadex.org') && !hostname.endsWith('mangadex.network')) {
      return res.status(400).send('Invalid domain');
    }
  } catch (e) {
    return res.status(400).send('Invalid url format');
  }

  try {
    const response = await fetch(imageUrl, {
      headers: {
        'User-Agent': 'JFilms/1.0 (contact: support@jfilms.tv)',
        'Accept': 'image/*'
      },
      agent: getAgent(imageUrl)
    });

    if (!response.ok) {
      return res.status(response.status).send('Failed to fetch image');
    }

    res.setHeader('Content-Type', response.headers.get('content-type') || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache for 1 day
    response.body.pipe(res);
  } catch (err) {
    console.error('Comics Image Proxy error:', err);
    res.status(500).send('Error proxying image');
  }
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

app.get('/api/info/:type/:id', async (req, res) => {
  try {
    const { type, id } = req.params;
    const tmdbType = type === 'tv' ? 'tv' : 'movie';
    const data = await fetchTMDB(`/${tmdbType}/${id}`, { append_to_response: 'credits,videos,release_dates' });
    if (!data || data.status_code === 34) return res.status(404).json({ success: false });
    const genres = (data.genres || []).map(g => g.name);
    const year = (data.release_date || data.first_air_date || '').split('-')[0];
    const dateStr = data.release_date || data.first_air_date || '';
    let isReleased = false;
    if (dateStr) {
      const todayStr = new Date().toISOString().split('T')[0];
      isReleased = dateStr <= todayStr;
    }
    
    let isCam = false;
    if (type === 'movie' && isReleased && dateStr) {
      // First check DB override
      let dbIsCam = null;
      try {
        const resStatus = db.prepare('SELECT is_cam FROM stream_resolutions WHERE tmdb_id = ?').get(id.toString());
        if (resStatus && resStatus.is_cam !== null) {
          dbIsCam = resStatus.is_cam === 1;
        }
      } catch (e) {}

      if (dbIsCam !== null) {
        isCam = dbIsCam;
      } else {
        // Automatically check TMDB release_dates for digital release
        const isDigitalAvailable = hasDigitalRelease(data);
        if (isDigitalAvailable) {
          isCam = false;
          // Cache this automatically in the database to speed up future queries!
          try {
            const now = Math.floor(Date.now() / 1000);
            const existing = db.prepare('SELECT is_available FROM stream_resolutions WHERE tmdb_id = ?').get(id.toString());
            if (existing) {
              db.prepare('UPDATE stream_resolutions SET is_cam = 0, last_checked = ? WHERE tmdb_id = ?')
                .run(now, id.toString());
            } else {
              db.prepare('INSERT INTO stream_resolutions (tmdb_id, is_available, last_checked, is_cam) VALUES (?, 1, ?, 0)')
                .run(id.toString(), now);
            }
          } catch (e) {}
        } else {
          // Fallback to the 45-day release date rule
          const releaseDate = new Date(dateStr);
          const today = new Date();
          const diffTime = Math.abs(today - releaseDate);
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          if (diffDays < 45) {
            isCam = true;
          }
        }
      }
    }
    
    // Mark specific movies as coming soon
    const title = (data.title || data.name || '').toLowerCase();
    const comingSoonMovies = ['scary movie'];
    if (comingSoonMovies.some(m => title.includes(m))) {
      isReleased = false;
    }

    // Check database stream resolution status and handle recent theatrical releases
    try {
      const resStatus = db.prepare('SELECT is_available, last_checked FROM stream_resolutions WHERE tmdb_id = ?').get(id.toString());
      if (resStatus && resStatus.is_available === 1) {
        isReleased = true;
      } else {
        let isRecentTheatrical = false;
        if (type === 'movie' && dateStr) {
          const releaseDate = new Date(dateStr);
          const today = new Date();
          const diffTime = Math.abs(today - releaseDate);
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          isRecentTheatrical = diffDays < 60;
        }

        if (isRecentTheatrical || !isReleased) {
          // If the release date is in the future, it remains false.
          // Otherwise, we don't override isReleased to false so that users can try playing it.
          const now = Math.floor(Date.now() / 1000);
          if (!resStatus || (now - resStatus.last_checked) > 12 * 60 * 60) {
            console.log(`[Background Resolver] Queueing background check for Coming Soon / theatrical movie ${id} (${data.title || data.name})...`);
            addToResolutionQueue(type, id, true);
          }
        } else {
          let isOlderRelease = false;
          if (dateStr) {
            const releaseDate = new Date(dateStr);
            const today = new Date();
            const diffTime = Math.abs(today - releaseDate);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            isOlderRelease = diffDays > 60;
          }

          if (resStatus && resStatus.is_available === 0 && !isResolutionStatusExpired(resStatus, dateStr) && !isOlderRelease) {
            // Do not override isReleased to false on detail query to allow users to try loading the stream
          }
          if (resStatus && resStatus.is_available === 0 && (isResolutionStatusExpired(resStatus, dateStr) || isOlderRelease)) {
            const now = Math.floor(Date.now() / 1000);
            if ((now - resStatus.last_checked) > 12 * 60 * 60) {
              console.log(`[Background Resolver] Failure cache expired. Queueing check for movie ${id} (${data.title || data.name})...`);
              addToResolutionQueue(type, id, true);
            }
          }
        }
      }
    } catch (e) {
      // Ignore
    }
    
    // Extract YouTube trailer key
    const videos = data.videos?.results || [];
    const trailer = videos.find(v => v.type === 'Trailer' && v.site === 'YouTube') || videos.find(v => v.site === 'YouTube');
    const trailerKey = trailer ? trailer.key : null;

    const cast = (data.credits?.cast || []).slice(0, 10).map(c => ({
      name: c.name,
      character: c.character,
      profilePath: c.profile_path ? `https://image.tmdb.org/t/p/w185${c.profile_path}` : null
    }));

    const resObj = {
      success: true,
      title: data.title || data.name,
      description: data.overview,
      year,
      releaseDate: dateStr || '',
      rating: data.vote_average?.toFixed(1) || 'N/A',
      poster: data.poster_path ? `https://image.tmdb.org/t/p/w500${data.poster_path}` : null,
      backdrop: data.backdrop_path ? `https://image.tmdb.org/t/p/w780${data.backdrop_path}` : null,
      genres,
      tmdbId: data.id.toString(),
      isReleased,
      isCam,
      runtime: data.runtime || data.episode_run_time?.[0] || 0,
      trailerKey,
      cast,
      originCountry: data.origin_country || [],
      originalLanguage: data.original_language || ''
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

// Endpoint to fetch TV Season Details from TMDB (episodes list, actual titles, stills/covers)
app.get('/api/info/tv/:id/season/:seasonNum', async (req, res) => {
  try {
    const { id, seasonNum } = req.params;
    const cacheKey = `tv_${id}_s${seasonNum}_episodes`;
    const cached = cache.get(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const data = await fetchTMDB(`/tv/${id}/season/${seasonNum}`);
    if (!data || !data.episodes) {
      return res.status(404).json({ success: false, error: 'Season not found' });
    }

    // Query DB to find episodes of this season marked as unavailable
    const rows = db.prepare('SELECT tmdb_id FROM stream_resolutions WHERE tmdb_id LIKE ? AND is_available = 0').all(`tv_${id}_s${seasonNum}e%`);
    const unavailableEpisodes = new Set(rows.map(r => {
      const match = r.tmdb_id.match(/e(\d+)$/);
      return match ? parseInt(match[1]) : null;
    }).filter(e => e !== null));

    const nowStr = new Date().toISOString().split('T')[0];

    const episodes = data.episodes
      .map(e => ({
        episode_number: e.episode_number,
        name: e.name || `Episode ${e.episode_number}`,
        air_date: e.air_date,
        still_path: e.still_path ? `https://image.tmdb.org/t/p/w300${e.still_path}` : null,
        overview: e.overview || ''
      }))
      .filter(e => {
        // Skip episodes that have not aired yet
        if (e.air_date && e.air_date > nowStr) {
          return false;
        }
        // Skip episodes that have been verified to have no video sources available
        return !unavailableEpisodes.has(e.episode_number);
      });

    const responseData = { success: true, episodes };
    cache.set(cacheKey, responseData);
    res.json(responseData);
  } catch (err) {
    console.error(`Error fetching season info for tv ${req.params.id} s${req.params.seasonNum}:`, err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/report-quality/:type/:id', authenticate, async (req, res) => {
  try {
    const { type, id } = req.params;
    const { isCam } = req.body;
    
    if (type !== 'movie') {
      return res.json({ success: true });
    }
    
    const isCamInt = isCam ? 1 : 0;
    const now = Math.floor(Date.now() / 1000);
    
    // Check if entry exists, insert if not, or update
    const existing = db.prepare('SELECT is_available, last_checked FROM stream_resolutions WHERE tmdb_id = ?').get(id.toString());
    
    if (existing) {
      db.prepare('UPDATE stream_resolutions SET is_cam = ?, last_checked = ? WHERE tmdb_id = ?')
        .run(isCamInt, now, id.toString());
    } else {
      db.prepare('INSERT INTO stream_resolutions (tmdb_id, is_available, last_checked, is_cam) VALUES (?, ?, ?, ?)')
        .run(id.toString(), 1, now, isCamInt);
    }
    
    // Clear caches
    for (const key of cache.keys()) {
      if (key.startsWith('tmdb_movies') || key.startsWith('tmdb_upcoming') || key === 'tmdb_home') {
        cache.delete(key);
      }
    }
    
    console.log(`[Quality Reporter] TMDB ${id} reported quality set is_cam to ${isCamInt}`);
    res.json({ success: true });
  } catch (err) {
    console.error('[Quality Reporter Error]:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

let browserInstance = null;
let isRealBrowser = false;
let edgeLaunchAttempted = false;

// Find Edge executable on Windows
function findEdgePath() {
  if (process.platform !== 'win32') return null;

  // Try where.exe first (fastest)
  try {
    const result = execSync('where.exe msedge', { encoding: 'utf8', timeout: 5000 }).trim();
    const first = result.split(/\r?\n/)[0];
    if (first && fs.existsSync(first)) return first;
  } catch (e) {}

  // Check common install locations
  const candidates = [
    path.join(process.env.PROGRAMFILES || 'C:\\Program Files', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
  ];
  for (const p of candidates) {
    if (p && fs.existsSync(p)) return p;
  }

  // Try registry as last resort
  try {
    const regOut = execSync(
      'reg query "HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\msedge.exe" /ve',
      { encoding: 'utf8', timeout: 5000 }
    );
    const match = regOut.match(/REG_SZ\s+(.+)/);
    if (match && fs.existsSync(match[1].trim())) return match[1].trim();
  } catch (e) {}

  return null;
}

// Launch Edge with remote debugging port if not already running
async function ensureEdgeDebugging() {
  // Check if port 9222 is already responding
  const isAlive = await new Promise(resolve => {
    const req = http.get('http://127.0.0.1:9222/json/version', { timeout: 2000 }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve(true));
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
  });

  if (isAlive) {
    console.log('[Stream Resolver] Port 9222 already active');
    return true;
  }

  if (edgeLaunchAttempted) {
    console.log('[Stream Resolver] Edge launch already attempted this session, skipping');
    return false;
  }
  edgeLaunchAttempted = true;

  const edgePath = findEdgePath();
  if (!edgePath) {
    console.log('[Stream Resolver] Edge not found on this system');
    return false;
  }

  // Kill existing Edge — it won't accept --remote-debugging-port if already running
  try {
    console.log('[Stream Resolver] Closing existing Edge instances...');
    execSync('taskkill /F /IM msedge.exe', { encoding: 'utf8', timeout: 5000, stdio: 'ignore' });
    await new Promise(r => setTimeout(r, 2000));
  } catch (e) {
    // No Edge running, that's fine
  }

  // Use the real Edge profile so VIP cookies are preserved
  const edgeUserData = path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Edge', 'User Data');
  console.log(`[Stream Resolver] Launching Edge with debug port: ${edgePath}`);
  const edgeProc = spawn(edgePath, [
    '--remote-debugging-port=9222',
    '--restore-last-session',
    '--no-first-run',
    `--user-data-dir=${edgeUserData}`,
  ], {
    detached: true,
    stdio: 'ignore',
    windowsHide: false,
  });
  edgeProc.unref();

  // Wait up to 10 seconds for the debug port to come alive
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 500));
    const ready = await new Promise(resolve => {
      const req = http.get('http://127.0.0.1:9222/json/version', { timeout: 2000 }, (res) => {
        let data = '';
        res.on('data', c => data += c);
        res.on('end', () => resolve(true));
      });
      req.on('error', () => resolve(false));
      req.on('timeout', () => { req.destroy(); resolve(false); });
    });
    if (ready) {
      console.log('[Stream Resolver] Edge launched and debug port ready');
      return true;
    }
  }

  console.log('[Stream Resolver] Edge launched but debug port not responding after 10s');
  return false;
}

async function getBrowser() {
  if (browserInstance && !browserInstance.connected) {
    console.log('[Stream Resolver] Browser singleton is disconnected. Recreating...');
    try {
      if (!isRealBrowser) await browserInstance.close().catch(() => {});
    } catch (e) {}
    browserInstance = null;
    isRealBrowser = false;
  }

  if (!browserInstance) {
    // Try connecting to an existing browser on port 9222 (only if already running — never kill/relaunch Edge)
    try {
      const wsUrl = await new Promise((resolve, reject) => {
        const req = http.get('http://127.0.0.1:9222/json/version', { timeout: 2000 }, (res) => {
          let data = '';
          res.on('data', c => data += c);
          res.on('end', () => {
            try {
              const info = JSON.parse(data);
              console.log(`[Stream Resolver] Found browser: ${info.Browser}`);
              resolve(info.webSocketDebuggerUrl);
            } catch (e) { reject(e); }
          });
        });
        req.on('error', reject);
        req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
      });

      browserInstance = await puppeteer.connect({ browserWSEndpoint: wsUrl });
      isRealBrowser = true;
      console.log('[Stream Resolver] Connected to real browser on port 9222!');
      browserInstance.on('disconnected', () => {
        console.log('[Stream Resolver] Real browser disconnected.');
        browserInstance = null;
        isRealBrowser = false;
      });
      return browserInstance;
    } catch (e) {
      console.log(`[Stream Resolver] No real browser on port 9222: ${e.message}`);
    }

    // Fallback: headless Puppeteer with stealth + VIP cookies
    try {
      console.log('[Stream Resolver] Launching headless stealth browser with VIP cookies...');
      browserInstance = await puppeteer.launch({
        headless: 'new',
        executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-blink-features=AutomationControlled',
          '--window-size=1920,1080',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--no-first-run',
          '--no-zygote'
        ]
      });
      isRealBrowser = false;

      // Inject Flixtor VIP cookies into the browser
      try {
        const cookiesPath = path.join(__dirname, 'cookies.json');
        if (fs.existsSync(cookiesPath)) {
          const cookieData = JSON.parse(fs.readFileSync(cookiesPath, 'utf8'));
          const cookieString = cookieData.cookieString || '';
          if (cookieString) {
            const page = await browserInstance.newPage();
            await page.goto('https://flixtor.to/', { waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {});
            const cookies = cookieString.split(';').map(c => c.trim()).filter(Boolean).map(c => {
              const eqIdx = c.indexOf('=');
              return {
                name: c.substring(0, eqIdx).trim(),
                value: c.substring(eqIdx + 1).trim(),
                domain: '.flixtor.to',
                path: '/',
                httpOnly: false,
                secure: true,
              };
            });
            await page.setCookie(...cookies);
            await page.close();
            console.log(`[Stream Resolver] Injected ${cookies.length} Flixtor VIP cookies`);
          }
        }
      } catch (cookieErr) {
        console.error('[Stream Resolver] Cookie injection error:', cookieErr.message);
      }

      browserInstance.on('disconnected', () => {
        console.log('[Stream Resolver] Browser disconnected event received.');
        browserInstance = null;
        isRealBrowser = false;
      });
    } catch (e) {
      console.error('[Stream Resolver] Puppeteer launch error:', e.message);
      return null;
    }
  }
  return browserInstance;
}

// Semaphore to limit concurrent Puppeteer page operations
let browserFetchActive = 0;
const BROWSER_FETCH_MAX_CONCURRENT = 3;
const browserFetchQueue = [];

function browserFetchQueued(url) {
  return new Promise((resolve) => {
    const run = () => {
      browserFetchActive++;
      browserFetchInner(url).then(result => {
        browserFetchActive--;
        resolve(result);
        if (browserFetchQueue.length > 0) {
          browserFetchQueue.shift()();
        }
      });
    };
    if (browserFetchActive < BROWSER_FETCH_MAX_CONCURRENT) {
      run();
    } else {
      browserFetchQueue.push(run);
    }
  });
}

async function browserFetchInner(url) {
  const browser = await getBrowser();
  if (!browser) return { ok: false, error: 'Browser not available' };

  const page = await browser.newPage();
  try {
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36');
    await page.setRequestInterception(true);
    page.on('request', req => {
      const rt = req.resourceType();
      if (rt === 'image' || rt === 'stylesheet' || rt === 'font') req.abort();
      else req.continue();
    });

    const response = await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    const status = response?.status() || 0;
    if (!response || !response.ok()) {
      console.log(`[browserFetch] page.goto failed: ${status} for ${url.substring(0, 60)}`);
      return { ok: false, status, error: `HTTP ${status}` };
    }
    const buffer = await response.buffer();
    const headerHex = buffer.slice(0, 16).toString('hex');
    const isTS = buffer[0] === 0x47;
    const isHTML = buffer.slice(0, 50).toString('utf8').includes('<');
    console.log(`[browserFetch] OK: ${buffer.length} bytes, header: ${headerHex}, isTS: ${isTS}, isHTML: ${isHTML}`);
    return { ok: true, status: 200, data: buffer.toString('base64'), length: buffer.length };
  } catch (e) {
    console.log(`[browserFetch] Error: ${e.message}`);
    return { ok: false, error: e.message };
  } finally {
    await page.close().catch(() => {});
  }
}

// Clean shutdown hooks
process.on('SIGINT', async () => {
  if (browserInstance) {
    await browserInstance.close().catch(() => {});
  }
  process.exit(0);
});
process.on('SIGTERM', async () => {
  if (browserInstance) {
    await browserInstance.close().catch(() => {});
  }
  process.exit(0);
});

const streamCache = new Map();
const cdnCookies = new Map(); // Store cookies per CDN domain for segment fetching
const subtitlesCache = new Map();
const activeCompileJobs = new Map();

// Periodically prune expired entries from all caches to prevent memory leaks
setInterval(() => {
  const now = Date.now();
  
  // 1. Prune liveVisitors (seen > 5 minutes ago)
  const fiveMinutes = 5 * 60 * 1000;
  for (const [id, data] of liveVisitors.entries()) {
    if (now - data.lastSeen > fiveMinutes) {
      liveVisitors.delete(id);
    }
  }

  // 2. Prune cache (older than 10 minutes)
  for (const [key, item] of cache.entries()) {
    if (now - item.time >= CACHE_TIME) {
      cache.delete(key);
    }
  }

  // 3. Prune streamCache (older than 30 minutes)
  for (const [key, item] of streamCache.entries()) {
    if (now - item.timestamp >= 30 * 60 * 1000) {
      streamCache.delete(key);
    }
  }

  // 4. Prune subtitlesCache (older than 24 hours)
  for (const [key, item] of subtitlesCache.entries()) {
    if (now - item.timestamp >= 24 * 60 * 60 * 1000) {
      subtitlesCache.delete(key);
    }
  }
  
  // 5. Prune imdbIdCache if it gets too large (> 1000 entries)
  if (imdbIdCache.size > 1000) {
    let count = 0;
    for (const key of imdbIdCache.keys()) {
      imdbIdCache.delete(key);
      count++;
      if (count >= 200) break;
    }
  }

  // 6. Prune tmdbCache (older than 10 minutes)
  for (const [key, item] of tmdbCache.entries()) {
    if (now * 1000 - item.timestamp >= TMDB_CACHE_TTL) {
      tmdbCache.delete(key);
    }
  }
  
  console.log(`[Cache Pruner] Cleaned up expired cache entries. Current sizes: liveVisitors=${liveVisitors.size}, cache=${cache.size}, streamCache=${streamCache.size}, subtitlesCache=${subtitlesCache.size}, imdbIdCache=${imdbIdCache.size}, tmdbCache=${tmdbCache.size}`);
}, 5 * 60 * 1000); // Run every 5 minutes

// HLS segment prefetching mechanism to prevent buffering on slow hosts
const playlistSegments = new Map();
const prefetchQueue = [];
const activePrefetches = new Set();
const activePrefetchControllers = new Map(); // maps segmentUrl -> AbortController
let activePrefetchWorkers = 0;
const MAX_PREFETCH_WORKERS = 5; // Capped to avoid host rate-limiting/blocking

function addPlaylistSegments(playlistUrl, segmentUrls) {
  if (playlistSegments.size > 20) {
    const firstKey = playlistSegments.keys().next().value;
    playlistSegments.delete(firstKey);
  }
  playlistSegments.set(playlistUrl, segmentUrls);
}

function getCachePath(segmentUrl) {
  const isTiktok = segmentUrl.includes('tiktokcdn.com') || segmentUrl.includes('tos-alisg-avt-');
  const isTsSegment = segmentUrl.includes('.ts') || segmentUrl.includes('seg.html') || segmentUrl.includes('/seg/') || segmentUrl.includes('enproxy') || isTiktok;
  const segmentHash = crypto.createHash('md5').update(segmentUrl).digest('hex');
  const ext = isTsSegment ? 'ts' : segmentUrl.includes('.aac') ? 'aac' : segmentUrl.includes('.m4s') ? 'm4s' : 'mp4';
  return path.join(HLS_CACHE_DIR, `${segmentHash}.${ext}`);
}

function queuePrefetch(segmentUrl) {
  const cachePath = getCachePath(segmentUrl);
  if (fs.existsSync(cachePath)) return; // Already cached
  if (prefetchQueue.includes(segmentUrl)) return; // Already queued
  if (activePrefetches.has(segmentUrl)) return; // Already actively downloading

  prefetchQueue.push(segmentUrl);
  processPrefetchQueue();
}

async function processPrefetchQueue() {
  if (activePrefetchWorkers >= MAX_PREFETCH_WORKERS) return;
  if (prefetchQueue.length === 0) return;

  const segmentUrl = prefetchQueue.shift();
  const controller = new AbortController();
  activePrefetchWorkers++;
  activePrefetches.add(segmentUrl);
  activePrefetchControllers.set(segmentUrl, controller);

  try {
    await prefetchSegment(segmentUrl, controller);
  } catch (e) {
    // ignore
  } finally {
    activePrefetches.delete(segmentUrl);
    activePrefetchControllers.delete(segmentUrl);
    activePrefetchWorkers--;
    processPrefetchQueue();
  }
}

const segmentReferers = new Map();
function saveSegmentReferer(segUrl, ref) {
  if (!ref) return;
  if (segmentReferers.size > 2000) {
    const firstKey = segmentReferers.keys().next().value;
    segmentReferers.delete(firstKey);
  }
  segmentReferers.set(segUrl, ref);
}

async function prefetchSegment(segmentUrl, controller) {
  const isTiktok = segmentUrl.includes('tiktokcdn.com') || segmentUrl.includes('tos-alisg-avt-');
  const isTsSegment = segmentUrl.includes('.ts') || segmentUrl.includes('seg.html') || segmentUrl.includes('/seg/') || segmentUrl.includes('enproxy') || isTiktok;
  const segmentHash = crypto.createHash('md5').update(segmentUrl).digest('hex');
  const ext = isTsSegment ? 'ts' : segmentUrl.includes('.aac') ? 'aac' : segmentUrl.includes('.m4s') ? 'm4s' : 'mp4';
  const cacheFilePath = path.join(HLS_CACHE_DIR, `${segmentHash}.${ext}`);

  if (fs.existsSync(cacheFilePath)) {
    if (ext === 'ts') {
      try {
        const fd = fs.openSync(cacheFilePath, 'r');
        const headerBuffer = Buffer.alloc(8);
        fs.readSync(fd, headerBuffer, 0, 8, 0);
        fs.closeSync(fd);
        if (headerBuffer[0] === 0x89 && headerBuffer[1] === 0x50 && headerBuffer[2] === 0x4e && headerBuffer[3] === 0x47) {
          console.log(`[HLS Prefetch] Deleting corrupted cached segment: ${segmentHash}`);
          fs.unlinkSync(cacheFilePath);
        } else {
          return;
        }
      } catch (e) {
        try { fs.unlinkSync(cacheFilePath); } catch (err) {}
      }
    } else {
      return;
    }
  }

  try {
    const refererVal = segmentReferers.get(segmentUrl) || 'https://flixtor.to/';
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      'Referer': refererVal
    };

    const response = await fetch(segmentUrl, { 
      headers, 
      agent: getAgent(segmentUrl), 
      timeout: 10000,
      signal: controller.signal
    });
    if (response.ok) {
      const buffer = await response.buffer();
      const contentLengthStr = response.headers.get('content-length');
      const expectedLength = contentLengthStr ? parseInt(contentLengthStr, 10) : null;

      if (expectedLength === null || buffer.length === expectedLength) {
        let finalBuffer = buffer;
        const hasPngHeader = buffer.length > 120 &&
            buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 &&
            buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a;
        if (hasPngHeader) {
          console.log(`[HLS Prefetch] Stripping 120-byte PNG header from segment: ${segmentHash}`);
          finalBuffer = buffer.slice(120);
        }

        const uniqueId = crypto.randomBytes(4).toString('hex');
        const tempFilePath = `${cacheFilePath}.${uniqueId}.tmp`;
        await fs.promises.writeFile(tempFilePath, finalBuffer);
        if (fs.existsSync(cacheFilePath)) {
          await fs.promises.unlink(tempFilePath).catch(() => {});
        } else {
          await fs.promises.rename(tempFilePath, cacheFilePath);
          console.log(`[HLS Prefetch] Cached next segment: ${segmentHash}`);
        }
      }
    }
  } catch (err) {
    // ignore
  }
}

function triggerBackgroundPrefetch(segmentUrl) {
  let foundPlaylistUrl = null;
  let segmentIndex = -1;

  for (const [pUrl, segments] of playlistSegments.entries()) {
    const idx = segments.indexOf(segmentUrl);
    if (idx !== -1) {
      foundPlaylistUrl = pUrl;
      segmentIndex = idx;
      break;
    }
  }

  if (segmentIndex !== -1 && foundPlaylistUrl) {
    const segments = playlistSegments.get(foundPlaylistUrl);
    
    // Clear any queued prefetches that are from the same host to avoid quality-change/seek congestion
    try {
      const currentUrlObj = new URL(segmentUrl);
      const currentHost = currentUrlObj.host;
      
      for (let i = prefetchQueue.length - 1; i >= 0; i--) {
        try {
          const queuedUrlObj = new URL(prefetchQueue[i]);
          if (queuedUrlObj.host === currentHost) {
            prefetchQueue.splice(i, 1);
          }
        } catch (e) {
          prefetchQueue.splice(i, 1);
        }
      }

      // Abort any active prefetches for the same host to immediately free server bandwidth
      for (const [activeUrl, ctrl] of activePrefetchControllers.entries()) {
        try {
          const activeUrlObj = new URL(activeUrl);
          if (activeUrlObj.host === currentHost) {
            console.log(`[HLS Prefetch] Aborting active prefetch due to seek/quality-change: ${activeUrl.substring(0, 60)}...`);
            ctrl.abort();
            activePrefetchControllers.delete(activeUrl);
          }
        } catch (e) {}
      }
    } catch (e) {}

    const prefetchCount = 6; // Prefetch 6 segments ahead to buffer further ahead for smooth skips
    for (let i = 1; i <= prefetchCount; i++) {
      const nextIdx = segmentIndex + i;
      if (nextIdx >= segments.length) break;
      queuePrefetch(segments[nextIdx]);
    }
  }
}

// HLS Proxy to bypass CORS on third-party streams
app.get('/api/hls-stream', async (req, res) => {
  // Enforce Referer/Origin check to prevent hotlinking on other websites
  const reqReferer = req.headers.referer || req.headers.referrer || '';
  const reqOrigin = req.headers.origin || '';
  const ip = req.ip || '';
  
  const isLocalIp = ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
  const isAllowedReferer = reqReferer.startsWith('http://localhost') || reqReferer.startsWith('http://127.0.0.1') || reqReferer.includes('jfilms.net') || reqReferer.includes('.onrender.com') || reqReferer.includes('.railway.app');
  const isAllowedOrigin = reqOrigin.startsWith('http://localhost') || reqOrigin.startsWith('http://127.0.0.1') || reqOrigin.includes('jfilms.net') || reqOrigin.includes('.onrender.com') || reqOrigin.includes('.railway.app');

  if (!isLocalIp && (reqReferer || reqOrigin)) {
    if ((reqReferer && !isAllowedReferer) || (reqOrigin && !isAllowedOrigin)) {
      return res.status(403).send('Forbidden: Hotlinking is disabled');
    }
  }

  let { url, referer } = req.query;
  if (!url) {
    return res.status(400).send('Missing url parameter');
  }

  // Support base64 encoded URLs to bypass Brave Shields/adblocker filters matching domain names in query parameters
  if (url && !url.startsWith('http://') && !url.startsWith('https://')) {
    try {
      const decoded = Buffer.from(url, 'base64').toString('utf8');
      if (decoded.startsWith('http://') || decoded.startsWith('https://')) {
        url = decoded;
      }
    } catch (e) {
      // Keep original url if base64 decoding fails
    }
  }

  // Set CORS headers on every response
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');

  const isTiktok = url.includes('tiktokcdn.com') || url.includes('tos-alisg-avt-');
  const is1x2Content = url.includes('1x2.space/content/');
  const isTsSegment = url.includes('.ts') || url.includes('seg.html') || url.includes('/seg/') || url.includes('enproxy') || isTiktok || is1x2Content;
  const isSegment = isTsSegment || url.includes('.aac') || url.includes('.mp4') || url.includes('.m4s') || url.includes('.woff') || url.includes('.woff2');

  // Stream binary video/audio segments directly to client instead of redirecting.
  // This avoids 302 redirect roundtrips and guarantees headers (Referer/CORS) bypass hotlink protection.
  if (isSegment) {
    const segmentHash = crypto.createHash('md5').update(url).digest('hex');
    const ext = isTsSegment ? 'ts' : url.includes('.aac') ? 'aac' : url.includes('.m4s') ? 'm4s' : 'mp4';
    const cacheFilePath = path.join(HLS_CACHE_DIR, `${segmentHash}.${ext}`);

    if (fs.existsSync(cacheFilePath)) {
      let isCorrupted = false;
      if (ext === 'ts') {
        try {
          const fd = fs.openSync(cacheFilePath, 'r');
          const headerBuffer = Buffer.alloc(8);
          fs.readSync(fd, headerBuffer, 0, 8, 0);
          fs.closeSync(fd);
          if (headerBuffer[0] === 0x89 && headerBuffer[1] === 0x50 && headerBuffer[2] === 0x4e && headerBuffer[3] === 0x47) {
            isCorrupted = true;
          }
        } catch (e) {
          isCorrupted = true;
        }
      }

      if (isCorrupted) {
        console.log(`[HLS Cache] Deleting corrupted cached segment with PNG header: ${segmentHash}`);
        try { fs.unlinkSync(cacheFilePath); } catch (e) {}
      } else {
        res.setHeader('Content-Type', ext === 'ts' ? 'video/mp2t' : ext === 'aac' ? 'audio/aac' : ext === 'm4s' ? 'video/iso.segment' : 'video/mp4');
        res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
        res.sendFile(cacheFilePath);
        res.on('finish', () => {
          triggerBackgroundPrefetch(url);
        });
        return;
      }
    }

    const controller = new AbortController();
    const abortRequest = () => {
      controller.abort();
    };
    req.on('close', abortRequest);

    try {
      const clientUA = req.headers['user-agent'] || 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
      const headers = {
        'User-Agent': clientUA,
        'Referer': referer || 'https://flixtor.to/'
      };

      if (url.includes('xcdn.to') || url.includes('flixtor.to')) {
        headers['Referer'] = 'https://flixtor.to/';
        headers['Origin'] = 'https://flixtor.to';
      } else if (url.includes('1x2.space')) {
        headers['Referer'] = 'https://flixtor.to/';
        headers['Origin'] = 'https://flixtor.to';
        // Add stored CDN cookies
        try {
          const cdnDomain = new URL(url).hostname;
          const stored = cdnCookies.get(cdnDomain);
          if (stored && stored.cookies) {
            headers['Cookie'] = stored.cookies;
            console.log(`[HLS Proxy] Using stored cookies for ${cdnDomain}`);
          }
        } catch {}
      }

      if (referer) {
        saveSegmentReferer(url, referer);
      }

      let segmentResponse = await fetch(url, {
        headers,
        agent: getAgent(url),
        timeout: url.includes('1x2.space') ? 3000 : 10000,
        signal: controller.signal
      });

      // If CDN blocks Node.js fetch (403), use Puppeteer's real browser to fetch
      if (!segmentResponse.ok && url.includes('1x2.space')) {
        console.log(`[HLS Proxy] Node fetch got ${segmentResponse.status}, trying Puppeteer browser fetch...`);
        try {
          const browserResult = await browserFetchQueued(url);
          if (browserResult.ok && browserResult.data) {
            const buffer = Buffer.from(browserResult.data, 'base64');
            const headerHex = buffer.slice(0, 16).toString('hex');
            console.log(`[HLS Proxy] Puppeteer browser fetch succeeded: ${buffer.length} bytes, header: ${headerHex}`);

            // Check if client is still connected
            if (res.writableEnded || res.destroyed) {
              console.log('[HLS Proxy] Client disconnected, caching segment anyway');
              const segmentHash2 = crypto.createHash('md5').update(url).digest('hex');
              const cacheFilePath2 = path.join(HLS_CACHE_DIR, `${segmentHash2}.ts`);
              fs.writeFile(cacheFilePath2, buffer, () => {});
              return;
            }

            let finalBuffer = buffer;
            // Strip PNG header if present (some CDNs prepend a fake PNG header)
            if (buffer.length > 120 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
              finalBuffer = buffer.slice(120);
            }

            // Auto-detect content type from actual bytes
            let contentType = 'application/octet-stream';
            if (finalBuffer[0] === 0x47) {
              contentType = 'video/mp2t'; // MPEG-TS
            } else if (finalBuffer.length > 7 && finalBuffer[4] === 0x66 && finalBuffer[5] === 0x74 && finalBuffer[6] === 0x79 && finalBuffer[7] === 0x70) {
              contentType = 'video/mp4'; // fMP4/MP4
            } else if (finalBuffer.length > 3 && finalBuffer[0] === 0x1a && finalBuffer[1] === 0x45 && finalBuffer[2] === 0xdf && finalBuffer[3] === 0xa3) {
              contentType = 'video/webm'; // WebM/MKV
            } else {
              contentType = 'video/mp2t'; // Default to TS for HLS
            }
            res.setHeader('Content-Type', contentType);
            res.setHeader('Content-Length', finalBuffer.length);
            res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
            res.send(finalBuffer);

            // Cache it
            const uniqueId = crypto.randomBytes(4).toString('hex');
            const tempFilePath = `${cacheFilePath}.${uniqueId}.tmp`;
            fs.writeFile(tempFilePath, finalBuffer, (writeErr) => {
              if (!writeErr && !fs.existsSync(cacheFilePath)) {
                fs.rename(tempFilePath, cacheFilePath, () => {});
              } else {
                try { fs.unlinkSync(tempFilePath); } catch {}
              }
            });
            return;
          } else {
            console.error(`[HLS Proxy] Puppeteer browser fetch also failed:`, browserResult.error || browserResult.status);
          }
        } catch (browserErr) {
          console.error(`[HLS Proxy] Puppeteer browser fetch error:`, browserErr.message);
        }
      }

      if (!segmentResponse.ok) {
        const errBody = await segmentResponse.text().catch(() => '');
        console.error(`[HLS Proxy] Segment fetch FAILED: ${segmentResponse.status} ${segmentResponse.statusText} for ${url.substring(0, 80)} | Body: ${errBody.substring(0, 100)}`);
        return res.status(segmentResponse.status).send(`Failed to fetch segment: ${segmentResponse.statusText}`);
      }

      const buffer = await segmentResponse.buffer();
      // Debug: log segment fetch results to diagnose bad content
      if (buffer.length < 1000 || (buffer[0] !== 0x47 && !(buffer[0] === 0x89 && buffer[1] === 0x50))) {
        console.log(`[HLS Proxy] Segment suspicious: ${buffer.length} bytes, first 50 chars: ${buffer.slice(0, 50).toString('utf8').replace(/[^\x20-\x7E]/g, '?')}, URL: ${url.substring(0, 80)}`);
      }
      let finalBuffer = buffer;
      const hasPngHeader = buffer.length > 120 &&
          buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 &&
          buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a;
      if (hasPngHeader) {
        console.log(`[HLS Proxy] Stripping 120-byte PNG header from segment: ${segmentHash}`);
        finalBuffer = buffer.slice(120);
      }

      const contentType = ext === 'ts' ? 'video/mp2t' : ext === 'aac' ? 'audio/aac' : ext === 'm4s' ? 'video/iso.segment' : 'video/mp4';
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Length', finalBuffer.length);
      res.setHeader('Cache-Control', 'public, max-age=86400, immutable');

      res.send(finalBuffer);
      res.on('finish', () => {
        triggerBackgroundPrefetch(url);
      });

      // Save the buffer to the cache file asynchronously
      const uniqueId = crypto.randomBytes(4).toString('hex');
      const tempFilePath = `${cacheFilePath}.${uniqueId}.tmp`;
      fs.writeFile(tempFilePath, finalBuffer, (writeErr) => {
        if (writeErr) {
          console.error('[HLS Cache] Write error:', writeErr.message);
          try { fs.unlinkSync(tempFilePath); } catch (e) {}
          return;
        }
        if (fs.existsSync(cacheFilePath)) {
          try { fs.unlinkSync(tempFilePath); } catch (e) {}
          return;
        }
        fs.rename(tempFilePath, cacheFilePath, (renameErr) => {
          if (renameErr) {
            console.error('[HLS Cache] Rename error:', renameErr.message);
            try { fs.unlinkSync(tempFilePath); } catch (e) {}
          } else {
            console.log('[HLS Cache] Cache file created successfully:', segmentHash);
          }
        });
      });

    } catch (e) {
      if (e.name === 'AbortError') {
        console.log(`[HLS Proxy] Client aborted segment request: ${segmentHash}`);
        return;
      }
      console.error('[HLS Proxy] Segment fetch error:', e.message);
      if (!res.headersSent) {
        res.status(500).send(`Segment Proxy Error: ${e.message}`);
      }
    } finally {
      req.off('close', abortRequest);
    }
    return;
  }

  // For M3U8 playlists: fetch, rewrite URLs to go through proxy, and return.
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

  const abortRequest = () => controller.abort();
  req.on('close', abortRequest);

  try {
    const clientUA = req.headers['user-agent'] || 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
    const headers = {
      'User-Agent': clientUA,
      'Referer': referer || 'https://flixtor.to/'
    };

    if (url.includes('xcdn.to') || url.includes('flixtor.to')) {
      headers['Referer'] = 'https://flixtor.to/';
      headers['Origin'] = 'https://flixtor.to';
    } else if (url.includes('1x2.space')) {
      try {
        const cdnDomain = new URL(url).hostname;
        const stored = cdnCookies.get(cdnDomain);
        if (stored && stored.cookies) {
          headers['Cookie'] = stored.cookies;
        }
      } catch {}
    }

    const response = await fetch(url, {
      headers,
      signal: controller.signal,
      timeout: 10000,
      agent: getAgent(url)
    });
    if (!response.ok) {
      if (response.body) response.body.resume();
      return res.status(response.status).send(`Failed to fetch remote resource: ${response.statusText}`);
    }

    const contentType = response.headers.get('content-type') || '';

    // If the server still returns a binary for a non-.m3u8/.txt/master/playlist URL, redirect it
    if (!contentType.includes('mpegurl') && !contentType.includes('application/x-mpegURL') && !url.includes('.m3u8') && !url.includes('.txt') && !url.includes('master') && !url.includes('playlist')) {
      if (response.body) response.body.resume();
      return res.redirect(302, url);
    }

    let text = await response.text();
    const parentUrl = new URL(url);

    const lines = text.split('\n');
    const segmentUrls = [];
    const rewrittenLines = lines.map(line => {
      const trimmed = line.trim();
      if (!trimmed) return line;

      if (trimmed.startsWith('#')) {
        if (trimmed.includes('URI=')) {
          return trimmed.replace(/URI="([^"]+)"/g, (match, p1) => {
            const absoluteUri = new URL(p1, parentUrl).toString();
            const encodedUri = Buffer.from(absoluteUri).toString('base64');
            const proxyUrl = `/api/hls-stream?url=${encodeURIComponent(encodedUri)}` + (referer ? `&referer=${encodeURIComponent(referer)}` : '');
            return `URI="${proxyUrl}"`;
          });
        }
        return line;
      }

      const absoluteUrl = new URL(trimmed, parentUrl).toString();
      const isTiktokUrl = absoluteUrl.includes('tiktokcdn.com') || absoluteUrl.includes('tos-alisg-avt-');
      const is1x2Content = absoluteUrl.includes('1x2.space/content/');
      const isTsSegmentUrl = absoluteUrl.includes('.ts') || absoluteUrl.includes('seg.html') || absoluteUrl.includes('/seg/') || absoluteUrl.includes('enproxy') || isTiktokUrl || is1x2Content;
      const isSegmentUrl = isTsSegmentUrl || absoluteUrl.includes('.aac') || absoluteUrl.includes('.mp4') || absoluteUrl.includes('.m4s') || absoluteUrl.includes('.woff') || absoluteUrl.includes('.woff2');

      if (isSegmentUrl) {
        segmentUrls.push(absoluteUrl);
        if (referer) {
          saveSegmentReferer(absoluteUrl, referer);
        }

        const encodedUrl = Buffer.from(absoluteUrl).toString('base64');
        return `/api/hls-stream?url=${encodeURIComponent(encodedUrl)}` + (referer ? `&referer=${encodeURIComponent(referer)}` : '');
      } else {
        const encodedUrl = Buffer.from(absoluteUrl).toString('base64');
        return `/api/hls-stream?url=${encodeURIComponent(encodedUrl)}` + (referer ? `&referer=${encodeURIComponent(referer)}` : '');
      }
    });

    if (segmentUrls.length > 0) {
      addPlaylistSegments(url, segmentUrls);
      console.log(`[HLS Proxy] Tracked playlist: ${url.substring(0, 60)}... with ${segmentUrls.length} segments`);
    }

    // Cache playlists briefly to avoid redundant manifest re-fetches
    res.setHeader('Cache-Control', 'public, max-age=3');
    res.setHeader('Content-Type', 'application/x-mpegURL');
    res.send(rewrittenLines.join('\n'));

  } catch (err) {
    console.error('[HLS Proxy] Error:', err.message);
    res.status(500).send(`HLS Proxy Error: ${err.message}`);
  } finally {
    clearTimeout(timeoutId);
    req.off('close', abortRequest);
  }
});


app.options('/api/hls-stream', (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.sendStatus(200);
});

const getCleanUrl = (urlStr) => {
  try {
    const parsed = new URL(urlStr);
    parsed.searchParams.delete('startAt');
    parsed.searchParams.delete('start');
    parsed.searchParams.delete('time');
    parsed.searchParams.delete('t');
    return parsed.toString();
  } catch (e) {
    return urlStr;
  }
};

const checkUrlIsCam = (m3u8Url) => {
  if (!m3u8Url) return false;
  const lowerUrl = m3u8Url.toLowerCase();
  return lowerUrl.includes('/cam/') || lowerUrl.includes('_cam') || lowerUrl.includes('-cam') || lowerUrl.includes('camrip') || lowerUrl.includes('hdcam') || lowerUrl.includes('hdts') || lowerUrl.includes('tc-');
};

// Endpoint to resolve embed URL to direct HLS m3u8 stream
app.get('/api/resolve-stream', async (req, res) => {
  // Enforce Referer/Origin check to block unauthorized API scrapers and players
  const referer = req.headers.referer || req.headers.referrer || '';
  const origin = req.headers.origin || '';
  const ip = req.ip || '';
  
  const isLocalIp = ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
  const isAllowedReferer = referer.startsWith('http://localhost') || referer.startsWith('http://127.0.0.1') || referer.includes('jfilms.net') || referer.includes('.onrender.com') || referer.includes('.railway.app');
  const isAllowedOrigin = origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1') || origin.includes('jfilms.net') || origin.includes('.onrender.com') || origin.includes('.railway.app');

  if (referer || origin) {
    if ((referer && !isAllowedReferer) || (origin && !isAllowedOrigin)) {
      return res.status(403).json({ success: false, error: 'Forbidden: API access denied' });
    }
  } else {
    if (!isLocalIp) {
      return res.status(403).json({ success: false, error: 'Forbidden: API access denied' });
    }
  }

  const { url, refresh } = req.query;
  if (!url) {
    return res.status(400).json({ success: false, error: 'Missing url parameter' });
  }

  const cleanUrl = getCleanUrl(url);

  let type = 'movie';
  let id = null;
  let season = 1;
  let episode = 1;

  if (cleanUrl.includes('/tv/')) {
    type = 'tv';
    const match = cleanUrl.match(/\/tv\/(\d+)\/(\d+)\/(\d+)/);
    if (match) {
      id = match[1];
      season = match[2];
      episode = match[3];
    }
  } else {
    type = 'movie';
    const match = cleanUrl.match(/\/movie\/(\d+)/);
    if (match) {
      id = match[1];
    }
  }

  let isCamVal = null;
  if (id) {
    try {
      const resStatus = db.prepare('SELECT is_cam FROM stream_resolutions WHERE tmdb_id = ?').get(id.toString());
      if (resStatus && resStatus.is_cam !== null) {
        isCamVal = resStatus.is_cam === 1;
      }
    } catch (e) {}
  }

  if (refresh === 'true') {
    streamCache.delete(cleanUrl);
    console.log(`[Stream Resolver] Cache bypass and eviction requested for URL: ${cleanUrl}`);
  } else {
    // Check cache
    const cached = streamCache.get(cleanUrl);
    if (cached && Date.now() - cached.timestamp < 30 * 60 * 1000) { // 30 mins TTL
      console.log(`[Stream Resolver] Cache hit for URL: ${cleanUrl}`);
      const finalIsCam = isCamVal !== null ? isCamVal : (checkUrlIsCam(cached.m3u8Url) ? true : undefined);
      return res.json({ success: true, url: cached.m3u8Url, isCam: finalIsCam });
    }
  }

  console.log(`[Stream Resolver] Resolving stream URL for: ${cleanUrl}`);

  // Puppeteer Crawler — resolve via real browser
  console.log(`[Stream Resolver] Layer 2 (Puppeteer Crawler) attempting resolution...`);
  const browser = await getBrowser();
  if (!browser) {
    return res.status(500).json({ success: false, error: 'Browser instance not available' });
  }

  let page = null;
  let m3u8Url = null;
  let resolved = false;

  try {
    page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36');
    
    // Override page console functions to prevent anti-debugger getter redirection
    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => false });
      
      const makeSafe = (arg) => {
        if (typeof arg === 'object' && arg !== null) {
          try {
            if (arg.constructor && arg.constructor.name === 'HTMLImageElement') {
              return '[HTMLImageElement]';
            }
            const safeObj = {};
            for (const key in arg) {
              const desc = Object.getOwnPropertyDescriptor(arg, key);
              if (desc && desc.get) {
                safeObj[key] = '[trap getter]';
              } else {
                safeObj[key] = arg[key];
              }
            }
            return JSON.stringify(safeObj).slice(0, 200);
          } catch (e) {
            return '[unserializable object]';
          }
        }
        return String(arg);
      };

      const wrapConsole = (method) => {
        const orig = window.console[method];
        if (orig) {
          window.console[method] = function(...args) {
            const safeArgs = args.map(makeSafe);
            orig.apply(window.console, safeArgs);
          };
        }
      };

      ['log', 'warn', 'error', 'info', 'debug', 'table'].forEach(wrapConsole);
      window.console.clear = () => {};
    });

    await page.setRequestInterception(true);

    const checkRequest = (requestUrl) => {
      const isM3U8 = requestUrl.includes('.m3u8') || (requestUrl.includes('.txt') && (requestUrl.includes('master') || requestUrl.includes('playlist')));
      if (isM3U8 && !requestUrl.includes('subtitles') && !requestUrl.includes('caption')) {
        m3u8Url = requestUrl;
        resolved = true;
      }
    };

    page.on('request', interceptedRequest => {
      checkRequest(interceptedRequest.url());
      // Log CDN segment request headers for debugging
      const rUrl = interceptedRequest.url();
      if (rUrl.includes('1x2.space/content/')) {
        const h = interceptedRequest.headers();
        console.log(`[Stream Resolver] CDN segment REQUEST: ${rUrl.substring(0, 60)}`);
        console.log(`[Stream Resolver] CDN req headers: origin=${h['origin']||'NONE'} referer=${h['referer']||'NONE'} sec-fetch-mode=${h['sec-fetch-mode']||'NONE'}`);
      }
      interceptedRequest.continue();
    });

    page.on('response', async response => {
      checkRequest(response.url());
      // Capture CDN segment response headers for debugging
      const rUrl = response.url();
      if (rUrl.includes('1x2.space/content/')) {
        try {
          const headers = response.headers();
          console.log(`[Stream Resolver] CDN segment response: ${response.status()} ${rUrl.substring(0, 60)}`);
          console.log(`[Stream Resolver] CDN CORS: ${headers['access-control-allow-origin'] || 'NONE'}`);
          console.log(`[Stream Resolver] CDN Content-Type: ${headers['content-type'] || 'NONE'}`);
        } catch {}
      }
    });

    // Short-lived page load, resolved promise resolves as soon as we intercept the HLS request
    page.goto(cleanUrl, { waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {});

    // Polling lookup for intercepted request
    let checkAttempts = 0;
    while (checkAttempts < 120 && !resolved) {
      await new Promise(r => setTimeout(r, 100));
      checkAttempts++;
    }

    if (m3u8Url) {
      // Verify resolved stream URL is actually reachable and valid
      let isStreamWorking = false;
      try {
        const streamRes = await fetch(m3u8Url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
            'Referer': cleanUrl
          },
          timeout: 3000,
          agent: getAgent(m3u8Url)
        });
        if (streamRes.status >= 200 && streamRes.status < 400) {
          isStreamWorking = true;
        } else {
          console.log(`[Stream Resolver] Layer 2 resolved stream URL check returned status: ${streamRes.status}`);
        }
      } catch (checkErr) {
        console.log(`[Stream Resolver] Layer 2 resolved stream URL check failed:`, checkErr.message);
      }

      if (isStreamWorking) {
        // Capture cookies from the Puppeteer browser session for segment fetching
        let streamCookies = '';
        try {
          const cookies = await page.cookies();
          streamCookies = cookies.map(c => `${c.name}=${c.value}`).join('; ');
          if (streamCookies) {
            console.log(`[Stream Resolver] Captured ${cookies.length} cookies from browser session`);
          }
        } catch (cookieErr) {
          console.log('[Stream Resolver] Could not capture cookies:', cookieErr.message);
        }

        console.log(`[Stream Resolver] Successfully resolved stream: ${m3u8Url}`);
        // Store cookies for the CDN domain
        if (streamCookies) {
          try {
            const cdnDomain = new URL(m3u8Url).hostname;
            cdnCookies.set(cdnDomain, { cookies: streamCookies, timestamp: Date.now() });
            console.log(`[Stream Resolver] Stored cookies for ${cdnDomain}`);
          } catch {}
        }
        streamCache.set(cleanUrl, { m3u8Url, timestamp: Date.now() });
        updateResolutionStatus(id, true, m3u8Url);
        if (type === 'tv') {
          updateResolutionStatus(`tv_${id}_s${season}e${episode}`, true, m3u8Url);
        }
        const finalIsCam = isCamVal !== null ? isCamVal : (checkUrlIsCam(m3u8Url) ? true : undefined);
        res.json({ success: true, url: m3u8Url, isCam: finalIsCam });
      } else {
        console.error(`[Stream Resolver] Resolved stream ${m3u8Url} but it is dead/unreachable.`);
        if (type === 'tv') {
          updateResolutionStatus(`tv_${id}_s${season}e${episode}`, false);
        } else {
          updateResolutionStatus(id, false);
        }
        res.status(504).json({ success: false, error: 'Resolved stream is currently unavailable' });
      }
    } else {
      console.error(`[Stream Resolver] Failed to resolve stream in time for URL: ${cleanUrl}`);
      if (type === 'tv') {
        updateResolutionStatus(`tv_${id}_s${season}e${episode}`, false);
      } else {
        updateResolutionStatus(id, false);
      }
      res.status(504).json({ success: false, error: 'Stream resolution timed out' });
    }
  } catch (err) {
    console.error(`[Stream Resolver] Error resolving stream:`, err.message);
    if (type === 'tv') {
      updateResolutionStatus(`tv_${id}_s${season}e${episode}`, false);
    } else {
      updateResolutionStatus(id, false);
    }
    res.status(500).json({ success: false, error: err.message });
  } finally {
    if (page) {
      await page.close().catch(() => {});
    }
  }
});

app.get('/api/source/:type/:id', authenticate, async (req, res) => {
  // 1. Determine VIP status (bypass when Stripe is not configured)
  let userIsVip = !stripe;
  if (stripe && req.user) {
    try {
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
      userIsVip = !!(user && user.vip_expires_at && user.vip_expires_at > Math.floor(Date.now() / 1000));
    } catch (e) {
      console.error('[Source Auth Check] DB query error:', e.message);
    }
  }

  // 2. Enforce Referer/Origin check to prevent direct scraper/bot enumeration
  const referer = req.headers.referer || req.headers.referrer || '';
  const origin = req.headers.origin || '';
  const ip = req.ip || '';
  
  const isLocalIp = ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
  const isAllowedReferer = referer.startsWith('http://localhost') || referer.startsWith('http://127.0.0.1') || referer.includes('jfilms.net') || referer.includes('.onrender.com') || referer.includes('.railway.app');
  const isAllowedOrigin = origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1') || origin.includes('jfilms.net') || origin.includes('.onrender.com') || origin.includes('.railway.app');

  if (referer || origin) {
    if ((referer && !isAllowedReferer) || (origin && !isAllowedOrigin)) {
      return res.status(403).json({ success: false, error: 'Forbidden: API access denied' });
    }
  } else {
    if (!isLocalIp) {
      return res.status(403).json({ success: false, error: 'Forbidden: API access denied' });
    }
  }

  // 3. Enforce VIP checks if the user is not a VIP
  if (!userIsVip) {
    // A. Check if the server is full
    const activeVisitors = liveVisitors.size;
    const totalSlots = parseInt(getSystemSetting('totalSlots', '100')) || 100;
    const freeSlots = Math.max(0, totalSlots - activeVisitors);
    const serverFullOverride = parseInt(getSystemSetting('serverFullOverride', '0')) === 1;
    const serverFull = serverFullOverride || (freeSlots <= 0);

    if (serverFull) {
      return res.status(403).json({
        success: false,
        error: 'server_full',
        message: 'All streaming slots are currently taken. VIP users can skip the wait and watch immediately.'
      });
    }

    // B. Check if content is older than 6 months (movies) or episode is older than 3 months (TV episodes)
    try {
      const { type, id } = req.params;
      const { season = 1, episode = 1 } = req.query;

      if (type === 'tv') {
        const seasonData = await fetchTMDB(`/tv/${id}/season/${season}`).catch(() => null);
        let airDateStr = '';
        if (seasonData && seasonData.episodes) {
          const ep = seasonData.episodes.find(e => e.episode_number === parseInt(episode));
          if (ep) {
            airDateStr = ep.air_date || '';
          }
        }
        if (airDateStr) {
          const airDate = new Date(airDateStr);
          const threeMonthsAgo = new Date();
          threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
          if (airDate < threeMonthsAgo) {
            return res.status(403).json({
              success: false,
              error: 'vip_only',
              message: 'Episodes older than 3 months require VIP access to support server costs.'
            });
          }
        } else {
          // Fallback check on overall series first_air_date
          const tmdbData = await fetchTMDB(`/tv/${id}`).catch(() => null);
          const firstAir = tmdbData ? tmdbData.first_air_date : '';
          if (firstAir) {
            const airDate = new Date(firstAir);
            const threeMonthsAgo = new Date();
            threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
            if (airDate < threeMonthsAgo) {
              return res.status(403).json({
                success: false,
                error: 'vip_only',
                message: 'Episodes older than 3 months require VIP access to support server costs.'
              });
            }
          }
        }
      } else {
        // Movie
        const tmdbData = await fetchTMDB(`/movie/${id}`, { append_to_response: 'credits,videos,release_dates' }).catch(() => null);
        if (tmdbData) {
          const dateStr = tmdbData.release_date || '';
          if (dateStr) {
            const releaseDate = new Date(dateStr);
            const sixMonthsAgo = new Date();
            sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
            if (releaseDate < sixMonthsAgo) {
              return res.status(403).json({
                success: false,
                error: 'vip_only',
                message: 'Content older than 6 months requires VIP access to support server costs.'
              });
            }
          }
        }
      }
    } catch (e) {
      console.error('[Source Auth Check] TMDB check error:', e.message);
    }
  }

  try {
    const { type, id } = req.params;
    const { season = 1, episode = 1 } = req.query;
    
    // Database stream resolution cache bypassed — always try Flixtor live
    if (false) {
      try {
        const dbId = type === 'tv' ? `tv_${id}_s${season}e${episode}` : id.toString();
        const dbStatus = db.prepare('SELECT is_available FROM stream_resolutions WHERE tmdb_id = ?').get(dbId);
        if (dbStatus && dbStatus.is_available === 0) {
          return res.json({
            success: false,
            error: 'No video sources available for this content.'
          });
        }
      } catch (e) {
        console.error('[Source DB Check] Error checking availability:', e.message);
      }
    }

    const servers = [];

    // Try Flixtor via fast AJAX (no browser navigation needed — instant)
    console.log(`[Source] Getting Flixtor stream via AJAX for: ${type} ${id}`);

    try {
      const result = await ajaxFlixtorGetStream(id, type, season, episode, req.headers['user-agent']);
      if (result && result.file) {
        servers.push({ name: 'Flixtor VIP', url: result.file, embed: false });
        console.log(`[Source] Flixtor stream found via AJAX`);
      }
    } catch (e) {
      console.error(`[Source] Flixtor AJAX stream failed: ${e.message}`);
    }

    // Fallback: embed providers (resolved to m3u8 by the frontend via /api/resolve-stream)
    if (servers.length === 0) {
      console.log(`[Source] No Flixtor stream, falling back to embed providers`);
      const tmdbId = id;
      if (type === 'tv') {
        servers.push(
          { name: 'Server 1', url: `https://vidfast.pro/tv/${tmdbId}/${season}/${episode}`, embed: false },
          { name: 'Server 2', url: `https://vidcore.net/tv/${tmdbId}/${season}/${episode}?autoPlay=true`, embed: false },
          { name: 'Server 3', url: `https://vidsrc.cc/v2/embed/tv/${tmdbId}/${season}/${episode}`, embed: false },
          { name: 'Server 4', url: `https://embed.su/embed/tv/${tmdbId}/${season}/${episode}`, embed: false }
        );
      } else {
        servers.push(
          { name: 'Server 1', url: `https://vidfast.pro/movie/${tmdbId}`, embed: false },
          { name: 'Server 2', url: `https://vidcore.net/movie/${tmdbId}?autoPlay=true`, embed: false },
          { name: 'Server 3', url: `https://vidsrc.cc/v2/embed/movie/${tmdbId}`, embed: false },
          { name: 'Server 4', url: `https://embed.su/embed/movie/${tmdbId}`, embed: false }
        );
      }
    }

    console.log(`[Source] ${servers.length} servers ready`);
    
    // Check if local downloaded file exists
    const localDir = type === 'tv'
      ? path.resolve(__dirname, 'uploads', 'tv', id, String(season), String(episode))
      : path.resolve(__dirname, 'uploads', 'movies', id);
    const localIndex = path.join(localDir, 'index.m3u8');
    const localMp4 = path.join(localDir, 'index.mp4');
    
    let localPath = null;
    if (fs.existsSync(localMp4)) {
      const stat = fs.statSync(localMp4);
      const mtime = Math.floor(stat.mtimeMs / 1000);
      localPath = type === 'tv'
        ? `/uploads/tv/${id}/${season}/${episode}/index.mp4?v=${mtime}`
        : `/uploads/movies/${id}/index.mp4?v=${mtime}`;
    } else if (fs.existsSync(localIndex)) {
      const stat = fs.statSync(localIndex);
      const mtime = Math.floor(stat.mtimeMs / 1000);
      localPath = type === 'tv'
        ? `/uploads/tv/${id}/${season}/${episode}/index.m3u8?v=${mtime}`
        : `/uploads/movies/${id}/index.m3u8?v=${mtime}`;
    }

    if (localPath && req.query.fallback !== 'true') {
      const jfilmsIdx = servers.findIndex(s => s.name === 'JFilms Premium');
      if (jfilmsIdx !== -1) {
        const jfilmsServer = servers[jfilmsIdx];
        jfilmsServer.url = localPath;
        jfilmsServer.embed = false;
        
        // Move to the front of the servers array to make it the default stream
        servers.splice(jfilmsIdx, 1);
        servers.unshift(jfilmsServer);
      }
    }

    res.json({
      success: true,
      data: {
        file: servers[0].url,
        embed: servers[0].embed,
        servers: servers,
        tracks: []
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

async function startCompilationJob(jobKey, type, id, season, episode, playlistUrl, localMp4, filename, flixtorId) {
  activeCompileJobs.set(jobKey, { progress: 0, status: 'processing' });
  
  const tempDir = path.dirname(localMp4);
  fs.mkdirSync(tempDir, { recursive: true });

  const tempPath = localMp4 + '.tmp';

  if (flixtorId) {
    try {
      console.log(`[Job Manager] Attempting direct VIP MP4 download for ${jobKey} via Flixtor ID ${flixtorId}`);
      const downloadUrl = type === 'tv'
        ? `https://flixtor.to/download?id=${flixtorId}:${season}:${episode}`
        : `https://flixtor.to/download?id=${flixtorId}`;

      const watchUrl = type === 'tv'
        ? `${FLIXTOR}/watch/tv/${flixtorId}/season-${season}/episode-${episode}`
        : `${FLIXTOR}/watch/movie/${flixtorId}/`;

      const res = await fetch(downloadUrl, {
        method: 'GET',
        headers: {
          Cookie: getFlixtorCookie(),
          'User-Agent': HEADERS_BASE['User-Agent'],
          'Referer': watchUrl
        },
        redirect: 'manual'
      });

      const redirectUrl = res.headers.get('location');
      if (!redirectUrl || !redirectUrl.includes('cdn')) {
        throw new Error(`Invalid redirect response from Flixtor: ${res.status} Location: ${redirectUrl}`);
      }

      console.log(`[Job Manager] Resolved direct MP4 URL from Flixtor: ${redirectUrl.substring(0, 100)}...`);

      // Start downloading direct MP4 stream
      const response = await fetch(redirectUrl, {
        headers: {
          'User-Agent': HEADERS_BASE['User-Agent'],
          'Referer': 'https://flixtor.to/'
        }
      });

      if (!response.ok) {
        throw new Error(`Flixtor CDN returned HTTP ${response.status}`);
      }

      const totalBytes = parseInt(response.headers.get('content-length'), 10) || 0;
      const fileStream = fs.createWriteStream(tempPath);
      let downloadedBytes = 0;

      response.body.on('data', (chunk) => {
        downloadedBytes += chunk.length;
        if (totalBytes > 0) {
          const pct = Math.min(99, Math.round((downloadedBytes / totalBytes) * 100));
          activeCompileJobs.set(jobKey, { progress: pct, status: 'processing' });
        }
      });

      await new Promise((resolve, reject) => {
        response.body.pipe(fileStream);
        fileStream.on('finish', resolve);
        fileStream.on('error', reject);
        response.body.on('error', reject);
      });

      // Atomically rename to localMp4 only after successful completion
      fs.renameSync(tempPath, localMp4);
      console.log(`[Job Manager] Direct download complete for ${jobKey} -> ${localMp4}`);

      const mtime = Math.floor(Date.now() / 1000);
      const downloadUrlPath = type === 'tv'
        ? `/uploads/tv/${id}/${season}/${episode}/index.mp4?v=${mtime}`
        : `/uploads/movies/${id}/index.mp4?v=${mtime}`;

      activeCompileJobs.set(jobKey, { status: 'ready', url: downloadUrlPath });
      return;
    } catch (err) {
      console.error(`[Job Manager] Direct download failed for ${jobKey}: ${err.message}. Falling back to HLS compilation.`);
      try {
        if (fs.existsSync(tempPath)) {
          fs.unlinkSync(tempPath);
        }
      } catch (e) {}
    }
  }

  // Fallback to HLS compilation
  return startHlsCompilationJob(jobKey, type, id, season, episode, playlistUrl, localMp4, filename);
}

async function startHlsCompilationJob(jobKey, type, id, season, episode, playlistUrl, localMp4, filename) {
  activeCompileJobs.set(jobKey, { progress: 0, status: 'processing' });
  
  const tempDir = path.dirname(localMp4);
  fs.mkdirSync(tempDir, { recursive: true });

  try {
    const ytdlpPath = fs.existsSync('/home/jayndsel/bin/yt-dlp') ? '/home/jayndsel/bin/yt-dlp' : 'yt-dlp';
    const ffmpegPath = fs.existsSync('/home/jayndsel/bin/ffmpeg') ? '/home/jayndsel/bin/ffmpeg' : 'ffmpeg';

    const referer = 'https://flixtor.to/';
    const origin  = 'https://flixtor.to';

    // Use the master m3u8 (if given a sub-playlist, yt-dlp still handles it)
    const args = [
      '--no-warnings',
      '--no-playlist',
      '-f', 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best',
      '--add-header', `Referer:${referer}`,
      '--add-header', `Origin:${origin}`,
      '--add-header', 'User-Agent:Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      '--ffmpeg-location', path.dirname(ffmpegPath),
      '--merge-output-format', 'mp4',
      '-o', localMp4 + '.tmp',
      '--newline',         // progress output per line
      '--progress',
      playlistUrl
    ];

    console.log(`[Job Manager] Starting yt-dlp download for ${jobKey}: ${playlistUrl.substring(0, 80)}`);

    const ytdlp = spawn(ytdlpPath, args, { timeout: 1800000 });

    ytdlp.stdout.on('data', (data) => {
      const line = data.toString().trim();
      // Parse yt-dlp progress: [download]  45.2% of ...
      const pctMatch = line.match(/\[download\]\s+([\d.]+)%/);
      if (pctMatch) {
        const pct = Math.min(95, Math.round(parseFloat(pctMatch[1])));
        activeCompileJobs.set(jobKey, { progress: pct, status: 'processing' });
      }
    });

    ytdlp.stderr.on('data', (data) => {
      const line = data.toString().trim();
      if (line) console.log(`[yt-dlp] ${line.substring(0, 200)}`);
    });

    ytdlp.on('close', (code) => {
      if (code !== 0) {
        console.error(`[Job Manager] yt-dlp exited with code ${code} for ${jobKey}`);
        activeCompileJobs.set(jobKey, { status: 'failed', error: `Download process failed (code ${code}). Please try again.` });
        return;
      }

      const tempPath = localMp4 + '.tmp';
      if (!fs.existsSync(tempPath)) {
        console.error(`[Job Manager] yt-dlp finished but temp output file missing for ${jobKey}: ${tempPath}`);
        activeCompileJobs.set(jobKey, { status: 'failed', error: 'Downloaded file not found.' });
        return;
      }

      console.log(`[Job Manager] yt-dlp downloaded temp file for ${jobKey}. Starting ffmpeg remux to ISO MP4 with faststart...`);
      
      const remuxPath = localMp4.replace(/\.mp4$/, '.remux.mp4');
      const ffmpeg = spawn(ffmpegPath, [
        '-y',
        '-i', tempPath,
        '-map', '0:v',
        '-map', '0:a?',
        '-c', 'copy',
        '-movflags', '+faststart',
        remuxPath
      ], { timeout: 300000 });

      ffmpeg.on('close', (ffmpegCode) => {
        // Clean up temp file
        try {
          if (fs.existsSync(tempPath)) {
            fs.unlinkSync(tempPath);
          }
        } catch (e) {
          console.error(`[Job Manager] Failed to delete temp file:`, e.message);
        }

        if (ffmpegCode !== 0) {
          console.error(`[Job Manager] ffmpeg remux exited with code ${ffmpegCode} for ${jobKey}`);
          activeCompileJobs.set(jobKey, { status: 'failed', error: `Remux process failed (code ${ffmpegCode}).` });
          try {
            if (fs.existsSync(remuxPath)) {
              fs.unlinkSync(remuxPath);
            }
          } catch (e) {}
          return;
        }

        // Rename atomically to localMp4 only after successful completion
        try {
          fs.renameSync(remuxPath, localMp4);
        } catch (renameErr) {
          console.error(`[Job Manager] Failed to rename remux file to final path:`, renameErr.message);
          activeCompileJobs.set(jobKey, { status: 'failed', error: 'Failed to finalize output file.' });
          try {
            if (fs.existsSync(remuxPath)) {
              fs.unlinkSync(remuxPath);
            }
          } catch (e) {}
          return;
        }

        console.log(`[Job Manager] Remux complete for ${jobKey} -> ${localMp4}`);
        const mtime = Math.floor(Date.now() / 1000);
        const downloadUrl = type === 'tv'
          ? `/uploads/tv/${id}/${season}/${episode}/index.mp4?v=${mtime}`
          : `/uploads/movies/${id}/index.mp4?v=${mtime}`;
        activeCompileJobs.set(jobKey, { status: 'ready', url: downloadUrl });
      });

      ffmpeg.stderr.on('data', (data) => {
        const line = data.toString().trim();
        if (line.includes('Error')) {
          console.error(`[ffmpeg remux error] ${line}`);
        }
      });
    });

  } catch (err) {
    console.error(`[Job Manager] Error starting yt-dlp for ${jobKey}:`, err.message);
    activeCompileJobs.set(jobKey, { status: 'failed', error: err.message });
  }
}






app.get('/api/download/:type/:id', authenticate, async (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Login required' });
  
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const isVip = user && user.vip_expires_at && user.vip_expires_at > Math.floor(Date.now() / 1000);
  
  if (!isVip) {
    return res.status(403).json({ error: 'VIP subscription required to download' });
  }

  let clientDisconnected = false;
  req.on('close', () => {
    clientDisconnected = true;
  });

  const { type, id } = req.params;
  const { season = 1, episode = 1 } = req.query;
  const jobKey = type === 'tv' ? `tv_${id}_s${season}e${episode}` : `movie_${id}`;

  try {
    // 1. Check if local compiled file already exists
    const localDir = type === 'tv'
      ? path.resolve(__dirname, 'uploads', 'tv', id, String(season), String(episode))
      : path.resolve(__dirname, 'uploads', 'movies', id);
    const localMp4 = path.join(localDir, 'index.mp4');

    // Fetch TMDB title for download filename
    const tmdbData = await fetchTMDB(`/${type}/${id}`).catch(() => null);
    const title = tmdbData ? (tmdbData.title || tmdbData.name || 'video') : 'video';
    const cleanTitle = title.replace(/[^a-zA-Z0-9\s-_]/g, '').trim() || 'video';
    const filename = type === 'tv' ? `${cleanTitle}_S${season}E${episode}.mp4` : `${cleanTitle}.mp4`;

    if (fs.existsSync(localMp4)) {
      if (req.query.json === 'true') {
        const stat = fs.statSync(localMp4);
        const mtime = Math.floor(stat.mtimeMs / 1000);
        const localPath = type === 'tv'
          ? `/uploads/tv/${id}/${season}/${episode}/index.mp4?v=${mtime}`
          : `/uploads/movies/${id}/index.mp4?v=${mtime}`;
        return res.json({ success: true, type: 'ready', url: localPath });
      }
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Type', 'video/mp4');
      return res.sendFile(localMp4);
    }

    // A2. Try to resolve the Flixtor direct VIP MP4 download redirect first
    let flixtorId = null;
    let flixtorStreamUrl = null;
    try {
      console.log(`[Download] Attempting Flixtor download source for ${type} ${id}`);
      flixtorId = await getFlixtorId(type, id, req.headers['user-agent']);
      if (flixtorId) {
        const watchUrl = type === 'tv'
          ? `${FLIXTOR}/watch/tv/${flixtorId}/season-${season}/episode-${episode}`
          : `${FLIXTOR}/watch/movie/${flixtorId}/`;
        const downloadUrl = type === 'tv'
          ? `https://flixtor.to/download?id=${flixtorId}:${season}:${episode}`
          : `https://flixtor.to/download?id=${flixtorId}`;

        console.log(`[Download] Resolving direct VIP redirect URL from Flixtor: ${downloadUrl}`);
        const redirectRes = await fetch(downloadUrl, {
          method: 'GET',
          headers: {
            Cookie: getFlixtorCookie(),
            'User-Agent': HEADERS_BASE['User-Agent'],
            'Referer': watchUrl
          },
          redirect: 'manual'
        });

        const redirectUrl = redirectRes.headers.get('location');
        if (redirectUrl && redirectUrl.includes('cdn')) {
          console.log(`[Download] Instantly resolved direct Flixtor CDN URL: ${redirectUrl.substring(0, 100)}...`);
          
          // Trigger the background caching job on JFilms server (in parallel)
          // only if there isn't one already running or finished
          if (!activeCompileJobs.has(jobKey)) {
            startCompilationJob(jobKey, type, id, season, episode, null, localMp4, filename, flixtorId);
          }

          const localStreamUrl = `/api/download/${type}/${id}?token=${req.query.token || ''}&season=${season}&episode=${episode}`;
          if (req.query.json === 'true') {
            return res.json({ success: true, type: 'ready', url: localStreamUrl });
          }

          // Proxy stream direct CDN to client
          console.log(`[Download] Proxy streaming direct CDN URL to client: ${redirectUrl.substring(0, 100)}...`);

          const response = await fetch(redirectUrl, {
            headers: {
              'User-Agent': HEADERS_BASE['User-Agent'],
              'Referer': 'https://flixtor.to/'
            }
          });

          if (!response.ok) {
            throw new Error(`Flixtor CDN returned HTTP ${response.status}`);
          }

          const totalBytes = parseInt(response.headers.get('content-length'), 10) || 0;
          res.setHeader('Content-Length', totalBytes);
          res.setHeader('Content-Type', 'video/mp4');
          res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

          const shouldCache = !activeCompileJobs.has(jobKey);
          let fileStream = null;
          const tempPath = localMp4 + '.tmp';
          
          if (shouldCache) {
            activeCompileJobs.set(jobKey, { progress: 0, status: 'processing' });
            fs.mkdirSync(path.dirname(localMp4), { recursive: true });
            fileStream = fs.createWriteStream(tempPath);
          }

          let clientConnected = true;
          req.on('close', () => {
            clientConnected = false;
            console.log(`[Download] Client disconnected during streaming proxy for ${jobKey}`);
          });

          response.body.on('data', (chunk) => {
            if (shouldCache && fileStream) {
              fileStream.write(chunk);
            }
            if (clientConnected) {
              res.write(chunk);
            }
          });

          response.body.on('end', () => {
            if (shouldCache && fileStream) {
              fileStream.end();
              try {
                fs.renameSync(tempPath, localMp4);
                console.log(`[Download] Parallel background caching complete for ${jobKey} -> ${localMp4}`);
                const stat = fs.statSync(localMp4);
                const mtime = Math.floor(stat.mtimeMs / 1000);
                const downloadUrlPath = type === 'tv'
                  ? `/uploads/tv/${id}/${season}/${episode}/index.mp4?v=${mtime}`
                  : `/uploads/movies/${id}/index.mp4?v=${mtime}`;
                activeCompileJobs.set(jobKey, { status: 'ready', url: downloadUrlPath });
              } catch (e) {
                console.error(`[Download] Cache rename error:`, e.message);
              }
            }
            if (clientConnected) {
              res.end();
            }
          });

          response.body.on('error', (err) => {
            if (shouldCache && fileStream) {
              fileStream.end();
            }
            if (clientConnected) {
              res.destroy(err);
            }
            try {
              if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
            } catch (e) {}
          });

          return;
        }

        // Fallback: If direct redirect fails, we try to get player HLS stream from Flixtor
        console.log(`[Download] Direct redirect failed. Trying Flixtor player stream API fallback...`);
        const apiType = type === 'tv' ? 'e' : 'm';
        const flixtorPath = type === 'tv'
          ? `${FLIXTOR}/ajax/v4/${apiType}/${flixtorId}/${season}/${episode}`
          : `${FLIXTOR}/ajax/v4/${apiType}/${flixtorId}`;

        const raw = await curlFetch(flixtorPath, { 'Referer': watchUrl, 'User-Agent': req.headers['user-agent'] || HEADERS_BASE['User-Agent'] });
        if (raw && !raw.includes('VIP Only') && !raw.includes('alert-info')) {
          const decoded = decryptFlixtor(raw.trim());
          const parsed = JSON.parse(decoded);
          if (parsed && parsed.file) {
            flixtorStreamUrl = parsed.file;
            console.log(`[Download] Got Flixtor fallback player stream URL: ${flixtorStreamUrl.substring(0, 80)}...`);
          }
        }
      }
    } catch (flixtorErr) {
      console.error(`[Download] Flixtor download source failed:`, flixtorErr.message);
    }

    // 2. Check if a compile job is already running (only needed if direct redirect failed)
    if (activeCompileJobs.has(jobKey)) {
      const job = activeCompileJobs.get(jobKey);
      if (job.status === 'processing') {
        return res.json({ success: true, type: 'processing', progress: job.progress });
      }
      if (job.status === 'ready') {
        return res.json({ success: true, type: 'ready', url: job.url });
      }
      if (job.status === 'failed') {
        activeCompileJobs.delete(jobKey);
        return res.json({ success: false, error: job.error || 'Compilation failed.' });
      }
    }

    // B. Use Flixtor HLS stream
    let m3u8Url = flixtorStreamUrl; // From step A2 — Flixtor's clean HLS stream
    let masterText = '';
    let headers = {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      'Referer': 'https://flixtor.to/',
      'Origin': 'https://flixtor.to'
    };

    if (!m3u8Url) {
      throw new Error('No Flixtor stream URL available for download.');
    }

    try {
      console.log(`[Download] Fetching Flixtor master manifest: ${m3u8Url.substring(0, 120)}`);
      masterText = await curlFetch(m3u8Url, { 'Referer': 'https://flixtor.to/', 'Origin': 'https://flixtor.to' });
      if (!masterText.trim() || masterText.includes('<!DOCTYPE') || masterText.includes('<html')) {
        throw new Error('Failed to fetch Flixtor master manifest (blocked by CDN or empty response)');
      }
    } catch (err) {
      console.error(`[Download] Flixtor master manifest fetch failed:`, err.message);
      throw err;
    }

    console.log(`[Download] Master manifest content:\n${masterText.substring(0, 1000)}`);
    const parentUrl = new URL(m3u8Url);

    // Find the highest quality sub-playlist
    const lines = masterText.split('\n');
    let playlistPath = '';
    const isSubPlaylist = masterText.includes('#EXT-X-MEDIA-SEQUENCE') || masterText.includes('#EXT-X-TARGETDURATION');
    
    if (isSubPlaylist) {
      playlistPath = m3u8Url;
    } else {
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
    }

    if (!playlistPath) {
      throw new Error('Could not find sub-playlist in master manifest');
    }

    const playlistUrl = isSubPlaylist ? playlistPath : new URL(playlistPath, parentUrl).toString();

    // E. Launch compile job in background and return processing starting at 0%
    if (req.query.json === 'true') {
      const encodedPlaylistUrl = Buffer.from(playlistUrl).toString('base64');
      const proxiedPlaylistUrl = `http://127.0.0.1:${PORT}/api/hls-stream?url=${encodeURIComponent(encodedPlaylistUrl)}` + (headers.Referer ? `&referer=${encodeURIComponent(headers.Referer)}` : '');
      startCompilationJob(jobKey, type, id, season, episode, proxiedPlaylistUrl, localMp4, filename, flixtorId);
      return res.json({ success: true, type: 'processing', progress: 0 });
    }

    // F. Fallback for direct browser access - stream segments as TS concat
    const playlistRes = await fetch(playlistUrl, { headers });
    if (!playlistRes.ok) throw new Error(`Failed to fetch quality playlist: ${playlistRes.status}`);
    const playlistText = await playlistRes.text();
    
    const playlistLines = playlistText.split('\n');
    const segmentUrls = [];

    playlistLines.forEach(line => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        const absoluteUrl = new URL(trimmed, new URL(playlistUrl)).toString();
        segmentUrls.push(absoluteUrl);
      }
    });

    if (segmentUrls.length === 0) {
      throw new Error('No video segments found in sub-playlist');
    }

    console.log(`[VIP Downloader] Starting direct stream download for ${cleanTitle}: ${segmentUrls.length} segments.`);

    // Set download headers
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'video/mp4');

    // Helper to download segment with retry
    const downloadSegment = async (url, retryCount = 3) => {
      for (let attempt = 1; attempt <= retryCount; attempt++) {
        try {
          const sRes = await fetch(url, { headers, timeout: 20000 });
          if (sRes.ok) {
            const buffer = await sRes.buffer();
            const hasPngHeader = buffer.length > 120 &&
                buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 &&
                buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a;
            if (hasPngHeader) {
              return buffer.slice(120);
            }
            return buffer;
          }
          throw new Error(`Status ${sRes.status}`);
        } catch (err) {
          if (attempt === retryCount) throw err;
          await new Promise(r => setTimeout(r, 1000 * attempt));
        }
      }
    };

    // Concurrently stream segments to client using a sliding window to boost download speed
    const CONCURRENCY = 6;
    const MAX_WINDOW = 24; // Limit memory usage by pre-fetching at most 24 segments ahead
    const segments = new Array(segmentUrls.length);
    const downloadStatus = new Array(segmentUrls.length).fill('pending');
    let nextWriteIndex = 0;

    const runWorker = async () => {
      while (nextWriteIndex < segmentUrls.length) {
        if (clientDisconnected) break;

        let targetIndex = -1;
        // Search inside the sliding window for a pending segment
        for (let j = nextWriteIndex; j < Math.min(nextWriteIndex + MAX_WINDOW, segmentUrls.length); j++) {
          if (downloadStatus[j] === 'pending') {
            downloadStatus[j] = 'downloading';
            targetIndex = j;
            break;
          }
        }

        if (targetIndex === -1) {
          // Window is full of downloading or completed segments. Wait and check again.
          await new Promise(r => setTimeout(r, 50));
          continue;
        }

        try {
          const buffer = await downloadSegment(segmentUrls[targetIndex]);
          segments[targetIndex] = buffer;
          downloadStatus[targetIndex] = 'done';
        } catch (err) {
          console.error(`[VIP Downloader] Failed to fetch segment ${targetIndex}: ${err.message}`);
          downloadStatus[targetIndex] = 'failed';
        }

        // Write as many sequential finished segments as possible in strict order
        while (nextWriteIndex < segmentUrls.length && (downloadStatus[nextWriteIndex] === 'done' || downloadStatus[nextWriteIndex] === 'failed')) {
          if (segments[nextWriteIndex]) {
            res.write(segments[nextWriteIndex]);
            segments[nextWriteIndex] = null; // Free memory immediately
          }
          nextWriteIndex++;
        }
      }
    };

    // Run workers in parallel
    const workers = [];
    for (let w = 0; w < CONCURRENCY; w++) {
      workers.push(runWorker());
    }
    await Promise.all(workers);

    res.end();
  } catch (err) {
    console.error('Download error:', err.message, err.stack);
    if (!res.headersSent) {
      res.status(500).json({ error: `Download failed: ${err.message}` });
    }
  }
});

// Subtitle proxy – serves VTT files through our server to avoid CORS issues
app.get('/api/subtitle-loader', async (req, res) => {
  try {
    const { url } = req.query;
    if (!url) return res.status(400).json({ error: 'Missing url param' });

    const headers = { 'User-Agent': 'Mozilla/5.0' };
    if (url.includes('flixtor.to')) {
      headers['Referer'] = 'https://flixtor.to/';
    } else {
      headers['Referer'] = 'https://vidsrc.me/';
    }

    const resp = await fetch(url, {
      headers,
      timeout: 10000,
      agent: getAgent(url)
    });
    if (!resp.ok) return res.status(resp.status).json({ error: 'Subtitle not found' });
    const text = await resp.text();
    res.set({
      'Content-Type': 'text/vtt',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=86400'
    });
    return res.send(text);
  } catch (err) {
    console.error('[Subtitle Proxy] Error:', err);
    return res.status(500).json({ error: 'Subtitle proxy error', details: err.message });
  }
});

const imdbIdCache = new Map();

async function getImdbId(type, tmdbId) {
  const cacheKey = `${type}_${tmdbId}`;
  if (imdbIdCache.has(cacheKey)) {
    return imdbIdCache.get(cacheKey);
  }

  const apiKey = '2dca580c2a14b55200e784d157207b4d';
  try {
    if (type === 'tv') {
      const url = `https://api.themoviedb.org/3/tv/${tmdbId}/external_ids?api_key=${apiKey}`;
      const res = await fetch(url, { timeout: 10000, agent: getAgent(url) });
      if (res.ok) {
        const data = await res.json();
        if (data.imdb_id) {
          imdbIdCache.set(cacheKey, data.imdb_id);
          return data.imdb_id;
        }
      }
    } else {
      const url = `https://api.themoviedb.org/3/movie/${tmdbId}?api_key=${apiKey}`;
      const res = await fetch(url, { timeout: 10000, agent: getAgent(url) });
      if (res.ok) {
        const data = await res.json();
        if (data.imdb_id) {
          imdbIdCache.set(cacheKey, data.imdb_id);
          return data.imdb_id;
        }
      }
    }
  } catch (err) {
    console.error(`[TMDB IMDB ID Fetch Error]:`, err.message);
  }
  return null;
}

app.get('/api/subtitles/:type/:id', async (req, res) => {
  try {
    const { type, id } = req.params;
    const { season = 1, episode = 1 } = req.query;

    const subCacheKey = type === 'tv' ? `tv_${id}_s${season}e${episode}` : `movie_${id}`;
    const cachedSubsObj = subtitlesCache.get(subCacheKey);
    if (cachedSubsObj && Date.now() - cachedSubsObj.timestamp < 24 * 60 * 60 * 1000) {
      const cachedSubs = cachedSubsObj.data || [];
      console.log(`[Subtitles] Serving cached subtitles (count: ${cachedSubs.length}) for ${subCacheKey}`);
      const mapped = cachedSubs.map(s => {
        const decodedFile = decodeURIComponent(s.file);
        const fileUrl = decodedFile.startsWith('http') ? decodedFile : `https://flixtor.to${decodedFile}`;
        return {
          language: s.label || s.language,
          url: `/api/subtitle-loader?url=${encodeURIComponent(fileUrl)}`,
          langCode: s.srclang || s.language?.substring(0, 2).toLowerCase() || 'en'
        };
      });
      return res.json({ success: true, subtitles: mapped });
    }

    // Try fetching from Flixtor first
    try {
      console.log(`[Subtitles] Attempting Flixtor subtitle fetch for ${type} ${id}`);
      const flixtorId = await getFlixtorId(type, id, req.headers['user-agent']);
      if (flixtorId) {
        const apiType = type === 'tv' ? 'e' : 'm';
        const path = type === 'tv'
          ? `${FLIXTOR}/ajax/v4/${apiType}/${flixtorId}/${season}/${episode}`
          : `${FLIXTOR}/ajax/v4/${apiType}/${flixtorId}`;
        const watchUrl = type === 'tv'
          ? `${FLIXTOR}/watch/tv/${flixtorId}/season-${season}/episode-${episode}`
          : `${FLIXTOR}/watch/movie/${flixtorId}/`;

        console.log(`[Subtitles] Querying Flixtor AJAX: ${path}`);
        const raw = await curlFetch(path, { 'Referer': watchUrl, 'User-Agent': req.headers['user-agent'] });
        
        if (raw && !raw.includes('VIP Only') && !raw.includes('alert-info')) {
          const decoded = decryptFlixtor(raw.trim());
          const parsed = JSON.parse(decoded);
          
          if (parsed && parsed.tracks && Array.isArray(parsed.tracks)) {
            const subtitleTracks = parsed.tracks.filter(t => t.kind === 'captions' && t.file);
            if (subtitleTracks.length > 0) {
              const langMap = {
                english: 'en', spanish: 'es', french: 'fr', german: 'de', italian: 'it',
                portuguese: 'pt', russian: 'ru', arabic: 'ar', chinese: 'zh', japanese: 'ja',
                korean: 'ko', turkish: 'tr', vietnamese: 'vi', swedish: 'sv', danish: 'da',
                finnish: 'fi', dutch: 'nl', polish: 'pl', indonesian: 'id', filipino: 'tl',
                bengali: 'bn', urdu: 'ur', malay: 'ms', hindi: 'hi', thai: 'th'
              };
              
              const mapped = subtitleTracks.map(s => {
                const fullUrl = s.file.startsWith('http') ? s.file : `https://flixtor.to${s.file}`;
                const languageLower = (s.label || 'english').toLowerCase();
                const cleanLang = languageLower.replace(/\s*\(.*\)/, '').trim();
                return {
                  language: s.label,
                  url: `/api/subtitle-loader?url=${encodeURIComponent(fullUrl)}`,
                  langCode: langMap[cleanLang] || cleanLang.substring(0, 2)
                };
              });

              // Cache them for fast access next time
              const forCache = mapped.map(m => ({
                label: m.language,
                file: m.url.replace('/api/subtitle-loader?url=', ''),
                srclang: m.langCode
              }));
              subtitlesCache.set(subCacheKey, { data: forCache, timestamp: Date.now() });
              console.log(`[Subtitles] Successfully resolved and cached ${mapped.length} subtitles for ${subCacheKey} from Flixtor`);
              return res.json({ success: true, subtitles: mapped });
            }
          }
        } else {
          console.log(`[Subtitles] Flixtor AJAX response blocked or invalid (VIP only/alert-info)`);
        }
      } else {
        console.log(`[Subtitles] TMDB ID ${id} not mapped to any Flixtor ID`);
      }
    } catch (flixtorErr) {
      console.error(`[Subtitles] Failed to fetch from Flixtor:`, flixtorErr.message);
    }

    // Try fetching from sub.1x2.space API first (direct TMDB mapping, high quality)
    try {
      const subApiUrl = type === 'tv'
        ? `https://sub.1x2.space/api/tv/${id}/${season}/${episode}`
        : `https://sub.1x2.space/api/movie/${id}`;

      console.log(`[Subtitles] Fetching from sub.1x2.space: ${subApiUrl}`);
      const apiRes = await fetch(subApiUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        timeout: 5000,
        agent: getAgent(subApiUrl)
      });

      if (apiRes.ok) {
        const data = await apiRes.json();
        if (Array.isArray(data)) {
          const cached = data.filter(s => s.status === 'cached' && s.url);
          if (cached.length > 0) {
            const langMap = {
              english: 'en', spanish: 'es', french: 'fr', german: 'de', italian: 'it',
              portuguese: 'pt', russian: 'ru', arabic: 'ar', chinese: 'zh', japanese: 'ja',
              korean: 'ko', turkish: 'tr', vietnamese: 'vi', swedish: 'sv', danish: 'da',
              finnish: 'fi', dutch: 'nl', polish: 'pl', indonesian: 'id', filipino: 'tl',
              bengali: 'bn', urdu: 'ur', malay: 'ms', hindi: 'hi', thai: 'th'
            };
            const mapped = cached.map(s => {
              const fullUrl = s.url.startsWith('http') ? s.url : `https://sub.1x2.space${s.url}`;
              const languageLower = (s.language || s.label || 'english').toLowerCase();
              return {
                language: s.label || s.language,
                url: `/api/subtitle-loader?url=${encodeURIComponent(fullUrl)}`,
                langCode: langMap[languageLower] || languageLower.substring(0, 2)
              };
            });

            // Cache them for fast access next time
            const forCache = mapped.map(m => ({
              label: m.language,
              file: m.url.replace('/api/subtitle-loader?url=', ''),
              srclang: m.langCode
            }));
            subtitlesCache.set(subCacheKey, { data: forCache, timestamp: Date.now() });
            console.log(`[Subtitles] Successfully resolved and cached ${mapped.length} subtitles for ${subCacheKey} from sub.1x2.space`);
            return res.json({ success: true, subtitles: mapped });
          }
        }
      }
    } catch (apiErr) {
      console.error(`[Subtitles] Failed to fetch from sub.1x2.space:`, apiErr.message);
    }

    const imdbId = await getImdbId(type, id);
    const lookupId = imdbId || id;

    // Candidate subtitle sources on vidsrc.me
    const candidates = [];
    if (type === 'tv') {
      candidates.push(
        { language: 'English', remote: `https://vidsrc.me/subtitles/${lookupId}/${season}/${episode}.vtt`, langCode: 'en' },
        { language: 'English Alt', remote: `https://vidsrc.me/subtitles/${lookupId}-${season}-${episode}.vtt`, langCode: 'en-alt' },
        { language: 'Spanish', remote: `https://vidsrc.me/subtitles/${lookupId}/${season}/${episode}/es.vtt`, langCode: 'es' },
        { language: 'Spanish Alt', remote: `https://vidsrc.me/subtitles/${lookupId}-${season}-${episode}-es.vtt`, langCode: 'es-alt' }
      );
    } else {
      candidates.push(
        { language: 'English', remote: `https://vidsrc.me/subtitles/${lookupId}.vtt`, langCode: 'en' },
        { language: 'Spanish', remote: `https://vidsrc.me/subtitles/${lookupId}/es.vtt`, langCode: 'es' },
        { language: 'Spanish Alt', remote: `https://vidsrc.me/subtitles/${lookupId}-es.vtt`, langCode: 'es-alt' },
        { language: 'French',  remote: `https://vidsrc.me/subtitles/${lookupId}/fr.vtt`, langCode: 'fr' },
        { language: 'French Alt',  remote: `https://vidsrc.me/subtitles/${lookupId}-fr.vtt`, langCode: 'fr-alt' }
      );
    }

    // Check which subtitles actually exist (HEAD requests in parallel)
    const checks = await Promise.allSettled(
      candidates.map(async (c) => {
        const r = await fetch(c.remote, { method: 'HEAD', headers: { 'User-Agent': 'Mozilla/5.0', 'Referer': 'https://vidsrc.me/' }, timeout: 5000, agent: getAgent(c.remote) });
        return { ...c, ok: r.ok };
      })
    );

    const subtitles = checks
      .filter(r => r.status === 'fulfilled' && r.value.ok)
      .map(r => ({
        language: r.value.language,
        // Route through our proxy so the browser never hits vidsrc.me directly
        url: `/api/subtitle-loader?url=${encodeURIComponent(r.value.remote)}`,
        langCode: r.value.langCode
      }));

    const forCache = subtitles.map(m => ({
      label: m.language,
      file: m.url.replace('/api/subtitle-loader?url=', ''),
      srclang: m.langCode
    }));
    subtitlesCache.set(subCacheKey, { data: forCache, timestamp: Date.now() });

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
  const safeText = escapeHtml(text).substring(0, 1000); // Sanitize and limit size
  db.prepare('INSERT INTO comments (content_id, content_type, user_id, text, reaction) VALUES (?, ?, ?, ?, ?)').run(req.params.id, req.params.type, req.user.id, safeText, reaction);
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
  const existing = db.prepare('SELECT id FROM watchlist WHERE user_id = ? AND content_id = ? AND content_type = ?').get(req.user.id, contentId, contentType);
  if (existing) {
    db.prepare('DELETE FROM watchlist WHERE id = ?').run(existing.id);
    res.json({ success: true, added: false });
  } else {
    db.prepare('INSERT INTO watchlist (user_id, content_id, content_type, title, poster, year) VALUES (?, ?, ?, ?, ?, ?)').run(req.user.id, contentId, contentType, title, poster, year);
    res.json({ success: true, added: true });
  }
});

app.post('/api/history/update', authenticate, (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Login required' });
  const { contentId, contentType, title, poster, backdrop, year, progress, duration, season, episode, category = 'general' } = req.body;
  const existing = db.prepare('SELECT id FROM history WHERE user_id = ? AND content_id = ?' + (contentType === 'tv' ? ' AND season = ? AND episode = ?' : '')).get(req.user.id, contentId, ...(contentType === 'tv' ? [season, episode] : []));
  if (existing) {
    db.prepare('UPDATE history SET progress = ?, timestamp = (unixepoch()), category = ? WHERE id = ?').run(progress, category, existing.id);
  } else {
    db.prepare('INSERT INTO history (user_id, content_id, content_type, title, poster, backdrop, year, progress, duration, season, episode, category) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(req.user.id, contentId, contentType, title, poster, backdrop || '', year, progress, duration, season, episode, category);
  }
  res.json({ success: true });
});

app.post('/api/history/clear', authenticate, (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Login required' });
  const { category } = req.body || {};
  try {
    if (category) {
      db.prepare('DELETE FROM history WHERE user_id = ? AND category = ?').run(req.user.id, category);
    } else {
      db.prepare('DELETE FROM history WHERE user_id = ?').run(req.user.id);
    }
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

app.get('/api/history/all', authenticate, (req, res) => {
  if (!req.user) return res.json({ success: true, items: [] });
  try {
    const items = db.prepare('SELECT * FROM history WHERE user_id = ? ORDER BY timestamp DESC').all(req.user.id);
    res.json({ success: true, items });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/history/progress/:contentType/:contentId', authenticate, (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Login required' });
  const { contentType, contentId } = req.params;
  const season = req.query.season ? parseInt(req.query.season) : null;
  const episode = req.query.episode ? parseInt(req.query.episode) : null;

  try {
    let query = 'SELECT progress, duration FROM history WHERE user_id = ? AND content_id = ? AND content_type = ?';
    const params = [req.user.id, contentId, contentType];

    if (contentType === 'tv') {
      query += ' AND season = ? AND episode = ?';
      params.push(season || 1, episode || 1);
    }

    const row = db.prepare(query).get(...params);
    if (row) {
      res.json({ success: true, progress: row.progress, duration: row.duration });
    } else {
      res.json({ success: true, progress: 0, duration: 0 });
    }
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

app.get('/api/status', (req, res) => {
  const activeVisitors = liveVisitors.size;
  const totalSlots = parseInt(getSystemSetting('totalSlots', '100')) || 100;
  const freeSlots = Math.max(0, totalSlots - activeVisitors);
  const serverFullOverride = parseInt(getSystemSetting('serverFullOverride', '0')) === 1;
  const serverFull = serverFullOverride || (freeSlots <= 0);
  const announcementText = getSystemSetting('announcementText', 'Welcome to JFilms.net!');
  const announcementActive = parseInt(getSystemSetting('announcementActive', '0')) === 1;
  
  res.json({ 
    success: true, 
    status: 'online', 
    visitors: activeVisitors,
    freeSlots,
    totalSlots,
    serverFull,
    announcementText,
    announcementActive
  });
});


app.post('/api/heartbeat', (req, res) => {
  const userAgent = req.headers['user-agent'] || '';
  const ip = req.ip || 'unknown';
  
  // Filter out bots and search engine crawlers
  const ua = userAgent.toLowerCase();
  const isBot = /bot|google|baidu|bing|msn|duckduckgo|teoma|slurp|yandex|crawling|spider|robot|lighthouse|headless|curl|wget|python|node-fetch|axios|postman/i.test(ua);
  if (isBot) {
    return res.json({ success: true, message: 'Ignored bot heartbeat' });
  }

  // Use client-provided visitor UUID or fallback to IP+UA MD5 hash
  let visitorId = req.body.visitorId;
  if (!visitorId || typeof visitorId !== 'string' || visitorId.length < 10) {
    visitorId = crypto.createHash('md5').update(ip + userAgent).digest('hex');
  }
  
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
  
  const country = req.headers['cf-ipcountry'] || null;
  const email = req.body.email || 'Guest';
  const resolution = req.body.resolution || 'Unknown';
  const connectionType = req.body.connectionType || 'unknown';
  const sessionStart = req.body.sessionStart || Date.now();
  const watchTitle = req.body.watchTitle || '';

  liveVisitors.set(visitorId, {
    lastSeen: Date.now(),
    ip,
    userAgent,
    device,
    browser,
    os,
    path: req.body.path || req.headers.referer?.split('/').pop() || '/',
    referrer: req.headers.referer || '',
    country,
    email,
    resolution,
    connectionType,
    sessionStart,
    watchTitle
  });
  
  res.json({ success: true });
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Admin Endpoints
const isAdmin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const adminEmail = process.env.ADMIN_EMAIL || 'aydenguerraa@gmail.com';
  if (!user || user.email !== adminEmail) return res.status(403).json({ error: 'Forbidden' });
  next();
};

let cookieRefresherState = {
  status: 'idle',
  logs: [],
  lastResult: null,
  pid: null
};

app.get('/api/admin/stats', authenticate, isAdmin, (req, res) => {
  const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
  const vipUsers = db.prepare('SELECT COUNT(*) as count FROM users WHERE vip_expires_at > ?').get(Math.floor(Date.now() / 1000)).count;
  const recentSignups = db.prepare('SELECT COUNT(*) as count FROM users WHERE created_at > ?').get(Math.floor(Date.now() / 1000) - 86400).count;
  const activeVisitors = liveVisitors.size;
  
  const totalSlots = parseInt(getSystemSetting('totalSlots', '100')) || 100;
  const freeSlots = Math.max(0, totalSlots - activeVisitors);
  const serverFullOverride = parseInt(getSystemSetting('serverFullOverride', '0')) === 1;
  const serverFull = serverFullOverride || (freeSlots <= 0);
  
  res.json({
    activeVisitors,
    totalUsers,
    vipUsers,
    recentSignups,
    serverFull,
    freeSlots,
    totalSlots,
    serverFullOverride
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
    referrer: data.referrer || 'Direct',
    email: data.email || 'Guest',
    country: data.country || null,
    resolution: data.resolution || 'Unknown',
    connectionType: data.connectionType || 'unknown',
    sessionStart: data.sessionStart || data.lastSeen,
    watchTitle: data.watchTitle || ''
  }));
  res.json({ visitors });
});

app.get('/api/admin/activity', authenticate, isAdmin, (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const activity = db.prepare('SELECT * FROM activity_log ORDER BY timestamp DESC LIMIT ?').all(limit);
    res.json({ activity });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/toggle-server', authenticate, isAdmin, (req, res) => {
  try {
    const overrideRow = db.prepare("SELECT value FROM system_settings WHERE key = 'serverFullOverride'").get();
    const currentOverride = overrideRow ? parseInt(overrideRow.value) : 0;
    const nextOverride = currentOverride === 1 ? 0 : 1;
    
    db.prepare("INSERT OR REPLACE INTO system_settings (key, value) VALUES ('serverFullOverride', ?)")
      .run(nextOverride.toString());
      
    logAdminActivity('server', `Server override toggled to ${nextOverride === 1 ? 'FORCE FULL' : 'NORMAL'}`);
    res.json({ success: true, serverFullOverride: nextOverride === 1 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/grant-vip', authenticate, isAdmin, (req, res) => {
  const { userId, days } = req.body;
  const expiresAt = Math.floor(Date.now() / 1000) + (days * 86400);
  db.prepare('UPDATE users SET vip_expires_at = ? WHERE id = ?').run(expiresAt, userId);
  
  const user = db.prepare('SELECT email FROM users WHERE id = ?').get(userId);
  logAdminActivity('user', `Granted VIP to ${user ? user.email : userId} for ${days} days`);
  res.json({ success: true });
});

app.post('/api/admin/revoke-vip', authenticate, isAdmin, (req, res) => {
  const { userId } = req.body;
  db.prepare('UPDATE users SET vip_expires_at = NULL WHERE id = ?').run(userId);
  
  const user = db.prepare('SELECT email FROM users WHERE id = ?').get(userId);
  logAdminActivity('user', `Revoked VIP from ${user ? user.email : userId}`);
  res.json({ success: true });
});

app.get('/api/admin/system-settings', authenticate, isAdmin, (req, res) => {
  const totalSlots = parseInt(getSystemSetting('totalSlots', '100')) || 100;
  const serverFullOverride = parseInt(getSystemSetting('serverFullOverride', '0')) === 1;
  const announcementText = getSystemSetting('announcementText', 'Welcome to JFilms.net!');
  const announcementActive = parseInt(getSystemSetting('announcementActive', '0')) === 1;
  res.json({ success: true, settings: { totalSlots, serverFullOverride, announcementText, announcementActive } });
});

app.post('/api/admin/system-settings', authenticate, isAdmin, (req, res) => {
  const { totalSlots, serverFullOverride, announcementText, announcementActive } = req.body;
  if (totalSlots !== undefined) {
    db.prepare("INSERT OR REPLACE INTO system_settings (key, value) VALUES ('totalSlots', ?)")
      .run(totalSlots.toString());
  }
  if (serverFullOverride !== undefined) {
    db.prepare("INSERT OR REPLACE INTO system_settings (key, value) VALUES ('serverFullOverride', ?)")
      .run(serverFullOverride ? '1' : '0');
  }
  if (announcementText !== undefined) {
    db.prepare("INSERT OR REPLACE INTO system_settings (key, value) VALUES ('announcementText', ?)")
      .run(announcementText);
  }
  if (announcementActive !== undefined) {
    db.prepare("INSERT OR REPLACE INTO system_settings (key, value) VALUES ('announcementActive', ?)")
      .run(announcementActive ? '1' : '0');
  }
  logAdminActivity('server', `System settings updated: slots=${totalSlots}, override=${serverFullOverride}, annActive=${announcementActive}`);
  res.json({ success: true });
});

// Database Health & Maintenance Endpoints
app.get('/api/admin/db-health', authenticate, isAdmin, (req, res) => {
  try {
    const dbFile = './jflix.db';
    let dbSize = 'Unknown';
    if (fs.existsSync(dbFile)) {
      const stats = fs.statSync(dbFile);
      dbSize = (stats.size / (1024 * 1024)).toFixed(2) + ' MB';
    }

    const counts = {
      users: db.prepare('SELECT COUNT(*) as count FROM users').get().count,
      history: db.prepare('SELECT COUNT(*) as count FROM history').get().count,
      watchlist: db.prepare('SELECT COUNT(*) as count FROM watchlist').get().count,
      comments: db.prepare('SELECT COUNT(*) as count FROM comments').get().count,
      support_chats: db.prepare('SELECT COUNT(*) as count FROM support_chats').get().count,
      chat_messages: db.prepare('SELECT COUNT(*) as count FROM chat_messages').get().count,
      stream_resolutions: db.prepare('SELECT COUNT(*) as count FROM stream_resolutions').get().count,
      system_settings: db.prepare('SELECT COUNT(*) as count FROM system_settings').get().count,
      activity_log: db.prepare('SELECT COUNT(*) as count FROM activity_log').get().count,
      session_replays: db.prepare('SELECT COUNT(*) as count FROM session_replays').get().count
    };

    res.json({
      success: true,
      dbPath: path.resolve(dbFile),
      dbSize,
      counts
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Session Replay APIs

app.post('/api/session-replay/record', (req, res) => {
  try {
    const { sessionId, visitorId, currentPath, events } = req.body;
    if (!sessionId || !visitorId) {
      return res.status(400).json({ error: 'Missing session or visitor ID' });
    }

    const now = Math.floor(Date.now() / 1000);
    const userAgent = req.headers['user-agent'] || '';
    const ip = req.ip || 'unknown';

    // Parse user agent
    let device = 'Desktop';
    let browser = 'Unknown';
    let os = 'Unknown';
    if (userAgent) {
      const ua = userAgent.toLowerCase();
      if (/mobile|android|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(ua)) device = 'Mobile';
      else if (/tablet|ipad/i.test(ua)) device = 'Tablet';
      
      if (/chrome/i.test(ua) && !/edge|opr|brave/i.test(ua)) browser = 'Chrome';
      else if (/safari/i.test(ua) && !/chrome/i.test(ua)) browser = 'Safari';
      else if (/firefox/i.test(ua)) browser = 'Firefox';
      else if (/edge/i.test(ua)) browser = 'Edge';
      else if (/opr|opera/i.test(ua)) browser = 'Opera';
      else if (/brave/i.test(ua)) browser = 'Brave';

      if (/windows/i.test(ua)) os = 'Windows';
      else if (/mac|os x/i.test(ua)) os = 'macOS';
      else if (/linux/i.test(ua)) os = 'Linux';
      else if (/android/i.test(ua)) os = 'Android';
      else if (/iphone|ipad|ipod/i.test(ua)) os = 'iOS';
    }

    // Insert or update metadata in database
    const existing = db.prepare('SELECT created_at FROM session_replays WHERE session_id = ?').get(sessionId);
    if (existing) {
      db.prepare('UPDATE session_replays SET current_path = ?, updated_at = ? WHERE session_id = ?')
        .run(currentPath || '/', now, sessionId);
    } else {
      db.prepare('INSERT INTO session_replays (session_id, visitor_id, ip, device, browser, os, current_path, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run(sessionId, visitorId, ip, device, browser, os, currentPath || '/', now, now);
    }

    // Save/append events payload to local file
    if (Array.isArray(events) && events.length > 0) {
      const replaysDir = path.resolve(__dirname, 'uploads', 'replays');
      if (!fs.existsSync(replaysDir)) {
        fs.mkdirSync(replaysDir, { recursive: true });
      }
      const replayFilePath = path.join(replaysDir, `${sessionId}.jsonl`);
      const lines = events.map(e => JSON.stringify(e)).join('\n') + '\n';
      fs.appendFileSync(replayFilePath, lines, 'utf8');
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/replays', authenticate, isAdmin, (req, res) => {
  try {
    const list = db.prepare('SELECT * FROM session_replays ORDER BY updated_at DESC LIMIT 100').all();
    res.json({ success: true, replays: list });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/replays/:sessionId', authenticate, isAdmin, (req, res) => {
  try {
    const { sessionId } = req.params;
    const replayFilePath = path.resolve(__dirname, 'uploads', 'replays', `${sessionId}.jsonl`);
    if (!fs.existsSync(replayFilePath)) {
      return res.json({ success: true, events: [] });
    }

    const content = fs.readFileSync(replayFilePath, 'utf8');
    const events = content.split('\n')
      .filter(Boolean)
      .map(line => {
        try {
          return JSON.parse(line);
        } catch {
          return null;
        }
      })
      .filter(Boolean);

    res.json({ success: true, events });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/replays/:sessionId', authenticate, isAdmin, (req, res) => {
  try {
    const { sessionId } = req.params;
    db.prepare('DELETE FROM session_replays WHERE session_id = ?').run(sessionId);

    const replayFilePath = path.resolve(__dirname, 'uploads', 'replays', `${sessionId}.jsonl`);
    if (fs.existsSync(replayFilePath)) {
      fs.unlinkSync(replayFilePath);
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/db-vacuum', authenticate, isAdmin, (req, res) => {
  try {
    db.prepare('VACUUM').run();
    logAdminActivity('server', 'Executed SQLite database VACUUM maintenance');
    res.json({ success: true, message: 'Database optimized successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/db-prune-history', authenticate, isAdmin, (req, res) => {
  try {
    const thirtyDaysAgo = Math.floor(Date.now() / 1000) - (30 * 86400);
    const result = db.prepare('DELETE FROM history WHERE timestamp < ?').run(thirtyDaysAgo);
    logAdminActivity('server', `Pruned history logs: deleted ${result.changes} records older than 30 days`);
    res.json({ success: true, message: `Deleted ${result.changes} older history records` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/db-clear-visitors', authenticate, isAdmin, (req, res) => {
  try {
    const count = liveVisitors.size;
    liveVisitors.clear();
    logAdminActivity('server', `Force cleared live visitors cache: removed ${count} visitors`);
    res.json({ success: true, message: `Cleared ${count} active visitor sessions` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/flixtor-cookies', authenticate, isAdmin, (req, res) => {
  try {
    const cookieFilePath = path.join(__dirname, 'cookies.json');
    if (fs.existsSync(cookieFilePath)) {
      const data = JSON.parse(fs.readFileSync(cookieFilePath, 'utf8'));
      res.json({ success: true, cookies: data });
    } else {
      res.json({ success: true, cookies: null });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/flixtor-cookies', authenticate, isAdmin, (req, res) => {
  const { cf_clearance, _clrnc, vipLogin, rawCookies } = req.body;
  try {
    let cookieString;
    if (rawCookies) {
      cookieString = rawCookies;
    } else {
      cookieString = `cf_clearance=${cf_clearance}; _clrnc=${_clrnc}${vipLogin ? `; vipLogin=${vipLogin}` : ''}`;
    }
    inMemoryCookies = cookieString;
    const cookieData = {
      cookieString,
      cf_clearance: cf_clearance || '',
      _clrnc: _clrnc || '',
      vipLogin: vipLogin || '',
      updatedAt: Date.now(),
      updatedAtHuman: new Date().toISOString()
    };
    try {
      fs.writeFileSync(path.join(__dirname, 'cookies.json'), JSON.stringify(cookieData, null, 2));
    } catch (e) {}
    logAdminActivity('cookies', 'Flixtor cookies updated manually');
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/cookie-refresher/status', authenticate, isAdmin, (req, res) => {
  res.json({ success: true, ...cookieRefresherState });
});

app.post('/api/admin/run-cookie-refresher', authenticate, isAdmin, (req, res) => {
  if (cookieRefresherState.status === 'running') {
    return res.json({ success: false, error: 'Cookie refresher is already running' });
  }

  cookieRefresherState.status = 'running';
  cookieRefresherState.logs = [`[${new Date().toLocaleTimeString()}] Starting cookie-refresher.js...`];
  cookieRefresherState.lastResult = null;
  logAdminActivity('server', 'Triggered automated cookie refresh');

  const child = spawn('node', ['cookie-refresher.js'], { cwd: __dirname });
  cookieRefresherState.pid = child.pid;

  child.stdout.on('data', (data) => {
    const lines = data.toString().split('\n').filter(Boolean);
    cookieRefresherState.logs.push(...lines);
    if (cookieRefresherState.logs.length > 500) cookieRefresherState.logs.shift();
  });

  child.stderr.on('data', (data) => {
    const lines = data.toString().split('\n').filter(Boolean);
    cookieRefresherState.logs.push(...lines.map(l => `[ERROR] ${l}`));
    if (cookieRefresherState.logs.length > 500) cookieRefresherState.logs.shift();
  });

  child.on('close', (code) => {
    cookieRefresherState.status = 'idle';
    cookieRefresherState.lastResult = code === 0 ? 'success' : 'failure';
    cookieRefresherState.logs.push(`[${new Date().toLocaleTimeString()}] Process exited with code ${code}`);
    logAdminActivity('server', `Cookie refresh finished with code ${code}`);
  });

  res.json({ success: true, message: 'Cookie refresher started' });
});

app.post('/api/admin/users/create', authenticate, isAdmin, async (req, res) => {
  try {
    const { email, password, vipDays } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
    if (existing) return res.status(400).json({ error: 'Email already exists' });
    
    const hash = await bcrypt.hash(password, 10);
    const expiresAt = vipDays ? Math.floor(Date.now() / 1000) + (parseInt(vipDays) * 86400) : null;
    
    const result = db.prepare('INSERT INTO users (email, password_hash, vip_expires_at) VALUES (?, ?, ?)')
      .run(email.toLowerCase(), hash, expiresAt);
      
    logAdminActivity('user', `Created user ${email.toLowerCase()} with ${vipDays || 0} days VIP`);
    res.json({ success: true, userId: result.lastInsertRowid });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/users/edit', authenticate, isAdmin, async (req, res) => {
  try {
    const { userId, email, password, vipExpiresAt } = req.body;
    const user = db.prepare('SELECT email FROM users WHERE id = ?').get(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    if (email && email.toLowerCase() !== user.email) {
      const existing = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(email.toLowerCase(), userId);
      if (existing) return res.status(400).json({ error: 'Email already in use' });
      db.prepare('UPDATE users SET email = ? WHERE id = ?').run(email.toLowerCase(), userId);
    }
    
    if (password) {
      const hash = await bcrypt.hash(password, 10);
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, userId);
    }
    
    if (vipExpiresAt !== undefined) {
      db.prepare('UPDATE users SET vip_expires_at = ? WHERE id = ?').run(vipExpiresAt, userId);
    }
    
    logAdminActivity('user', `Updated user details for ${user.email}`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/users/:id', authenticate, isAdmin, (req, res) => {
  try {
    const userId = req.params.id;
    const user = db.prepare('SELECT email FROM users WHERE id = ?').get(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    db.prepare('DELETE FROM users WHERE id = ?').run(userId);
    db.prepare('DELETE FROM comments WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM watchlist WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM history WHERE user_id = ?').run(userId);
    
    const chats = db.prepare('SELECT id FROM support_chats WHERE user_id = ?').all(userId);
    for (const c of chats) {
      db.prepare('DELETE FROM chat_messages WHERE chat_id = ?').run(c.id);
    }
    db.prepare('DELETE FROM support_chats WHERE user_id = ?').run(userId);

    logAdminActivity('user', `Deleted/Banned user: ${user.email}`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/comments', authenticate, isAdmin, (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const search = req.query.search || '';
    const offset = (page - 1) * limit;

    let query = `
      SELECT c.*, u.email 
      FROM comments c 
      JOIN users u ON c.user_id = u.id 
    `;
    let countQuery = `
      SELECT COUNT(*) as count 
      FROM comments c 
      JOIN users u ON c.user_id = u.id 
    `;
    const params = [];

    if (search) {
      query += ` WHERE u.email LIKE ? OR c.text LIKE ? OR c.content_id LIKE ? `;
      countQuery += ` WHERE u.email LIKE ? OR c.text LIKE ? OR c.content_id LIKE ? `;
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam);
    }

    query += ` ORDER BY c.timestamp DESC LIMIT ? OFFSET ? `;
    const totalCount = db.prepare(countQuery).get(...params).count;
    
    params.push(limit, offset);
    const comments = db.prepare(query).all(...params);

    res.json({ success: true, comments, totalCount, page, limit });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/comments/:id', authenticate, isAdmin, (req, res) => {
  try {
    const commentId = req.params.id;
    const comment = db.prepare('SELECT c.text, u.email FROM comments c JOIN users u ON c.user_id = u.id WHERE c.id = ?').get(commentId);
    if (!comment) return res.status(404).json({ error: 'Comment not found' });
    
    db.prepare('DELETE FROM comments WHERE id = ?').run(commentId);
    logAdminActivity('comment', `Deleted comment by ${comment.email}: "${comment.text ? comment.text.substring(0, 30) : ''}"`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/streams', authenticate, isAdmin, (req, res) => {
  try {
    const search = req.query.search || '';
    const filter = req.query.filter || 'all';
    
    let query = 'SELECT * FROM stream_resolutions';
    const params = [];
    const conditions = [];

    if (search) {
      conditions.push('tmdb_id LIKE ?');
      params.push(`%${search}%`);
    }

    if (filter === 'cam') {
      conditions.push('is_cam = 1 AND is_available = 1');
    } else if (filter === 'hd') {
      conditions.push('(is_cam IS NULL OR is_cam = 0) AND is_available = 1');
    } else if (filter === 'not_available') {
      conditions.push('is_available = 0');
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY last_checked DESC';
    const streams = db.prepare(query).all(...params);
    res.json({ success: true, streams });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/streams/update', authenticate, isAdmin, (req, res) => {
  try {
    const { tmdbId, isAvailable, isCam } = req.body;
    if (!tmdbId) return res.status(400).json({ error: 'TMDB ID required' });
    
    const now = Math.floor(Date.now() / 1000);
    const existing = db.prepare('SELECT tmdb_id FROM stream_resolutions WHERE tmdb_id = ?').get(tmdbId);
    
    if (existing) {
      db.prepare('UPDATE stream_resolutions SET is_available = ?, is_cam = ?, last_checked = ? WHERE tmdb_id = ?')
        .run(isAvailable ? 1 : 0, isCam ? 1 : 0, now, tmdbId);
    } else {
      db.prepare('INSERT INTO stream_resolutions (tmdb_id, is_available, is_cam, last_checked) VALUES (?, ?, ?, ?)')
        .run(tmdbId, isAvailable ? 1 : 0, isCam ? 1 : 0, now);
    }
    
    logAdminActivity('stream', `Updated stream override for TMDB ${tmdbId}: available=${isAvailable}, cam=${isCam}`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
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
    
    let origin = req.headers.origin;
    if (!origin && req.headers.referer) {
      try {
        const refUrl = new URL(req.headers.referer);
        origin = refUrl.origin;
      } catch (e) {
        // ignore parsing errors
      }
    }
    if (!origin) {
      const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
      origin = `${proto}://${req.get('host')}`;
    }
    
    const sessionConfig = {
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
      success_url: `${origin}/vip?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/vip?canceled=true`,
      metadata: {
        userId: req.user ? req.user.id.toString() : '',
        days: days.toString(),
      },
    };

    if (req.user && req.user.email) {
      sessionConfig.customer_email = req.user.email;
    } else if (req.body.email) {
      sessionConfig.customer_email = req.body.email;
    }
    
    const session = await stripe.checkout.sessions.create(sessionConfig);
    res.json({ url: session.url });
  } catch (err) {
    console.error('Stripe checkout error:', err);
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
});

app.get('/cookie-helper', (req, res) => {
  res.send(`<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cookie Helper</title>
  <style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:system-ui;background:#0a0a0a;color:#fff;padding:20px}h1{font-size:1.3em;margin-bottom:10px}p{color:#aaa;font-size:.9em;margin-bottom:15px}
  textarea{width:100%;height:120px;background:#1a1a1a;color:#fff;border:1px solid #333;border-radius:8px;padding:12px;font-size:.85em;margin-bottom:12px}
  button{width:100%;padding:14px;background:#f59e0b;color:#000;border:none;border-radius:8px;font-size:1em;font-weight:bold;cursor:pointer}
  .ok{color:#4ade80;margin-top:12px;text-align:center;display:none}.steps{background:#1a1a1a;border-radius:8px;padding:15px;margin-bottom:15px}
  .steps li{color:#ccc;font-size:.85em;margin-bottom:8px;line-height:1.4}</style></head>
  <body><h1>JFilms Cookie Helper</h1>
  <div class="steps"><p style="color:#f59e0b;margin-bottom:10px">How to get cookies from iPhone:</p><ol>
  <li>Open <b>Shortcuts</b> app on your iPhone</li>
  <li>Create new shortcut → add <b>"Get Contents of Web Page"</b> → set URL to <b>https://flixtor.to/home</b></li>
  <li>Add <b>"Run JavaScript on Web Page"</b> with this code:<br><code style="color:#4ade80">completion(document.cookie)</code></li>
  <li>Add <b>"Copy to Clipboard"</b></li>
  <li>Run the shortcut while logged into Flixtor in Safari</li>
  <li>Come back here and paste below</li></ol></div>
  <div id="loginBox"><p>Login to your JFilms admin account first:</p>
  <input id="email" type="email" placeholder="Email" style="width:100%;padding:12px;background:#1a1a1a;color:#fff;border:1px solid #333;border-radius:8px;margin-bottom:8px;font-size:.9em">
  <input id="pass" type="password" placeholder="Password" style="width:100%;padding:12px;background:#1a1a1a;color:#fff;border:1px solid #333;border-radius:8px;margin-bottom:12px;font-size:.9em">
  <button onclick="login()">Login</button></div>
  <div id="cookieBox" style="display:none"><p>Paste Flixtor cookie string below:</p>
  <textarea id="c" placeholder="Paste cookie string here..."></textarea>
  <button onclick="send()">Save Cookies</button></div>
  <p class="ok" id="ok">Cookies saved! Movies should work now.</p>
  <script>
  let token='';
  async function login(){
    const e=document.getElementById('email').value,p=document.getElementById('pass').value;
    const r=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:e,password:p})});
    const d=await r.json();
    if(d.token){token=d.token;document.getElementById('loginBox').style.display='none';document.getElementById('cookieBox').style.display='block';}
    else alert('Login failed');
  }
  async function send(){const c=document.getElementById('c').value.trim();if(!c)return alert('Paste cookies first');
    const r=await fetch('/api/set-cookies',{method:'POST',headers:{'Content-Type':'application/json','Cookie':'token='+token},body:JSON.stringify({cookies:c})});
    const d=await r.json();if(d.success){document.getElementById('ok').style.display='block'}else{alert('Error: '+JSON.stringify(d))}}
  </script></body></html>`);
});

app.post('/api/set-cookies-key', (req, res) => {
  const { cookies, key } = req.body;
  if (key !== (process.env.ADMIN_PASSWORD || 'jfilms2024')) return res.status(403).json({ error: 'Invalid key' });
  if (!cookies) return res.status(400).json({ error: 'No cookies provided' });
  inMemoryCookies = cookies;
  try { fs.writeFileSync(path.join(__dirname, 'cookies.json'), JSON.stringify({ cookieString: cookies, updatedAt: Date.now() }, null, 2)); } catch(e) {}
  res.json({ success: true });
});

app.post('/api/set-cookies', authenticate, isAdmin, (req, res) => {
  const { cookies } = req.body;
  if (!cookies) return res.status(400).json({ error: 'No cookies provided' });
  inMemoryCookies = cookies;
  try { fs.writeFileSync(path.join(__dirname, 'cookies.json'), JSON.stringify({ cookieString: cookies, updatedAt: Date.now() }, null, 2)); } catch(e) {}
  res.json({ success: true });
});

app.get(['/', '/index.html'], (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
  res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
});

// Middleware to protect uploaded movie/tv video files from hotlinking & direct downloads
app.use(['/uploads/movies', '/uploads/tv'], (req, res, next) => {
  const referer = req.headers.referer || req.headers.referrer || '';
  const origin = req.headers.origin || '';
  
  const isAllowedReferer = referer.startsWith('http://localhost') || referer.startsWith('http://127.0.0.1') || referer.includes('jfilms.net') || referer.includes('.onrender.com') || referer.includes('.railway.app');
  const isAllowedOrigin = origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1') || origin.includes('jfilms.net') || origin.includes('.onrender.com') || origin.includes('.railway.app');

  if (referer && !isAllowedReferer) {
    return res.status(403).send('Forbidden: Hotlinking of video files is not allowed.');
  }
  if (origin && !isAllowedOrigin) {
    return res.status(403).send('Forbidden: Hotlinking of video files is not allowed.');
  }
  
  next();
});

// Serve uploaded images and posters with a 7-day browser cache limit
app.use('/uploads', express.static(path.resolve(__dirname, 'uploads'), {
  maxAge: 7 * 86400000 // 7 days in milliseconds
}));

// Serve compiled build assets (JS, CSS, SVGs) with a 1-year immutable cache
app.use('/assets', express.static(path.resolve(__dirname, 'dist', 'assets'), {
  maxAge: 365 * 86400000, // 1 year in milliseconds
  immutable: true
}));

// Serve service-worker.js with zero caching to force updates/unregistrations
app.get('/service-worker.js', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
  res.sendFile(path.resolve(__dirname, 'dist', 'service-worker.js'));
});

// Serve other static files (like manifest, icons) with a 1-day cache
app.use(express.static(path.resolve(__dirname, 'dist'), { 
  index: false,
  maxAge: 1 * 86400000 // 1 day in milliseconds
}));

// Diagnostic: test CDN connectivity from server (must be before catch-all)
app.get('/api/cdn-test', async (req, res) => {
  try {
    // Find any cached stream to test CDN connectivity
    let cached = null;
    for (const [key, val] of streamCache.entries()) { cached = val; break; }
    if (!cached) return res.json({ error: 'No cached stream. Play a movie first.' });
    const m3u8Url = cached.m3u8Url;
    const masterResp = await fetch(m3u8Url, { headers: { 'User-Agent': 'Mozilla/5.0', 'Referer': 'https://flixtor.to/' }, agent: getAgent(m3u8Url) });
    const masterText = await masterResp.text();
    let subUrl = null;
    for (const line of masterText.split('\n')) { const t = line.trim(); if (t && !t.startsWith('#') && (t.includes('m3u8') || t.includes('playlist') || t.includes('1x2.space'))) { subUrl = new URL(t, m3u8Url).toString(); break; } }
    if (!subUrl) {
      for (const line of masterText.split('\n')) { const t = line.trim(); if (t && !t.startsWith('#') && !t.includes('jwp')) { subUrl = new URL(t, m3u8Url).toString(); break; } }
    }
    if (!subUrl) return res.json({ error: 'No sub-playlist', master: masterText.substring(0, 500) });
    const subResp = await fetch(subUrl, { headers: { 'User-Agent': 'Mozilla/5.0', 'Referer': 'https://flixtor.to/' }, agent: getAgent(subUrl) });
    const subText = await subResp.text();
    let segUrl = null;
    for (const line of subText.split('\n')) { const t = line.trim(); if (t && !t.startsWith('#') && t.length > 5) { const abs = new URL(t, subUrl).toString(); if (abs.includes('1x2.space/content/')) { segUrl = abs; break; } } }
    if (!segUrl) return res.json({ error: 'No 1x2 segment found', sub: subText.substring(0, 800) });
    const results = { segmentUrl: segUrl.substring(0, 80) };
    try {
      const r = await fetch(segUrl, { headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36' }, agent: getAgent(segUrl) });
      const rh = {}; r.headers.forEach((v, k) => { rh[k] = v; });
      results.serverFetch = { status: r.status, headers: rh };
      if (r.status === 200) { const buf = await r.buffer(); results.serverFetch.size = buf.length; results.serverFetch.firstBytes = buf.slice(0, 16).toString('hex'); }
      else { results.serverFetch.body = (await r.text()).substring(0, 200); }
    } catch (e) { results.serverFetch = { error: e.message }; }
    try {
      const r = await fetch(segUrl, { method: 'OPTIONS', headers: { 'Origin': 'https://jfilms1.onrender.com', 'Access-Control-Request-Method': 'GET' }, agent: getAgent(segUrl) });
      const rh = {}; r.headers.forEach((v, k) => { rh[k] = v; });
      results.optionsPreflight = { status: r.status, headers: rh };
    } catch (e) { results.optionsPreflight = { error: e.message }; }
    try {
      const bf = await browserFetchQueued(segUrl);
      results.browserFetch = { ok: bf.ok, status: bf.status, length: bf.length, error: bf.error };
    } catch (e) { results.browserFetch = { error: e.message }; }
    res.json(results);
  } catch (e) { res.json({ error: e.message }); }
});

app.get('*', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
  res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
});

httpServer.listen(PORT, () => {
  console.log(`Live on ${PORT}`);
  // Auto-refresh cookies on startup if no valid cookies exist
  if (!getFlixtorCookie() || getFlixtorCookie() === '_clrnc=3abba7c177d070ecb1238eadf3308262') {
    console.log('[Startup] No valid cookies found, running cookie refresher...');
    import('./cookie-refresher.js').then(m => {
      if (m.refreshCookies) m.refreshCookies().then(ok => {
        if (ok) console.log('[Startup] Cookie refresh succeeded');
        else console.log('[Startup] Cookie refresh failed - streams may not work');
      }).catch(e => console.log('[Startup] Cookie refresh error:', e.message));
    }).catch(e => console.log('[Startup] Could not load cookie-refresher:', e.message));
  }
});

// Old cdn-test removed (moved before catch-all)

