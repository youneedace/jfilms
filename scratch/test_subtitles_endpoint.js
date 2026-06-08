import fetch from 'node-fetch';

async function testEndpoint(url) {
  console.log(`\nGETting: ${url}`);
  try {
    const res = await fetch(url);
    console.log(`Status: ${res.status}`);
    const data = await res.json();
    console.log(`Success: ${data.success}`);
    if (data.subtitles) {
      console.log(`Subtitles returned count: ${data.subtitles.length}`);
      if (data.subtitles.length > 0) {
        console.log('Sample subtitles (first 5):');
        console.log(data.subtitles.slice(0, 5));
      }
    } else {
      console.log('No subtitles array in response:', data);
    }
  } catch (err) {
    console.error('Error fetching endpoint:', err.message);
  }
}

async function run() {
  // Test 1: Inception (Movie, TMDB ID 27205)
  await testEndpoint('http://localhost:3002/api/subtitles/movie/27205');

  // Test 2: Obsession (Movie, TMDB ID 1339713)
  await testEndpoint('http://localhost:3002/api/subtitles/movie/1339713');

  // Test 3: Breaking Bad (TV, TMDB ID 1399, Season 1 Episode 1)
  await testEndpoint('http://localhost:3002/api/subtitles/tv/1399?season=1&episode=1');
}

run();
