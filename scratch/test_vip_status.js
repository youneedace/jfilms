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
  const cookies = getCookies();
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');
    await page.setCookie(...cookies);

    console.log('Navigating to Flixtor home...');
    await page.goto('https://flixtor.to/home', { waitUntil: 'networkidle2', timeout: 60000 });

    console.log('Extracting page elements...');
    const info = await page.evaluate(() => {
      const vipMenu = document.querySelector('.vip-menu, .fa-crown, a[href*="/vip"], .nav-link');
      const topBarText = document.body.innerText.substring(0, 1000); // Check top bar texts
      
      // Let's look for specific user account menu/links
      const links = Array.from(document.querySelectorAll('a')).map(a => ({
        text: a.innerText.trim(),
        href: a.href
      }));

      return {
        topBarText: topBarText.split('\n').slice(0, 10).join(' | '),
        links: links.filter(l => l.text.toLowerCase().includes('vip') || l.text.toLowerCase().includes('user') || l.text.toLowerCase().includes('log') || l.text.toLowerCase().includes('menu'))
      };
    });

    console.log('Top bar text preview:', info.topBarText);
    console.log('Relevant links found:', JSON.stringify(info.links, null, 2));

    // Let's go to the VIP/account settings page specifically if we can find one
    console.log('Navigating to user profile / VIP menu if possible...');
    await page.goto('https://flixtor.to/vip', { waitUntil: 'networkidle2', timeout: 60000 });
    
    const vipPageText = await page.evaluate(() => document.body.innerText);
    console.log('\n--- VIP Page Content Preview ---');
    console.log(vipPageText.substring(0, 1500));

  } catch (e) {
    console.error('Error during test:', e.message);
  } finally {
    await browser.close();
  }
}

run();
