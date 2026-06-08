import 'dotenv/config';
import fs from 'fs';
import { execFile } from 'child_process';

const url = "https://zp15.xcdn.to/m/6113597002a85b62/master.m3u8?ak=bde81646bbe6221d4a229480f4db9250&vp=1&ex=1780749866&tk=3ab511571d";

function getFlixtorCookie() {
  try {
    const data = JSON.parse(fs.readFileSync('./cookies.json', 'utf8'));
    return data.cookieString || '';
  } catch (e) {
    return '';
  }
}

function curlFetch(url, extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const cookie = getFlixtorCookie();
    const HEADERS_BASE = {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      'Accept': 'application/json, text/javascript, */*; q=0.01',
      'Accept-Language': 'en-US,en;q=0.9',
      'X-Requested-With': 'XMLHttpRequest',
      'Origin': 'https://flixtor.to',
      'Referer': 'https://flixtor.to/',
    };
    const allHeaders = { ...HEADERS_BASE, Cookie: cookie, ...extraHeaders };
    const args = ['-4', '-s', '-L', '--compressed', '--max-time', '15'];
    for (const [k, v] of Object.entries(allHeaders)) {
      args.push('-H', `${k}: ${v}`);
    }
    args.push(url);
    execFile('curl', args, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }, (e, stdout, stderr) => {
      if (e) {
        reject(e);
      } else {
        resolve(stdout);
      }
    });
  });
}

async function run() {
  try {
    const masterText = await curlFetch(url, { 'Referer': 'https://flixtor.to/', 'Origin': 'https://flixtor.to' });
    console.log('Type of masterText:', typeof masterText);
    console.log('Length of masterText:', masterText.length);
    console.log('JSON stringified masterText:', JSON.stringify(masterText));
    console.log('Falsy check:', !masterText);
  } catch (e) {
    console.error('Error in run:', e);
  }
}

run();
