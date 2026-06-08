import fetch from 'node-fetch';

const TMDB_API_KEY = '2dca580c2a14b55200e784d157207b4d';
const TMDB_BASE = 'https://api.themoviedb.org/3';

async function run() {
  const query = 'The Last Act';
  console.log(`Searching TMDB for: "${query}"`);
  
  const searchUrl = `${TMDB_BASE}/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(query)}`;
  const res = await fetch(searchUrl);
  if (!res.ok) {
    console.error('Search failed:', res.status);
    return;
  }
  
  const data = await res.json();
  console.log(`Found ${data.results?.length || 0} movie results.`);
  
  for (const item of (data.results || [])) {
    console.log(`\n- Title: ${item.title}`);
    console.log(`  ID: ${item.id}`);
    console.log(`  Release Date: ${item.release_date}`);
    console.log(`  Overview: ${item.overview}`);
  }
}

run().catch(err => console.error(err));
