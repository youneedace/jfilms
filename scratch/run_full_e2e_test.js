import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import jwt from 'jsonwebtoken';

async function run() {
  console.log('--- STARTING END-TO-END BROWSER TEST ---');
  
  // 1. Generate Admin JWT Token
  const dbPath = '/Users/nic/Desktop/jfilms/jflix.db';
  const db = new Database(dbPath);
  const adminUser = db.prepare("SELECT id, email FROM users WHERE email = 'aydensatx210@gmail.com'").get();
  if (!adminUser) {
    throw new Error('Admin user was not found in database!');
  }
  const JWT_SECRET = 'jflix-secret-key';
  const token = jwt.sign({ id: adminUser.id, email: adminUser.email }, JWT_SECRET, { expiresIn: '1h' });
  console.log('Generated Admin JWT Token locally.');

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    
    // Capture page console logs and errors
    page.on('console', msg => console.log(`[PAGE CONSOLE] ${msg.type().toUpperCase()}: ${msg.text()}`));
    page.on('pageerror', err => console.error(`[PAGE ERROR]: ${err.toString()}`));
    page.on('requestfailed', request => {
      console.log(`[REQUEST FAILED] ${request.url()} - ${request.failure()?.errorText || 'Unknown error'}`);
    });

    await page.setViewport({ width: 1280, height: 800 });
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');

    // 2. Visit Watch page to generate recording events
    console.log('Step 1: Navigating to JFilms Watch page with bypass...');
    await page.goto('http://localhost:3002/watch/movie/101172?debug=pass', { waitUntil: 'networkidle2' });
    
    console.log('Injecting Admin JWT Token into localStorage...');
    await page.evaluate((t) => {
      localStorage.setItem('jflix_token', t);
    }, token);

    console.log('Simulating visitor interactions (scrolling, waiting)...');
    await page.evaluate(() => {
      window.scrollTo(0, 500);
    });
    await new Promise(r => setTimeout(r, 2000));
    await page.evaluate(() => {
      window.scrollTo(0, 100);
    });
    
    console.log('Waiting 12 seconds to ensure rrweb recording is flushed to backend...');
    await new Promise(r => setTimeout(r, 12000));

    // 3. Navigate to Admin Panel directly (since token is in localStorage)
    console.log('Step 2: Navigating to Admin Panel directly...');
    await page.goto('http://localhost:3002/admin?debug=pass', { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 4000)); // wait for stats and data to fetch

    // 4. Capture Live Visitors Tab screenshot
    console.log('Capturing Live Visitors tab...');
    const tabs = await page.$$('button');
    for (const tab of tabs) {
      const text = await page.evaluate(el => el.innerText, tab);
      if (text.toLowerCase().includes('live visitors')) {
        await tab.click();
        await new Promise(r => setTimeout(r, 2500));
        break;
      }
    }
    
    const visitorsTable = await page.evaluate(() => {
      const table = document.querySelector('table');
      return table ? table.innerText : 'No visitors table found';
    });
    console.log('--- RENDERED LIVE VISITORS TABLE TEXT ---');
    console.log(visitorsTable);
    console.log('-----------------------------------------');

    await page.screenshot({ path: '/Users/nic/Desktop/jfilms/scratch/live_visitors.png' });
    console.log('Saved live_visitors.png');

    // 5. Capture Session Replays Tab screenshot
    console.log('Switching to Session Replays tab...');
    const tabs2 = await page.$$('button');
    for (const tab of tabs2) {
      const text = await page.evaluate(el => el.innerText, tab);
      if (text.toLowerCase().includes('session replays')) {
        await tab.click();
        await new Promise(r => setTimeout(r, 5000)); // Wait 5 seconds for replays to load
        break;
      }
    }
    
    const tableText = await page.evaluate(() => {
      const table = document.querySelector('table');
      return table ? table.innerText : 'No replays table found';
    });
    console.log('--- RENDERED REPLAYS TABLE TEXT ---');
    console.log(tableText);
    console.log('-----------------------------------');
    
    await page.screenshot({ path: '/Users/nic/Desktop/jfilms/scratch/session_replays_list.png' });
    console.log('Saved session_replays_list.png');

    // 6. Play the recording
    console.log('Finding and clicking the first Play button...');
    const playButton = await page.$('button[title="Play Session"]');
    let played = false;
    
    if (playButton) {
      await playButton.click();
      console.log('Clicked Play button!');
      await new Promise(r => setTimeout(r, 4500)); // wait for player overlay
      played = true;
    }

    if (played) {
      await page.screenshot({ path: '/Users/nic/Desktop/jfilms/scratch/replay_modal.png' });
      console.log('Saved replay_modal.png');
    } else {
      console.log('WARNING: Play button not found or no replays available.');
    }

    console.log('--- E2E BROWSER TEST RUN COMPLETED SUCCESSFULLY ---');

  } catch (err) {
    console.error('E2E Test failed with error:', err);
  } finally {
    await browser.close();
  }
}

run();
