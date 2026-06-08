import puppeteer from 'puppeteer';
import path from 'path';

async function test(url) {
  console.log(`Testing Puppeteer resolution for: ${url}`);
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36');
    
    let resolvedUrl = null;
    
    // Intercept and log requests
    await page.setRequestInterception(true);
    page.on('request', req => {
      const reqUrl = req.url();
      if (reqUrl.includes('.m3u8') || reqUrl.includes('.mp4') || reqUrl.includes('playlist') || reqUrl.includes('master')) {
        console.log(`[REQUEST]: ${reqUrl}`);
        if (reqUrl.includes('.m3u8') && !reqUrl.includes('subtitle') && !reqUrl.includes('caption')) {
          resolvedUrl = reqUrl;
        }
      }
      req.continue();
    });

    console.log('Navigating to embed...');
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await new Promise(r => setTimeout(r, 3000));

    console.log('Saving before_click screenshot...');
    await page.screenshot({ path: './scratch/before_click.png' });

    console.log('Attempting to click around player area...');
    // Click center of screen
    await page.mouse.click(640, 360);
    await new Promise(r => setTimeout(r, 2000));

    console.log('Saving after_click screenshot...');
    await page.screenshot({ path: './scratch/after_click.png' });

    // Let's print some of the HTML if no HLS is found
    if (!resolvedUrl) {
      const content = await page.content();
      console.log(`Page content snippet: ${content.substring(0, 1000)}`);
    }

    console.log(`Resolution result: ${resolvedUrl ? 'SUCCESS: ' + resolvedUrl : 'FAILED'}`);
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await browser.close();
  }
}

test('https://vidsrc.to/embed/movie/27205');
