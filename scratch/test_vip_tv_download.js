import jwt from 'jsonwebtoken';
import fetch from 'node-fetch';

const JWT_SECRET = 'jflix-secret-key';
const VM_IP = '34.30.11.2';
const TMDB_ID = '1399'; // Breaking Bad
const SEASON = 1;
const EPISODE = 1;

async function testDownload() {
  try {
    const token = jwt.sign({ id: 58, email: 'nizakatya6@gmail.com' }, JWT_SECRET);
    
    const downloadUrl = `http://${VM_IP}/api/download/tv/${TMDB_ID}?season=${SEASON}&episode=${EPISODE}&token=${token}&json=true`;
    console.log(`Sending TV download request to: ${downloadUrl}`);

    const poll = async () => {
      const res = await fetch(downloadUrl, { timeout: 30000 });
      if (!res.ok) {
        throw new Error(`HTTP error ${res.status}`);
      }
      const data = await res.json();
      console.log(`Poll Result:`, JSON.stringify(data));
      if (data.success) {
        if (data.type === 'processing') {
          console.log(`Compilation in progress: ${data.progress}%`);
          setTimeout(poll, 5000);
        } else if (data.type === 'ready') {
          console.log(`Compilation complete! Direct download URL: http://${VM_IP}${data.url}`);
        }
      } else {
        console.error(`Error: ${data.error}`);
      }
    };

    await poll();
  } catch (error) {
    console.error('Test failed:', error);
  }
}

testDownload();
