import fetch from 'node-fetch';

async function testResolution() {
  const id = '1667198';
  const xpassEmbedUrl = `https://play.xpass.top/e/movie/${id}`;
  
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'Referer': 'https://vidgod.net/'
  };

  const backups = [
    {
      "id": "vxr_movie_1667198",
      "name": "VXR 1",
      "url": "/vxr/movie/1667198/playlist.json",
      "dl": false
    },
    {
      "id": "vrk_movie_1667198",
      "name": "VRK 1",
      "url": "/vrk/movie/1667198/playlist.json",
      "dl": false
    }
  ];

  for (const backup of backups) {
    const playlistUrl = `https://play.xpass.top${backup.url}`;
    console.log(`\nFetching backup ${backup.name} from: ${playlistUrl}`);
    try {
      const playRes = await fetch(playlistUrl, {
        headers: { ...headers, 'Referer': xpassEmbedUrl },
        timeout: 5000
      });
      console.log(`Status for ${backup.name}:`, playRes.status);
      if (playRes.ok) {
        const data = await playRes.json();
        console.log(`Data for ${backup.name}:`, JSON.stringify(data, null, 2));
      } else {
        const text = await playRes.text();
        console.log(`Error body for ${backup.name}:`, text);
      }
    } catch (err) {
      console.error(`Error fetching backup ${backup.name}:`, err.message);
    }
  }
}

testResolution().catch(err => console.error(err));
