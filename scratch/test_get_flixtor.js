import Database from 'better-sqlite3';
import fetch from 'node-fetch';
import fs from 'fs';
import { spawn, execFile } from 'child_process';

const FLIXTOR = 'https://flixtor.to';
const HEADERS_BASE = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  'Accept': '*/*',
  'Accept-Language': 'en-US,en;q=0.9',
};

function getFlixtorCookie() {
  try {
    const data = JSON.parse(fs.readFileSync('./cookies.json', 'utf8'));
    return data.cookieString || '';
  } catch (e) {
    return '';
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
        reject(e);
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

async function test(tmdbId) {
  console.log(`\n=== Testing TMDB ID: ${tmdbId} ===`);
  try {
    // 1. Get Title from TMDB
    const tmdbRes = await fetch(`https://api.themoviedb.org/3/movie/${tmdbId}?api_key=2dca580c2a14b55200e784d157207b4d`);
    const tmdbData = await tmdbRes.json();
    const title = tmdbData.title;
    console.log(`Title: ${title}`);

    // 2. Search Flixtor
    const searchHtml = await curlFetch(`${FLIXTOR}/ajax/psearch?q=${encodeURIComponent(title)}`);
    // Parse result
    const matches = searchHtml.match(/data-href="\/watch\/movie\/(\d+)\//);
    if (!matches) {
      console.log('No matches found on Flixtor search page');
      return;
    }
    const flixtorId = matches[1];
    console.log(`Flixtor ID: ${flixtorId}`);

    // 3. Query Flixtor AJAX
    const flixtorPath = `${FLIXTOR}/ajax/v4/m/${flixtorId}`;
    const watchUrl = `${FLIXTOR}/watch/movie/${flixtorId}/`;
    const raw = await curlFetch(flixtorPath, { 'Referer': watchUrl });
    console.log(`Raw response length: ${raw.length}`);
    if (raw.includes('VIP Only')) {
      console.log('Response is blocked: VIP Only');
      return;
    }
    if (raw.includes('alert-info')) {
      console.log('Response is blocked: alert-info');
      return;
    }
    const decoded = decryptFlixtor(raw.trim());
    console.log(`Decoded response snippet: ${decoded.substring(0, 500)}`);
    const parsed = JSON.parse(decoded);
    console.log(`Resolved File URL: ${parsed.file}`);
  } catch (err) {
    console.error('Error:', err.message);
  }
}

test('1667198');
