async function test() {
  const cdnUrl = "https://tik.1x2.space/playlist/LisSGNXE-HSRj9grphvFXjy3ooNgoHSE5I3R2Xw8U4cGrtor--BmcW8OB6u44P-RggiKqHM6qG-n7uwkSxEd9f75-dWSD63pOlXKfk-Y_b-DIGxV2xgIFVyuGW0/master.m3u8";
  const proxyUrl = `http://localhost:3002/api/proxy-hls?url=${encodeURIComponent(cdnUrl)}`;

  console.log(`Querying proxy-hls for Vidgod stream: ${proxyUrl}`);
  try {
    const res = await fetch(proxyUrl);
    console.log('Status:', res.status);
    const text = await res.text();
    console.log('Snippet of playlist response:\n', text.substring(0, 500));
  } catch (e) {
    console.error('Error:', e.message);
  }
}

test();
