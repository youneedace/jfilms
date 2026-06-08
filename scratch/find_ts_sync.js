import fetch from 'node-fetch';

const url = "https://p16-sg.tiktokcdn.com/obj/tos-alisg-avt-0068/90b8ed3ec0724fb2d9935a0882621aed";

async function run() {
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'Referer': 'https://play.xpass.top/',
    'Origin': 'https://play.xpass.top'
  };

  try {
    const res = await fetch(url, { headers });
    const buf = await res.buffer();
    console.log('Buffer size:', buf.length);

    // Let's search for MPEG-TS sync pattern:
    // A sync byte 0x47 that repeats every 188 bytes.
    let found = false;
    for (let i = 0; i < buf.length - 188 * 5; i++) {
      if (buf[i] === 0x47 && 
          buf[i + 188] === 0x47 && 
          buf[i + 188 * 2] === 0x47 && 
          buf[i + 188 * 3] === 0x47 &&
          buf[i + 188 * 4] === 0x47) {
        console.log(`Sync pattern found at index: ${i} (0x${i.toString(16)})`);
        found = true;
        
        // Check if there's any other header info
        console.log('Data around sync byte (hex):', buf.slice(i, i + 40).toString('hex'));
        
        // Let's verify the slice from this index to the end
        const sliced = buf.slice(i);
        console.log(`Sliced buffer size: ${sliced.length} bytes`);
        break;
      }
    }
    if (!found) {
      console.log('MPEG-TS sync pattern NOT found in the buffer.');
    }
  } catch (e) {
    console.error(e);
  }
}

run();
