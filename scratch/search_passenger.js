import fetch from 'node-fetch';

const TMDB_API_KEY = '2dca580c2a14b55200e784d157207b4d';
const TMDB_BASE = 'https://api.themoviedb.org/3';

async function run() {
  const url = `${TMDB_BASE}/search/movie?api_key=${TMDB_API_KEY}&query=Passenger`;
  const res = await fetch(url);
  const data = await res.json();
  const results = data.results || [];
  console.log(`Found ${results.length} results:`);
  results.slice(0, 10).forEach(r => {
    console.log(`ID: ${r.id} | Title: ${r.title} | Release Date: ${r.release_date} | Popularity: ${r.popularity}`);
  });
}

run().catch(console.error);
