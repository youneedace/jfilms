import fetch from 'node-fetch';

async function testVidgod() {
  const url = 'https://vidgod.net/movie/1667198';
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
  };

  console.log('Fetching vidgod URL:', url);
  try {
    const res = await fetch(url, { headers, timeout: 10000 });
    const html = await res.text();
    
    // Find all occurrences of links/URLs/scripts
    console.log('HTML Length:', html.length);
    console.log('Any scripts?');
    const scripts = html.match(/<script[\s\S]*?<\/script>/gi) || [];
    console.log(`Found ${scripts.length} script tags.`);
    for (let i = 0; i < scripts.length; i++) {
      console.log(`Script ${i}:`, scripts[i].substring(0, 300));
    }
    
    // Let's check if the ID 1667198 is present in the HTML
    console.log('Is 1667198 in HTML?', html.includes('1667198'));
  } catch (err) {
    console.error('Error:', err.message);
  }
}

testVidgod().catch(err => console.error(err));
