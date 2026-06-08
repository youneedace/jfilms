import fs from 'fs';
import path from 'path';
import fetch from 'node-fetch';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const FLIXTOR = 'https://flixtor.to';
const COOKIES_PATH = path.resolve(__dirname, '..', 'cookies.json');

function getFlixtorCookie() {
  const data = JSON.parse(fs.readFileSync(COOKIES_PATH, 'utf8'));
  return data.cookieString || '';
}

async function run() {
  const downloadUrl = 'https://flixtor.to/download?id=79282:1:1';
  console.log(`Resolving redirect from Flixtor (with cookies)...`);
  
  const res = await fetch(downloadUrl, {
    method: 'GET',
    headers: {
      Cookie: getFlixtorCookie(),
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      'Referer': 'https://flixtor.to/'
    },
    redirect: 'manual'
  });

  const redirectUrl = res.headers.get('location');
  console.log(`Redirect URL: ${redirectUrl}`);
  if (!redirectUrl) return;

  console.log(`\nTesting CDN with Referer: https://jfilms.net/...`);
  try {
    const cdnRes = await fetch(redirectUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Referer': 'https://jfilms.net/'
      }
    });
    console.log(`Status with JFilms Referer: ${cdnRes.status}`);
    const text = await cdnRes.text();
    console.log(`Response length: ${text.length}`);
    console.log(`Response snippet: ${text.substring(0, 300)}`);
  } catch (err) {
    console.error("Fetch failed:", err.message);
  }
}

run().catch(err => console.error("Error in script:", err));
