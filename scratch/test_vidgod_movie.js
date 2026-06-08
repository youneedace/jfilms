import fetch from 'node-fetch';

async function testVidgod() {
  const url = 'https://vidgod.net/movie/1667198';
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
  };

  console.log('Fetching vidgod URL:', url);
  try {
    const res = await fetch(url, { headers, timeout: 10000 });
    console.log('Status:', res.status);
    const html = await res.text();
    console.log('HTML sample (first 1000 chars):');
    console.log(html.substring(0, 1000));
    
    // Check if it redirects or has iframe sources
    const iframeMatch = html.match(/iframe.*?src=["'](.*?)["']/i);
    if (iframeMatch) {
      console.log('Iframe src found:', iframeMatch[1]);
    } else {
      console.log('No iframe found.');
    }
  } catch (err) {
    console.error('Error fetching Vidgod:', err.message);
  }
}

testVidgod().catch(err => console.error(err));
