import jwt from 'jsonwebtoken';
import { execFileSync } from 'child_process';

const JWT_SECRET = 'jflix-secret-key';
const token = jwt.sign({ id: 1, email: 'test@jfilms.net' }, JWT_SECRET);

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

async function test() {
  const tmdbId = '27205'; // Inception
  const sourceUrl = `http://localhost:3002/api/source/movie/${tmdbId}`;
  
  console.log('Resolving stream URL...');
  const res = await fetch(sourceUrl, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'User-Agent': UA
    }
  });
  const data = await res.json();
  if (!data.success || !data.data || !data.data.file) {
    console.error('Failed to resolve stream URL:', data);
    return;
  }

  const fileUrl = data.data.file;
  console.log('Resolved URL:', fileUrl);

  console.log('\n--- Testing with Node fetch ---');
  try {
    const cdnRes = await fetch(fileUrl, {
      headers: {
        'User-Agent': UA,
        'Referer': 'https://flixtor.to/',
        'Origin': 'https://flixtor.to'
      }
    });
    console.log('Node fetch status:', cdnRes.status);
    const text = await cdnRes.text();
    console.log('Node fetch body (snippet):', text.substring(0, 100));
  } catch (e) {
    console.error('Node fetch error:', e.message);
  }

  console.log('\n--- Testing with curl (IPv4 force) ---');
  try {
    const args = [
      '-4',
      '-s',
      '-D', '-',
      '-H', `User-Agent: ${UA}`,
      '-H', 'Referer: https://flixtor.to/',
      '-H', 'Origin: https://flixtor.to',
      fileUrl
    ];
    const curlOut = execFileSync('curl', args, { encoding: 'utf8' });
    console.log('Curl output snippet:\n', curlOut.substring(0, 300));
  } catch (e) {
    console.error('Curl error:', e.message);
  }
}

test();
