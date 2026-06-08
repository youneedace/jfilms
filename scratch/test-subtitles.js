import fetch from 'node-fetch';

const id = '272'; // Inception
const xpassEmbedUrl = `https://play.xpass.top/e/movie/${id}`;
const headers = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  'Referer': 'https://vidgod.net/'
};

async function test() {
  try {
    const embedRes = await fetch(xpassEmbedUrl, { headers });
    if (!embedRes.ok) {
      console.log('Embed request failed:', embedRes.status);
      return;
    }
    const html = await embedRes.text();
    const backupsMatch = html.match(/var\s+backups\s*=\s*(\[.*?\])/);
    if (!backupsMatch) {
      console.log('No backups found in HTML');
      return;
    }
    const backups = JSON.parse(backupsMatch[1]);
    console.log('Found backups count:', backups.length);
    
    for (const backup of backups) {
      if (!backup.url) continue;
      const playlistUrl = backup.url.startsWith('http') 
        ? backup.url 
        : `https://play.xpass.top${backup.url}`;

      console.log('Fetching playlist:', playlistUrl);
      const playRes = await fetch(playlistUrl, {
        headers: { ...headers, 'Referer': xpassEmbedUrl }
      });
      if (playRes.ok) {
        const data = await playRes.json();
        console.log('Playlist response sample keys:', Object.keys(data));
        if (data.playlist && data.playlist[0]) {
          const item = data.playlist[0];
          console.log('Playlist item keys:', Object.keys(item));
          console.log('Sources found:', item.sources?.length);
          console.log('Tracks found:', item.tracks?.length);
          if (item.tracks) {
            console.log('Tracks sample:', item.tracks.slice(0, 3));
          }
        }
      } else {
        console.log('Playlist request failed:', playRes.status);
      }
    }
  } catch (err) {
    console.error('Error:', err);
  }
}

test();
