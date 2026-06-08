import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const COOKIE_FILE = path.join(__dirname, '..', 'cookies.json');

function getCookies() {
  try {
    const data = JSON.parse(fs.readFileSync(COOKIE_FILE, 'utf8'));
    // Parse cookie string into Puppeteer cookie objects
    const cookieString = data.cookieString || '';
    const parts = cookieString.split(';').map(p => p.trim());
    const cookies = [];
    for (const part of parts) {
      const idx = part.indexOf('=');
      if (idx !== -1) {
        const name = part.substring(0, idx);
        const value = part.substring(idx + 1);
        cookies.push({
          name,
          value,
          domain: '.flixtor.to',
          path: '/'
        });
      }
    }
    return cookies;
  } catch (e) {
    console.error('Error reading cookies:', e.message);
    return [];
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
  const flixtorId = '75023082'; // Obsession
  const watchUrl = `https://flixtor.to/watch/movie/${flixtorId}/any-slug`;
  const ajaxUrl = `https://flixtor.to/ajax/v4/m/${flixtorId}`;

  const cookies = getCookies();
  console.log(`Loaded ${cookies.length} cookies from cookies.json`);

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');
    await page.setCookie(...cookies);

    let decryptedUrl = null;

    // Listen for the AJAX response
    page.on('response', async (response) => {
      const url = response.url();
      if (url.includes(`/ajax/v4/m/${flixtorId}`)) {
        console.log(`\n[Puppeteer Intercept] Intercepted AJAX response from: ${url}`);
        try {
          const text = await response.text();
          console.log('Raw response:', text.substring(0, 100) + '...');
          const decrypted = decryptFlixtor(text.trim());
          console.log('Decrypted response:', decrypted);
          const parsed = JSON.parse(decrypted);
          if (parsed.file) {
            decryptedUrl = parsed.file;
          }
        } catch (e) {
          console.error('Failed to decrypt intercepted response:', e.message);
        }
      }
    });

    console.log(`Navigating to watch page: ${watchUrl}`);
    await page.goto(watchUrl, { waitUntil: 'networkidle2', timeout: 60000 });

    // Wait extra time to ensure AJAX response is captured
    await new Promise(r => setTimeout(r, 5000));

    if (decryptedUrl) {
      console.log(`\nEvaluating fetch on resolved CDN URL: ${decryptedUrl}`);
      const fetchResult = await page.evaluate(async (url) => {
        try {
          const response = await fetch(url, {
            method: 'GET',
            mode: 'cors',
            credentials: 'omit'
          });
          const text = await response.text();
          return { status: response.status, text: text.substring(0, 500) };
        } catch (e) {
          return { error: e.message };
        }
      }, decryptedUrl);

      console.log('Fetch Result Status:', fetchResult.status);
      console.log('Fetch Result Error:', fetchResult.error);
      console.log('Fetch Result Content:', fetchResult.text);
    } else {
      console.error('Could not resolve decrypted CDN URL.');
    }

  } catch (e) {
    console.error('Error during test:', e.message);
  } finally {
    await browser.close();
  }
}

test();
