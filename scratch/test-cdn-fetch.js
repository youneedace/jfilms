import fs from 'fs';
import path from 'path';
import fetch from 'node-fetch';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const url = "https://zp7.xcdn.to/m/0da8fb143685cb43/master.m3u8?ak=f96427717300a9448832b2e980ba68ee&vp=1&ex=1780621835&tk=cce884b6ee26052ee187f9af8e5e1043";

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Referer': 'https://flixtor.to/',
  'Origin': 'https://flixtor.to'
};

async function run() {
  console.log("Testing with node-fetch (NO cookies)...");
  try {
    const res = await fetch(url, { headers: HEADERS });
    console.log("node-fetch Status:", res.status);
    const text = await res.text();
    console.log("node-fetch Response length:", text.length);
    console.log("node-fetch Response preview:", text.substring(0, 200));
  } catch (err) {
    console.error("node-fetch Error:", err.message);
  }

  console.log("\nTesting with curl (NO cookies)...");
  try {
    const args = ['-4', '-s', '-L', '--compressed'];
    for (const [k, v] of Object.entries(HEADERS)) {
      args.push('-H', `${k}: ${v}`);
    }
    args.push(url);
    const result = execFileSync('curl', args, { encoding: 'utf8' });
    console.log("curl Response length:", result.length);
    console.log("curl Response preview:", result.substring(0, 200));
  } catch (err) {
    console.error("curl Error:", err.message);
  }
}

run();
