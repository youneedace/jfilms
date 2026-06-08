import jwt from 'jsonwebtoken';
import { execFileSync } from 'child_process';
import fs from 'fs';

const JWT_SECRET = 'jflix-secret-key';
const token = jwt.sign({ id: 1, email: 'test@jfilms.net' }, JWT_SECRET);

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

async function test() {
  const tmdbId = '27205'; // Inception
  const sourceUrl = `http://localhost:3002/api/source/movie/${tmdbId}`;
  
  const ua = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

  console.log('Resolving source...');
  const res = await fetch(sourceUrl, { 
    headers: { 
      'Authorization': `Bearer ${token}`,
      'User-Agent': ua
    } 
  });
  const data = await res.json();
  if (!data.success || !data.data || !data.data.file) {
    console.error('Failed to resolve stream URL:', data);
    return;
  }

  const fileUrl = data.data.file;
  console.log('Resolved URL:', fileUrl);

  console.log('\n--- Fetching CDN URL with exact curlFetch ---');
  try {
    const result = curlFetch(fileUrl, { 'Referer': 'https://flixtor.to/' });
    console.log(result.split('\n').slice(0, 15).join('\n'));
  } catch (e) {
    console.error('curlFetch failed:', e.message);
  }
}

test();
