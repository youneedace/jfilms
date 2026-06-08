import jwt from 'jsonwebtoken';
import fetch from 'node-fetch';

const JWT_SECRET = 'jflix-secret-key';
const VM_IP = '34.30.11.2';
const TMDB_ID = '157336'; // Interstellar

async function testStreamProxy() {
  try {
    const token = jwt.sign({ id: 58, email: 'nizakatya6@gmail.com' }, JWT_SECRET);
    
    // Step 1: Get the local stream URL
    const infoUrl = `http://${VM_IP}/api/download/movie/${TMDB_ID}?token=${token}&json=true`;
    console.log(`Getting download info: ${infoUrl}`);
    const infoRes = await fetch(infoUrl);
    const infoData = await infoRes.json();
    console.log(`Info Result:`, JSON.stringify(infoData, null, 2));

    if (!infoData.success || !infoData.url) {
      console.error("Failed to get stream URL");
      return;
    }

    const streamUrl = `http://${VM_IP}${infoData.url}`;
    console.log(`\nTriggering same-origin proxy stream download: ${streamUrl}`);
    
    // Step 2: Request the stream URL (NO json=true) to check the response headers
    const streamRes = await fetch(streamUrl, {
      method: 'GET',
      headers: {
        // Simple range request header to simulate Safari/mobile
        'Range': 'bytes=0-100'
      }
    });

    console.log('\n--- STREAM PROXY RESPONSE HEADERS ---');
    console.log(`Status: ${streamRes.status}`);
    console.log(`Content-Length: ${streamRes.headers.get('content-length')}`);
    console.log(`Content-Type: ${streamRes.headers.get('content-type')}`);
    console.log(`Content-Disposition: ${streamRes.headers.get('content-disposition')}`);
    console.log(`Accept-Ranges: ${streamRes.headers.get('accept-ranges')}`);
    
    // Destroy response immediately to close connection
    streamRes.body.destroy();
  } catch (error) {
    console.error('Test failed:', error);
  }
}

testStreamProxy();
