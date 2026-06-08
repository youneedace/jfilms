import fetch from 'node-fetch';

async function run() {
  const segmentUrl = "https://p16-sg.tiktokcdn.com/obj/tos-alisg-avt-0068/8091508f2334f69d7fc21c8e0e87b876";
  console.log("Fetching segment from TikTok CDN:", segmentUrl);
  
  const res = await fetch(segmentUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0',
      'Referer': 'https://play.xpass.top/'
    }
  });
  console.log("Segment fetch status:", res.status);
  if (res.ok) {
    const buffer = await res.buffer();
    console.log("Segment size:", buffer.length, "bytes");
  }
}

run().catch(err => console.error(err));
