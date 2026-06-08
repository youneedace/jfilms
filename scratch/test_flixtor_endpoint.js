import jwt from 'jsonwebtoken';

const JWT_SECRET = 'jflix-secret-key';
const token = jwt.sign({ id: 58, email: 'nizakatya6@gmail.com' }, JWT_SECRET);

async function test() {
  const tmdbId = '27205'; // Inception
  const sourceUrl = `http://localhost:3002/api/source/movie/${tmdbId}`;
  
  console.log('--- Step 1: Resolving movie stream source ---');
  console.log('GET', sourceUrl);
  try {
    const res = await fetch(sourceUrl, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    const data = await res.json();
    console.log('Response status:', res.status);
    console.log('Response data:', JSON.stringify(data, null, 2));

    if (!data.success || !data.data || !data.data.file) {
      console.error('Failed to get movie file source!');
      return;
    }

    const fileUrl = data.data.file;
    console.log('\nResolved Stream File URL:', fileUrl);

    console.log('\n--- Step 2: Testing proxy-hls for master playlist ---');
    // The player will proxy this playlist URL
    const proxyPlaylistUrl = `http://localhost:3002/api/proxy-hls?url=${encodeURIComponent(fileUrl)}`;
    console.log('GET', proxyPlaylistUrl);
    
    const playRes = await fetch(proxyPlaylistUrl);
    console.log('Playlist Response status:', playRes.status);
    const playlistText = await playRes.text();
    console.log('Playlist playlist snippet:\n', playlistText.split('\n').slice(0, 15).join('\n'));

    // Find a stream/segment URL inside the playlist
    const lines = playlistText.split('\n');
    let subPlaylistUrl = null;
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        subPlaylistUrl = trimmed;
        break;
      } else if (trimmed.includes('URI=')) {
        const match = trimmed.match(/URI="([^"]+)"/);
        if (match) {
          subPlaylistUrl = match[1];
          break;
        }
      }
    }

    if (!subPlaylistUrl) {
      console.log('No child playlist/segment URL found in master playlist.');
      return;
    }

    console.log('\n--- Step 3: Fetching child playlist / segment ---');
    // If it starts with /api/proxy-hls, we construct the full URL
    const targetUrl = subPlaylistUrl.startsWith('/') ? `http://localhost:3002${subPlaylistUrl}` : subPlaylistUrl;
    console.log('GET', targetUrl);
    const subRes = await fetch(targetUrl);
    console.log('Sub-resource Response status:', subRes.status);
    const subText = await subRes.text();
    console.log('Sub-resource snippet:\n', subText.substring(0, 500));

    // Try a direct segment if possible
    const subLines = subText.split('\n');
    let segmentUrl = null;
    for (const line of subLines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        segmentUrl = trimmed;
        break;
      }
    }

    if (segmentUrl) {
      console.log('\n--- Step 4: Fetching segment file ---');
      const finalSegUrl = segmentUrl.startsWith('/') ? `http://localhost:3002${segmentUrl}` : segmentUrl;
      console.log('GET', finalSegUrl);
      const segRes = await fetch(finalSegUrl);
      console.log('Segment file Response status:', segRes.status);
      if (segRes.ok) {
        console.log('Segment loaded successfully!');
      } else {
        console.error('Segment load failed!');
      }
    }

  } catch (e) {
    console.error('Test error:', e);
  }
}

test();
