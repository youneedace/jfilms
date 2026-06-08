import puppeteer from 'puppeteer';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function run() {
  const flixtorId = '1522634'; // Inception (Free)
  const watchUrl = `https://flixtor.to/watch/movie/${flixtorId}/any-slug`;

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');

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

    page.on('console', msg => console.log('[Browser Console]', msg.text()));
    page.on('pageerror', err => console.error('[Browser Error]', err.message));

    console.log(`Navigating to free movie: ${watchUrl}`);
    await page.goto(watchUrl, { waitUntil: 'networkidle2', timeout: 60000 });

    console.log('Waiting 15 seconds...');
    await new Promise(r => setTimeout(r, 15000));

    const screenshotPath = path.join(__dirname, '..', 'scratch', 'flixtor_free_screenshot.png');
    await page.screenshot({ path: screenshotPath });
    console.log(`Screenshot saved to: ${screenshotPath}`);

  } catch (e) {
    console.error('Error during test:', e.message);
  } finally {
    await browser.close();
  }
}

run();
