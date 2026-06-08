import fs from 'fs';
import path from 'path';
import puppeteer from 'puppeteer';
import jwt from 'jsonwebtoken';
import fetch from 'node-fetch';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function run() {
  const TMDB_ID = "1339713"; // Obsession
  const JWT_SECRET = 'jflix-secret-key';
  const token = jwt.sign({ id: 1, email: 'test@jfilms.net' }, JWT_SECRET);
  
  // 1. Resolve Flixtor Premium URL from backend
  const sourceApiUrl = `http://localhost:3002/api/source/movie/${TMDB_ID}`;
  const apiRes = await fetch(sourceApiUrl, {
    headers: { 
      Authorization: `Bearer ${token}`,
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
    }
  });
  const data = await apiRes.json();
  const flixtorServer = data.data.servers.find(s => s.name === 'Flixtor Premium');
  if (!flixtorServer) {
    console.error("Flixtor Premium stream not resolved.");
    return;
  }
  
  const resolvedUrlObj = new URL(flixtorServer.url, 'http://localhost:3002');
  const streamUrl = resolvedUrlObj.searchParams.get('url');
  console.log("Resolved Flixtor Stream URL:", streamUrl);
  
  // 2. Launch Puppeteer
  console.log("Launching Puppeteer...");
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  page.on('console', msg => console.log('PAGE CONSOLE:', msg.text()));
  page.on('pageerror', err => console.error('PAGE ERROR:', err.message));
  
  // Set User-Agent to match Chrome
  await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');
  
  // Bypass Content Security Policy (CSP) to allow fetching external CDNs
  await page.setBypassCSP(true);
  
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
  
  // Navigate to flixtor home first to establish origin
  await page.goto("https://flixtor.to/home", { waitUntil: 'networkidle2' });
  
  console.log("Fetching manifest inside Puppeteer browser context...");
  try {
    const manifestText = await page.evaluate(async (url) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP status ${res.status}`);
      return await res.text();
    }, streamUrl);
    
    console.log("Successfully fetched manifest!");
    console.log("Length:", manifestText.length);
    console.log("Preview:\n", manifestText.substring(0, 300));
  } catch (err) {
    console.error("Error fetching manifest inside browser:", err.message);
  } finally {
    await browser.close();
  }
}

run();
