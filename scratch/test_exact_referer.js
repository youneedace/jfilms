import fs from 'fs';
import { execFileSync } from 'child_process';
import * as cheerio from 'cheerio';

const FLIXTOR = 'https://flixtor.to';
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
  const args = ['-4', '-i', '-s', '-L', '--compressed', '--max-time', '15'];
  for (const [k, v] of Object.entries(allHeaders)) {
    args.push('-H', `${k}: ${v}`);
  }
  args.push(url);
  try {
    const result = execFileSync('curl', args, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
    return result;
  } catch (e) {
    console.error(`[curlFetch] Error: ${e.message}`);
    throw e;
  }
}

function curlFetchNoCookie(url, extraHeaders = {}) {
  const allHeaders = { ...HEADERS_BASE, ...extraHeaders };
  const args = ['-4', '-i', '-s', '-L', '--compressed', '--max-time', '15'];
  for (const [k, v] of Object.entries(allHeaders)) {
    args.push('-H', `${k}: ${v}`);
  }
  args.push(url);
  try {
    const result = execFileSync('curl', args, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
    return result;
  } catch (e) {
    console.error(`[curlFetchNoCookie] Error: ${e.message}`);
    throw e;
  }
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

async function test() {
  const flixtorId = '1522634'; // Inception
  const path = `${FLIXTOR}/ajax/v4/m/${flixtorId}`;
  const watchUrl = `${FLIXTOR}/watch/movie/${flixtorId}/any-slug`;

  console.log(`Fetching stream metadata for Inception (Flixtor ID: ${flixtorId})...`);
  const raw = curlFetch(path, { 'Referer': watchUrl });
  
  if (raw.includes('VIP Only') || raw.includes('alert-info')) {
    console.log('Flixtor AJAX returned VIP block.');
    return;
  }
  
  const lines = raw.split('\r\n\r\n');
  const body = lines[lines.length - 1];
  
  const decoded = decryptFlixtor(body.trim());
  console.log('Decrypted:', decoded);
  const parsed = JSON.parse(decoded);
  if (!parsed.file) {
    console.error('No stream file URL in decrypted response');
    return;
  }
  
  const cdnUrl = parsed.file;
  console.log('\nCDN URL:', cdnUrl);
  
  console.log('\n--- Testing CDN fetch WITH COOKIE and Referer: https://flixtor.to/ ---');
  let res1 = curlFetch(cdnUrl, { 'Referer': 'https://flixtor.to/', 'Origin': 'https://flixtor.to' });
  console.log(res1.split('\r\n').slice(0, 10).join('\n'));
  
  console.log('\n--- Testing CDN fetch NO COOKIE and Referer:', watchUrl, '---');
  let res2 = curlFetchNoCookie(cdnUrl, { 'Referer': watchUrl, 'Origin': 'https://flixtor.to' });
  console.log(res2.split('\r\n').slice(0, 10).join('\n'));

  console.log('\n--- Testing CDN fetch NO COOKIE and Referer: https://flixtor.to/ ---');
  let res3 = curlFetchNoCookie(cdnUrl, { 'Referer': 'https://flixtor.to/', 'Origin': 'https://flixtor.to' });
  console.log(res3.split('\r\n').slice(0, 10).join('\n'));

  console.log('\n--- Testing CDN fetch NO COOKIE and NO Referer ---');
  let res4 = curlFetchNoCookie(cdnUrl);
  console.log(res4.split('\r\n').slice(0, 10).join('\n'));
}

test();
