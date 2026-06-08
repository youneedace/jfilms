import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const HEADERS_BASE = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
  'Accept-Language': 'en-US,en;q=0.9',
  'Origin': 'https://flixtor.to',
  'Referer': 'https://flixtor.to/watch/movie/71299530/scary-movie',
};

function getFlixtorCookie() {
  const data = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'cookies.json'), 'utf8'));
  return data.cookieString || '';
}

function curlFetch(url, extraHeaders = {}) {
  const cookie = getFlixtorCookie();
  const allHeaders = { ...HEADERS_BASE, Cookie: cookie, ...extraHeaders };
  // Remove -L so we do not follow the redirect and fetch the binary stream
  const args = ['-4', '-i', '-s', '--compressed', '--max-time', '15'];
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

async function run() {
  const downloadUrl = 'https://flixtor.to/download?id=79282:1:1';
  console.log(`Fetching download URL: ${downloadUrl}`);
  try {
    const raw = curlFetch(downloadUrl);
    console.log('--- RESPONSE HEADERS & BODY ---');
    console.log(raw.substring(0, 2000));
  } catch (err) {
    console.error("Run Error:", err.message);
    if (err.stdout) console.log("Stdout:", err.stdout);
    if (err.stderr) console.log("Stderr:", err.stderr);
  }
}

run().catch(err => console.error("Error in script:", err));
