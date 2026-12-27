import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const COOKIE_FILE = path.join(__dirname, 'cookies.json');

puppeteer.use(StealthPlugin());

async function refreshCookies() {
  console.log(`[${new Date().toLocaleTimeString()}] Refreshing Flixtor cookies...`);
  let browser;
  try {
    const profileDir = path.join(__dirname, 'chrome_profile');
    browser = await puppeteer.launch({
      headless: true,
      executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
      userDataDir: profileDir,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-blink-features=AutomationControlled',
        '--window-size=800,600',
      ],
    });

    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');

    // Visit flixtor.to and wait for Cloudflare challenge to resolve
    await page.goto('https://flixtor.to/home', { waitUntil: 'networkidle2', timeout: 60000 });

    // Wait for Cloudflare challenge to complete (page title changes from "Just a moment...")
    let attempts = 0;
    while (attempts < 30) {
      const title = await page.title();
      if (!title.includes('Just a moment')) break;
      await new Promise(r => setTimeout(r, 2000));
      attempts++;
    }

    // Extra wait for cookies to be fully set
    await new Promise(r => setTimeout(r, 3000));

    // Log into Flixtor if credentials are available
    const flixtorEmail = process.env.FLIXTOR_EMAIL;
    const flixtorPass = process.env.FLIXTOR_PASSWORD;
    if (flixtorEmail && flixtorPass) try {
      console.log('[Cookie Refresher] Attempting Flixtor login...');
      await page.goto('https://flixtor.to/login', { waitUntil: 'networkidle2', timeout: 30000 });
      await new Promise(r => setTimeout(r, 2000));

      // Try to find and fill login form
      const emailInput = await page.$('input[type="email"], input[name="email"], input[placeholder*="email" i]');
      const passInput = await page.$('input[type="password"], input[name="password"]');

      if (emailInput && passInput) {
        await emailInput.click({ clickCount: 3 });
        await emailInput.type(flixtorEmail, { delay: 50 });
        await passInput.click({ clickCount: 3 });
        await passInput.type(flixtorPass, { delay: 50 });

        const submitBtn = await page.$('button[type="submit"], input[type="submit"], button:has-text("Login"), button:has-text("Sign")');
        if (submitBtn) await submitBtn.click();

        await new Promise(r => setTimeout(r, 5000));
        console.log('[Cookie Refresher] Login attempt completed');
      } else {
        console.log('[Cookie Refresher] Login form not found, continuing with CF cookies only');
      }
    } catch (loginErr) {
      console.log('[Cookie Refresher] Login step failed:', loginErr.message);
    }

    // Extract cookies
    const cookies = await page.cookies('https://flixtor.to');
    const cfClearance = cookies.find(c => c.name === 'cf_clearance');
    const clrnc = cookies.find(c => c.name === '_clrnc');

    if (!cfClearance) {
      console.log('[WARN] cf_clearance cookie not found. Cloudflare challenge may have failed.');
      await browser.close();
      return false;
    }

    // Use dynamic _clrnc if found in browser, otherwise fallback
    const clrncValue = clrnc ? clrnc.value : '3abba7c177d070ecb1238eadf3308262';

    // Preserve vipLogin from page cookies or existing cookies.json
    let existingVipLogin = null;
    try {
      const existing = JSON.parse(fs.readFileSync(COOKIE_FILE, 'utf8'));
      existingVipLogin = existing.vipLogin;
    } catch (e) {}

    const vipLogin = cookies.find(c => c.name === 'vipLogin');
    const vipLoginValue = vipLogin ? vipLogin.value : existingVipLogin;

    let cookieString = `cf_clearance=${cfClearance.value}; _clrnc=${clrncValue}`;
    if (vipLoginValue) {
      cookieString += `; vipLogin=${vipLoginValue}`;
    }

    const cookieData = {
      cookieString,
      cf_clearance: cfClearance.value,
      _clrnc: clrncValue,
      vipLogin: vipLoginValue || undefined,
      updatedAt: Date.now(),
      updatedAtHuman: new Date().toISOString(),
    };

    // Validate cookie works with curl before saving
    const { execFileSync } = await import('child_process');
    try {
      const testResult = execFileSync('curl', [
        '-s', '--max-time', '10',
        '-H', `User-Agent: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36`,
        '-H', `X-Requested-With: XMLHttpRequest`,
        '-H', `Referer: https://flixtor.to/home`,
        '-H', `Cookie: ${cookieData.cookieString}`,
        'https://flixtor.to/ajax/listhome/m/new',
      ], { encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 });
      if (!testResult.includes('cflip') && !testResult.includes('contentListM')) {
        console.log(`[WARN] Cookie failed validation — no movie data returned.`);
        console.log(`Validation response snippet:\n${testResult.substring(0, 1000)}`);
        await browser.close();
        return false;
      }
      console.log(`[OK] Cookie passed validation — movie data confirmed`);
    } catch (e) {
      console.log(`[WARN] Curl validation error: ${e.message}. Skipping save.`);
      await browser.close();
      return false;
    }

    fs.writeFileSync(COOKIE_FILE, JSON.stringify(cookieData, null, 2));
    console.log(`[${new Date().toLocaleTimeString()}] Cookies saved to ${COOKIE_FILE}`);
    console.log(`  cf_clearance: ${cfClearance.value.substring(0, 30)}...`);
    console.log(`  _clrnc: ${clrncValue}`);

    await browser.close();
    return true;
  } catch (err) {
    console.error(`[ERROR] Cookie refresh failed: ${err.message}`);
    if (browser) await browser.close();
    return false;
  }
}

// Run mode: one-shot or loop
const args = process.argv.slice(2);
if (args.includes('--loop')) {
  const INTERVAL = 25 * 60 * 1000; // 25 minutes
  console.log('Starting cookie refresh loop (every 25 minutes)...');
  refreshCookies().then(() => {
    setInterval(refreshCookies, INTERVAL);
  });
} else {
  refreshCookies().then(ok => process.exit(ok ? 0 : 1));
}

export { refreshCookies };
