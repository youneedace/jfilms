import fetch from 'node-fetch';

const TMDB_API_KEY = '2dca580c2a14b55200e784d157207b4d';
const TMDB_BASE = 'https://api.themoviedb.org/3';

async function run() {
  const query = 'The Amazing Digital Circus';
  console.log(`Searching TMDB TV for: "${query}"`);
  
  const searchUrl = `${TMDB_BASE}/search/tv?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(query)}`;
  const res = await fetch(searchUrl);
  const data = await res.json();
  
  if (!data.results || data.results.length === 0) {
    console.log('No TV results found.');
    return;
  }
  
  const show = data.results[0];
  console.log(`\nFound Show: ${show.name} (ID: ${show.id})`);
  
  // Get show details including seasons
  const detailUrl = `${TMDB_BASE}/tv/${show.id}?api_key=${TMDB_API_KEY}`;
  const detailRes = await fetch(detailUrl);
  const detail = await detailRes.json();
  
  console.log(`Seasons count: ${detail.number_of_seasons}`);
  console.log(`Episodes count: ${detail.number_of_episodes}`);
  
  for (const season of detail.seasons) {
    console.log(`\nSeason ${season.season_number}: ${season.name} (${season.episode_count} episodes)`);
    // Get details for this season
    const seasonUrl = `${TMDB_BASE}/tv/${show.id}/season/${season.season_number}?api_key=${TMDB_API_KEY}`;
    const seasonRes = await fetch(seasonUrl);
    const seasonDetail = await seasonRes.json();
    for (const ep of seasonDetail.episodes || []) {
      console.log(`- Ep ${ep.episode_number}: ${ep.name} (Aired: ${ep.air_date})`);
    }
  }
}

run().catch(err => console.error(err));
