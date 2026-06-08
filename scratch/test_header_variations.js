import jwt from 'jsonwebtoken';

const JWT_SECRET = 'jflix-secret-key';
const token = jwt.sign({ id: 1, email: 'test@jfilms.net' }, JWT_SECRET);

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const variations = [
  {
    name: 'Only User-Agent and Referer (with trailing slash)',
    headers: {
      'User-Agent': UA,
      'Referer': 'https://flixtor.to/'
    }
  },
  {
    name: 'User-Agent and Referer (no trailing slash)',
    headers: {
      'User-Agent': UA,
      'Referer': 'https://flixtor.to'
    }
  },
  {
    name: 'User-Agent, Referer, and Origin',
    headers: {
      'User-Agent': UA,
      'Referer': 'https://flixtor.to/',
      'Origin': 'https://flixtor.to'
    }
  },
  {
    name: 'Browser Headers (with Sec-Fetch Mode)',
    headers: {
      'User-Agent': UA,
      'Referer': 'https://flixtor.to/',
      'Origin': 'https://flixtor.to',
      'Accept': '*/*',
      'Accept-Language': 'en-US,en;q=0.9',
      'Sec-Fetch-Dest': 'empty',
      'Sec-Fetch-Mode': 'cors',
      'Sec-Fetch-Site': 'cross-site'
    }
  },
  {
    name: 'Minimal - Only Referer',
    headers: {
      'Referer': 'https://flixtor.to/'
    }
  },
  {
    name: 'Browser Headers with Client Hints',
    headers: {
      'User-Agent': UA,
      'Referer': 'https://flixtor.to/',
      'Origin': 'https://flixtor.to',
      'sec-ch-ua': '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
      'sec-ch-ua-mobile': '?0',
      'sec-ch-ua-platform': '"macOS"'
    }
  },
  {
    name: 'Watch Movie URL Referer (with slug)',
    headers: {
      'User-Agent': UA,
      'Referer': 'https://flixtor.to/watch/movie/27205/any-slug',
      'Origin': 'https://flixtor.to'
    }
  },
  {
    name: 'Watch Movie URL Referer (no slug)',
    headers: {
      'User-Agent': UA,
      'Referer': 'https://flixtor.to/watch/movie/27205',
      'Origin': 'https://flixtor.to'
    }
  },
  {
    name: 'With Cookies from cookies.json',
    headers: {
      'User-Agent': UA,
      'Referer': 'https://flixtor.to/watch/movie/27205',
      'Origin': 'https://flixtor.to',
      'Cookie': '_clrnc=20fa7807dbf5ce76e1646b17bcd7aa23; cf_clearance=siTWI9F4LHe93ievhP9kaRH2PHCXdKk6mOJb1nPV1_Q-1780357773-1.2.1.1-eMlVz9vcIWwudMelAdyuMfrQyLaEambh5DXXA1iD7Qsv4q5HjHdXs6EivAskqxehtxx4stMaXl4GvP7gYkQG1A8OxBGQY0rQTkon9A4GBglo2wDrhK3rgkHQQoXlNKlCCqlQPwVVwez9fEJPd_ngtnTrH1qy4AdcsNdpI.ThuCx9zXJmT5yXMLvzokgHDRSW9jJpW8ReVe6bWsCoB0HNIe2_aVK8rN05wr..p5FAkR6jaK2YGrJdCk4GrzBJ.Fmx.BeNNqiK6Mf9vfgihLOUai.YQTnN0YOMcrdGUMgUaOC4Gi3MoyjgNW7SPaxqO7uSzpHP8k0VSSDbry28EmBKtg; vipLogin=jLqBEqUuZbvv%3AZ1dnQVVMdWlyQnhLQ0N4TCtoN1lPMGVLUXR5YjV4S0E5YjExZkdFVCt5R3Q%3D'
    }
  }
];

async function test() {
  const tmdbId = '27205'; // Inception
  const sourceUrl = `http://localhost:3002/api/source/movie/${tmdbId}`;
  
  console.log('Resolving stream URL...');
  const res = await fetch(sourceUrl, { headers: { 'Authorization': `Bearer ${token}` } });
  const data = await res.json();
  if (!data.success || !data.data || !data.data.file) {
    console.error('Failed to resolve stream URL:', data);
    return;
  }

  const fileUrl = data.data.file;
  console.log('Resolved URL:', fileUrl);

  for (const v of variations) {
    console.log(`\nTesting: ${v.name}`);
    try {
      const cdnRes = await fetch(fileUrl, { headers: v.headers });
      console.log('Status:', cdnRes.status);
      if (cdnRes.ok) {
        const text = await cdnRes.text();
        console.log('Success! First line of manifest:', text.split('\n')[0]);
      } else {
        const text = await cdnRes.text();
        console.log('Failed:', text.substring(0, 100));
      }
    } catch (e) {
      console.error('Error:', e.message);
    }
  }
}

test();
