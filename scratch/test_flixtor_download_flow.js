import fs from 'fs';
import path from 'path';
import puppeteer from 'puppeteer';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function run() {
  console.log("Launching Puppeteer...");
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  
  // Set User-Agent to match Chrome
  await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');
  
  // Set cookies
  const cookiesStr = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'cookies.json'), 'utf8')).cookieString;
  const cookiePairs = cookiesStr.split(';').map(p => p.trim());
  for (const pair of cookiePairs) {
    const eqIdx = pair.indexOf('=');
    if (eqIdx === -1) continue;
    const name = pair.substring(0, eqIdx);
    const value = pair.substring(eqIdx + 1);
    await page.setCookie({
      name: name,
      value: value,
      domain: '.flixtor.to',
      path: '/'
    });
  }
  
  // Intercept network requests
  await page.setRequestInterception(true);
  page.on('request', req => {
    const url = req.url();
    if (url.includes('cdn12.to') || url.includes('download') || url.includes('ajax/v4') || url.includes('get_download')) {
      console.log(`[REQUEST] ${url}`);
    }
    req.continue();
  });

  page.on('response', async res => {
    const url = res.url();
    if (url.includes('ajax/v4') || url.includes('download')) {
      console.log(`[RESPONSE] ${url} Status: ${res.status()}`);
      try {
        const text = await res.text();
        console.log(`[RESPONSE BODY] ${text.substring(0, 1000)}`);
      } catch (e) {}
    }
  });

  console.log("Navigating to Scary Movie watch page on Flixtor...");
  await page.goto("https://flixtor.to/watch/movie/71299530/scary-movie", { waitUntil: 'networkidle2' });
  
  console.log("Page loaded. Searching for controlbar and download buttons...");
  const data = await page.evaluate(() => {
    const cb = document.querySelector('.jw-controlbar, [class*="controlbar"]');
    const cbHtml = cb ? cb.outerHTML : 'Not found';
    
    // Let's also search for all elements with an SVG or class containing "dl" or "down"
    const matches = [];
    document.querySelectorAll('*').forEach(el => {
      const classList = el.className || '';
      const title = el.getAttribute('title') || el.getAttribute('aria-label') || '';
      const id = el.id || '';
      if (typeof classList === 'string' && (classList.includes('download') || classList.includes('dl-') || title.toLowerCase().includes('download'))) {
        matches.push({ tag: el.tagName.toLowerCase(), class: classList, title, html: el.outerHTML.substring(0, 200) });
      }
    });
    
    return { cbHtml, matches };
  });

  console.log("Controlbar HTML:", data.cbHtml);
  console.log("Matches:", JSON.stringify(data.matches, null, 2));



  // Let's take a screenshot just in case
  const screenshotPath = path.resolve(__dirname, 'flixtor_watch_page.png');
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log(`Screenshot saved to ${screenshotPath}`);

  await browser.close();
}

run().catch(err => console.error("Error in script:", err));
