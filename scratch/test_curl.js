import 'dotenv/config';
import { execFile } from 'child_process';
import fs from 'fs';

const url = "https://zp15.xcdn.to/m/6113597002a85b62/master.m3u8?ak=bde81646bbe6221d4a229480f4db9250&vp=1&ex=1780749866&tk=3ab511571d";

function getFlixtorCookie() {
  try {
    const data = JSON.parse(fs.readFileSync('./cookies.json', 'utf8'));
    return data.cookieString || '';
  } catch (e) {
    return '';
  }
}

const cookie = getFlixtorCookie();
const allHeaders = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/javascript, */*; q=0.01',
  'Accept-Language': 'en-US,en;q=0.9',
  'X-Requested-With': 'XMLHttpRequest',
  'Origin': 'https://flixtor.to',
  'Referer': 'https://flixtor.to/',
  'Cookie': cookie,
  'Origin': 'https://flixtor.to'
};

const args = ['-4', '-i', '-s', '-L', '--compressed', '--max-time', '15'];
for (const [k, v] of Object.entries(allHeaders)) {
  args.push('-H', `${k}: ${v}`);
}
args.push(url);

execFile('curl', args, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }, (e, stdout, stderr) => {
  if (e) {
    console.error('Error:', e);
  } else {
    console.log('STDOUT:');
    console.log(stdout);
    console.log('STDERR:', stderr);
  }
});
