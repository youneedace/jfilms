import https from 'https';
import fetch from 'node-fetch';

const cdnUrl = "https://ac6.xcdn.to/m/8a76c42b04937139/master.m3u8?ak=b7b245a8b19fa831acd490c58ce6b78b&vp=1&ex=1780621146&tk=8c958af3a37381ba8907bd772f858368";

// Chrome ciphers to pass TLS fingerprinting
const chromeAgent = new https.Agent({
  ciphers: [
    'TLS_AES_128_GCM_SHA256',
    'TLS_AES_256_GCM_SHA384',
    'TLS_CHACHA20_POLY1305_SHA256',
    'ECDHE-ECDSA-AES128-GCM-SHA256',
    'ECDHE-RSA-AES128-GCM-SHA256',
    'ECDHE-ECDSA-AES256-GCM-SHA384',
    'ECDHE-RSA-AES256-GCM-SHA384',
    'ECDHE-ECDSA-CHACHA20-POLY1305',
    'ECDHE-RSA-CHACHA20-POLY1305',
  ].join(':'),
  honorCipherOrder: false,
  minVersion: 'TLSv1.2',
  keepAlive: true
});

async function test() {
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Referer': 'https://flixtor.to/',
    'Origin': 'https://flixtor.to'
  };

  console.log('--- Fetching CDN with Standard Node Agent ---');
  try {
    const res = await fetch(cdnUrl, { headers });
    console.log('Standard Node Agent Status:', res.status);
  } catch (err) {
    console.log('Standard Node Agent Error:', err.message);
  }

  console.log('\n--- Fetching CDN with Chrome-like TLS Agent ---');
  try {
    const res = await fetch(cdnUrl, { headers, agent: chromeAgent });
    console.log('Chrome Agent Status:', res.status);
    if (res.ok) {
      const text = await res.text();
      console.log('First 200 chars of playlist:\n', text.substring(0, 200));
    }
  } catch (err) {
    console.log('Chrome Agent Error:', err.message);
  }
}

test();
