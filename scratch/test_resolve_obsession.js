import jwt from 'jsonwebtoken';

const JWT_SECRET = 'jflix-secret-key';
const token = jwt.sign({ id: 1, email: 'test@jfilms.net' }, JWT_SECRET);

async function test() {
  const tmdbId = '1339713'; // Obsession
  const url = `https://vidgod.net/movie/${tmdbId}`;
  const resolveUrl = `http://localhost:3002/api/resolve-stream?url=${encodeURIComponent(url)}`;

  console.log(`Querying resolve-stream for Obsession: ${resolveUrl}`);
  try {
    const res = await fetch(resolveUrl, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    console.log('Status:', res.status);
    const data = await res.json();
    console.log('Response data:', JSON.stringify(data, null, 2));
  } catch (e) {
    console.error('Error:', e.message);
  }
}

test();
