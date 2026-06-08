import fetch from 'node-fetch';
import jwt from 'jsonwebtoken';

const JWT_SECRET = 'jflix-secret-key';
const token = jwt.sign({ id: 1, email: 'test@jfilms.net' }, JWT_SECRET);

async function testSource(url) {
  console.log(`\nGETting: ${url}`);
  try {
    const res = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    console.log(`Status: ${res.status}`);
    const data = await res.json();
    console.log(`Success: ${data.success}`);
    if (data.data) {
      console.log(`Default file: ${data.data.file}`);
      console.log(`Is Embed: ${data.data.embed}`);
      console.log(`Servers count: ${data.data.servers.length}`);
      console.log('Servers list:', JSON.stringify(data.data.servers, null, 2));
    } else {
      console.log('No data object in response:', data);
    }
  } catch (err) {
    console.error('Error fetching source:', err.message);
  }
}

async function run() {
  // Test 1: Inception (Movie, TMDB ID 27205)
  await testSource('http://localhost:3002/api/source/movie/27205');

  // Test 2: Obsession (Movie, TMDB ID 1339713)
  await testSource('http://localhost:3002/api/source/movie/1339713');
}

run();
