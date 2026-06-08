import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import * as cheerio from 'cheerio';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const FLIXTOR = 'https://flixtor.to';
const HEADERS_BASE = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept': '*/*',
  'Accept-Language': 'en-US,en;q=0.9',
};

function getFlixtorCookie() {
  try {
    const data = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'cookies.json'), 'utf8'));
    return data.cookieString || '';
  } catch(e) { return ''; }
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
  const title = "The Amazing Digital Circus";
  console.log(`Searching Flixtor for TV show/Movie: ${title}`);
  const searchHtml = curlFetch(`${FLIXTOR}/ajax/psearch?q=${encodeURIComponent(title)}`);
  
  const $ = cheerio.load(searchHtml);
  console.log("Search results:");
  $('.search-result[data-href]').each((_, el) => {
    const href = $(el).attr('data-href') || '';
    const name = $(el).find('.title').text().trim();
    const caption = $(el).find('.caption').text().trim();
    console.log(`- Name: ${name}, Caption: ${caption}, Href: ${href}`);
  });
}

run().catch(err => console.error("Error in script:", err));
