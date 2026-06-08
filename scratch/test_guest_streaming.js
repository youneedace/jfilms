import { execFileSync } from 'child_process';
import dns from 'dns';

const FLIXTOR = 'https://flixtor.to';
const GUEST_COOKIE = '_clrnc=3abba7c177d070ecb1238eadf3308262'; // static guest cookie

const HEADERS_BASE = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/javascript, */*; q=0.01',
  'Accept-Language': 'en-US,en;q=0.9',
  'X-Requested-With': 'XMLHttpRequest',
  'Origin': 'https://flixtor.to',
  'Referer': 'https://flixtor.to/',
  'Cookie': GUEST_COOKIE
};

function curlFetch(url, extraHeaders = {}) {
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
    console.error(`[curlFetch] Error: ${e.message}`);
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

  console.log(`Fetching stream metadata for Inception as Guest...`);
  const raw = curlFetch(path, { 'Referer': watchUrl });
  
  if (raw.includes('VIP Only') || raw.includes('alert-info')) {
    console.log('AJAX returned VIP Only or alert-info block.');
    console.log(raw.substring(0, 1000));
    return;
  }
  
  console.log('Headers returned:\n', raw.split('\r\n\r\n')[0]);
  const lines = raw.split('\r\n\r\n');
  const body = lines[lines.length - 1];
  console.log('Raw body returned (first 500 chars):', body.substring(0, 500));
  
  try {
    const decoded = decryptFlixtor(body.trim());
    console.log('Decrypted:', decoded);
    const parsed = JSON.parse(decoded);
    if (!parsed.file) {
      console.error('No stream file URL in decrypted response');
      return;
    }
    
    const cdnUrl = parsed.file;
    console.log('\nCDN URL:', cdnUrl);
    
    console.log('\n--- Fetching CDN URL as Guest (No Cookies) ---');
    let res = curlFetch(cdnUrl, { 'Cookie': '', 'Referer': watchUrl });
    console.log(res.split('\r\n').slice(0, 12).join('\n'));
  } catch (e) {
    console.error('Decryption/fetch failed:', e.message);
  }
}

test();
