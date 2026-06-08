import puppeteer from 'puppeteer';

async function run() {
  console.log('Launching browser...');
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36');
  
  await page.setRequestInterception(true);
  
  page.on('request', req => {
    const url = req.url();
    if (url.includes('.m3u8') || url.includes('.mp4') || url.includes('.txt') || url.includes('playlist.json')) {
      console.log('[Intercepted Request]:', url);
    }
    req.continue();
  });

  page.on('response', res => {
    const url = res.url();
    if (url.includes('.m3u8') || url.includes('.mp4') || url.includes('.txt') || url.includes('playlist.json')) {
      console.log('[Intercepted Response]:', url, 'Status:', res.status());
    }
  });

  console.log('Navigating to https://vidgod.net/movie/1667198 ...');
  try {
    await page.goto('https://vidgod.net/movie/1667198', { waitUntil: 'networkidle2', timeout: 30000 });
    console.log('Navigation complete. Waiting 10 seconds for any dynamic requests...');
    await new Promise(r => setTimeout(r, 10000));
  } catch (err) {
    console.error('Error during navigation:', err.message);
  } finally {
    console.log('Closing browser...');
    await browser.close();
  }
}

run().catch(err => console.error(err));
