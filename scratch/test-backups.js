import fetch from 'node-fetch';

async function test() {
  const id = '45782'; // Sword Art Online
  const season = '1';
  const episode = '1';
  const xpassEmbedUrl = `https://play.xpass.top/e/tv/${id}/${season}/${episode}`;

  const headers = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'Referer': 'https://vidgod.net/'
  };

  try {
    console.log('Fetching XPass HTML...');
    const res = await fetch(xpassEmbedUrl, { headers });
    if (!res.ok) {
      console.log(`Failed to fetch HTML: ${res.statusText}`);
      return;
    }
    const html = await res.text();
    const backupsMatch = html.match(/var\s+backups\s*=\s*(\[.*?\])/);
    if (!backupsMatch) {
      console.log('No backups match found in HTML!');
      return;
    }
    const backups = JSON.parse(backupsMatch[1]);
    console.log(`Found ${backups.length} backups:`);
    for (const b of backups) {
      console.log(`- Name: ${b.name}, URL: ${b.url}`);
      if (b.url) {
        const playlistUrl = b.url.startsWith('http') ? b.url : `https://play.xpass.top${b.url}`;
        try {
          const playRes = await fetch(playlistUrl, {
            headers: { ...headers, 'Referer': xpassEmbedUrl }
          });
          if (playRes.ok) {
            const data = await playRes.json();
            console.log(`  Sources:`, data?.playlist?.[0]?.sources);
          } else {
            console.log(`  Failed to fetch backup playlist: ${playRes.statusText}`);
          }
        } catch (e) {
          console.log(`  Error fetching playlist:`, e.message);
        }
      }
    }
  } catch (e) {
    console.error('Error:', e);
  }
}

test();
