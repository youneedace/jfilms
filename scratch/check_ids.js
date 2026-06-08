import fetch from 'node-fetch';

const TMDB_API_KEY = '2dca580c2a14b55200e784d157207b4d';
const TMDB_BASE = 'https://api.themoviedb.org/3';

async function checkIds() {
  const ids = ['1083381', '1339713', '1368314'];
  for (const id of ids) {
    try {
      const url = `${TMDB_BASE}/movie/${id}?api_key=${TMDB_API_KEY}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        console.log(`ID: ${id} -> Title: ${data.title}`);
      } else {
        console.log(`ID: ${id} -> Status: ${res.status}`);
      }
    } catch (err) {
      console.error(err);
    }
  }
}

checkIds();
