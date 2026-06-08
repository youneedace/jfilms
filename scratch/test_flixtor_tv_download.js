import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import * as cheerio from 'cheerio';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const FLIXTOR = 'https://flixtor.to';
const HEADERS_BASE = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
  'Accept-Language': 'en-US,en;q=0.9',
  'Origin': 'https://flixtor.to',
  'Referer': 'https://flixtor.to/',
};

function getFlixtorCookie() {
  const data = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'cookies.json'), 'utf8'));
  return data.cookieString || '';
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

async function run() {
  // Let's resolve "Breaking Bad" TMDB ID 1399
  const title = "Breaking Bad";
  console.log(`Searching Flixtor for TV show: ${title}`);
  const searchHtml = curlFetch(`${FLIXTOR}/ajax/psearch?q=${encodeURIComponent(title)}`);
  
  const $ = cheerio.load(searchHtml);
  let flixtorId = null;
  $('.search-result[data-href]').each((_, el) => {
    const href = $(el).attr('data-href') || '';
    const parts = href.split('/').filter(Boolean);
    const type = parts[1] === 'tv' ? 'tv' : 'movie';
    if (type === 'tv') {
      flixtorId = parts[2];
      return false; // Break
    }
  });

  console.log(`Found Flixtor TV Show ID: ${flixtorId}`);
  if (!flixtorId) return;

  const season = 1;
  const episode = 1;
  const watchUrl = `${FLIXTOR}/watch/tv/${flixtorId}/season-${season}/episode-${episode}`;
  console.log(`Fetching TV Watch page: ${watchUrl}`);

  const watchHtml = curlFetch(watchUrl);
  const $watch = cheerio.load(watchHtml);

  const downloadEl = $watch('[data-href*="/download?id="]').first();
  const downloadHref = downloadEl.attr('data-href');
  console.log(`Found download element:`, downloadEl.parent().html());
  console.log(`Found data-href: ${downloadHref}`);
}

run().catch(err => console.error("Error in script:", err));
