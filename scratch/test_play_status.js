import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const COOKIE_FILE = path.join(__dirname, '..', 'cookies.json');

function getCookies() {
  try {
    const data = JSON.parse(fs.readFileSync(COOKIE_FILE, 'utf8'));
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
    return [];
  }
}

async function run() {
  const flixtorId = '1522634'; // Inception
  const watchUrl = `https://flixtor.to/watch/movie/${flixtorId}/any-slug`;

  const cookies = getCookies();
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');
    await page.setCookie(...cookies);

    // Enable request interception to log headers
    await page.setRequestInterception(true);
    page.on('request', request => {
      const url = request.url();
      if (url.includes('xcdn.to')) {
        console.log(`\n[CDN Request] URL: ${url}`);
        console.log('Headers:', JSON.stringify(request.headers(), null, 2));
      }
      request.continue();
    });

    page.on('response', response => {
      const url = response.url();
      if (url.includes('xcdn.to')) {
        console.log(`[CDN Response] URL: ${url} | Status: ${response.status()}`);
      }
    });

    // Track console messages and errors
    page.on('console', msg => console.log('[Browser Console]', msg.text()));
    page.on('pageerror', err => console.error('[Browser Error]', err.message));

    console.log(`Navigating to: ${watchUrl}`);
    await page.goto(watchUrl, { waitUntil: 'networkidle2', timeout: 60000 });

    console.log('Waiting 15 seconds for player to initialize and play...');
    await new Promise(r => setTimeout(r, 15000));

    const screenshotPath = path.join(__dirname, '..', 'scratch', 'flixtor_play_screenshot.png');
    await page.screenshot({ path: screenshotPath });
    console.log(`Screenshot saved to: ${screenshotPath}`);

  } catch (e) {
    console.error('Error during test:', e.message);
  } finally {
    await browser.close();
  }
}

run();
