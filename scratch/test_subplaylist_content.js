import fetch from 'node-fetch';

const playlistUrl = "https://tik.1x2.space/playlist/eH5EQ93H_iyR3Yp4pRvFCj_kooIzoiaEtYLfjyxmUoFT_9Ak--BmcW8OB6u44P-RggiKqHM6qG-n7uYoSkUdoP2k_NXFW621ZlqZeWVbPklrkqw6XE3aUYjzjVbk/index-f2-v1-a1.m3u8?v=";

async function run() {
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'Referer': 'https://play.xpass.top/',
    'Origin': 'https://play.xpass.top'
  };

  try {
    const playRes = await fetch(playlistUrl, { headers });
    const text = await playRes.text();
    console.log('Sub-playlist content (first 500 chars):');
    console.log(text.substring(0, 500));

    const lines = text.split('\n');
    let firstSeg = '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        firstSeg = new URL(trimmed, playlistUrl).toString();
        break;
      }
    }

    if (firstSeg) {
      console.log('\nFetching first segment:', firstSeg);
      const segRes = await fetch(firstSeg, { headers });
      console.log('Segment Status:', segRes.status);
      console.log('Segment Headers:', segRes.headers.raw());
      const buf = await segRes.buffer();
      console.log('Segment Length:', buf.length);
      console.log('Segment First 20 bytes (hex):', buf.slice(0, 20).toString('hex'));
      console.log('Segment First 20 bytes (string):', buf.slice(0, 20).toString('ascii'));
    }
  } catch (e) {
    console.error(e);
  }
}

run();
