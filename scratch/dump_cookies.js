import puppeteer from 'puppeteer';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function run() {
  const profileDir = path.join(__dirname, '../chrome_profile');
  console.log('Opening browser with profile:', profileDir);
  const browser = await puppeteer.launch({
    headless: true,
    userDataDir: profileDir,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-blink-features=AutomationControlled',
    ],
  });

  try {
    const page = await browser.newPage();
    await page.goto('https://flixtor.to/home', { waitUntil: 'networkidle2', timeout: 30000 });
    
    // Dump all cookies
    const cookies = await page.cookies();
    console.log('All Cookies found in profile:');
    cookies.forEach(c => {
      console.log(`- Domain: ${c.domain}, Name: ${c.name}, Value: ${c.value.substring(0, 50)}...`);
    });
  } catch (e) {
    console.error('Error:', e);
  } finally {
    await browser.close();
  }
}

run();
