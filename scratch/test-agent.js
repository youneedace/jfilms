import fetch from 'node-fetch';
import https from 'https';

const agent = new https.Agent({
  keepAlive: true,
  maxSockets: 128,
  maxFreeSockets: 16,
  timeout: 60000,
  freeSocketTimeout: 30000
});

const url = 'https://p16-sg.tiktokcdn.com/obj/tos-alisg-avt-0068/436c00f4b031ffaf8d8baa3089130d67';

async function run() {
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'Referer': 'https://play.xpass.top/'
  };

  console.log('Fetching with exact server headers...');
  const t1 = Date.now();
  try {
    const r2 = await fetch(url, { headers, agent });
    console.log('Status:', r2.status, 'Time:', Date.now() - t1, 'ms');
  } catch (e) {
    console.error('Error:', e.message);
  }
}

run();
