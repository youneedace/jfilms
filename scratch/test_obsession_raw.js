import jwt from 'jsonwebtoken';
import { execFileSync } from 'child_process';
import fs from 'fs';
import * as cheerio from 'cheerio';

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

function getFlixtorCookie() {
  try {
    const data = JSON.parse(fs.readFileSync('./cookies.json', 'utf8'));
    return data.cookieString || '';
  } catch (e) {
    return '_clrnc=3abba7c177d070ecb1238eadf3308262';
  }
}

function curlFetch(url, extraHeaders = {}) {
  const cookie = getFlixtorCookie();
  const allHeaders = { ...HEADERS_BASE, Cookie: cookie, ...extraHeaders };
  const args = ['-4', '-s', '-L', '--compressed', '--max-time', '15'];
  for (const [k, v] of Object.entries(allHeaders)) {
    args.push('-H', `${k}: ${v}`);
  }
  args.push(url);
  try {
    const result = execFileSync('curl', args, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
    return result;
  } catch (e) {
    console.error(`[curlFetch] Error for ${url}: ${e.message}`);
    throw e;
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
    if (id && title) results.push({ id, slug, type, title, year });
  });
  return results;
}

// Simple TMDB helper matching backend
async function fetchTMDB(endpoint) {
  const url = `https://api.themoviedb.org/3${endpoint}?api_key=2dca580c2a14b55200e784d157207b4d`;
  const res = await fetch(url);
  return res.json();
}

async function getFlixtorId(type, tmdbId) {
  const tmdbType = type === 'tv' ? 'tv' : 'movie';
  const tmdbInfo = await fetchTMDB(`/${tmdbType}/${tmdbId}`);
  if (tmdbInfo && (tmdbInfo.title || tmdbInfo.name)) {
    const title = tmdbInfo.title || tmdbInfo.name;
    console.log(`Searching Flixtor for: ${title}`);
    const searchHtml = curlFetch(`${FLIXTOR}/ajax/psearch?q=${encodeURIComponent(title)}`);
    const searchResults = parsePsearchHtml(searchHtml);
    const matches = searchResults.filter(r => r.type === type);
    if (matches.length > 0) {
      let matchedId = matches[0].id;
      const releaseYear = (tmdbInfo.release_date || tmdbInfo.first_air_date || '').substring(0, 4);
      if (releaseYear) {
        const yearMatch = matches.find(m => m.year === releaseYear);
        if (yearMatch) matchedId = yearMatch.id;
      }
      return matchedId;
    }
  }
  return null;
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

async function run() {
  const type = 'movie';
  const id = '1273221'; // Scary Movie (2026)
  const flixtorId = await getFlixtorId(type, id);
  console.log(`Flixtor ID for Obsession: ${flixtorId}`);
  if (!flixtorId) return;

  const path = `${FLIXTOR}/ajax/v4/m/${flixtorId}`;
  const watchUrl = `${FLIXTOR}/watch/movie/${flixtorId}/any-slug`;

  console.log(`Fetching from: ${path}`);
  const raw = curlFetch(path, { 'Referer': watchUrl });
  console.log('Raw response:', raw);

  if (raw.includes('VIP Only') || raw.includes('alert-info')) {
    console.log('Result is blocked: VIP Only or alert-info found.');
  } else {
    try {
      const decoded = decryptFlixtor(raw.trim());
      console.log('Decrypted:', decoded);
    } catch (e) {
      console.error('Decryption failed:', e);
    }
  }
}

run();
