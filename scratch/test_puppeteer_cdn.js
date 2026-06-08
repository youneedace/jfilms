import puppeteer from 'puppeteer';
import jwt from 'jsonwebtoken';
import fs from 'fs';

const JWT_SECRET = 'jflix-secret-key';
const token = jwt.sign({ id: 1, email: 'test@jfilms.net' }, JWT_SECRET);

async function test() {
  const tmdbId = '27205'; // Inception
  const sourceUrl = `http://localhost:3002/api/source/movie/${tmdbId}`;
  
  const ua = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

  console.log('Resolving source...');
  const res = await fetch(sourceUrl, { 
    headers: { 
      'Authorization': `Bearer ${token}`,
      'User-Agent': ua
    } 
  });
  const data = await res.json();
  if (!data.success || !data.data || !data.data.file) {
    console.error('Failed to resolve stream URL:', data);
    return;
  }

  const fileUrl = data.data.file;
  console.log('Resolved URL:', fileUrl);

  console.log('Launching Puppeteer...');
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    await page.setUserAgent(ua);

    console.log('Navigating to flixtor.to first...');
    await page.goto('https://flixtor.to/', { waitUntil: 'networkidle2' });

    console.log('Evaluating fetch inside the page context...');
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
    }, fileUrl);

    console.log('Fetch Result Status:', fetchResult.status);
    console.log('Fetch Result Error:', fetchResult.error);
    console.log('Fetch Result Content:', fetchResult.text);
  } catch (e) {
    console.error('Puppeteer request failed:', e.message);
  } finally {
    await browser.close();
  }
}

test();
