import fs from 'fs';
import path from 'path';
import fetch from 'node-fetch';
import jwt from 'jsonwebtoken';
import { execFileSync, spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function run() {
  const TMDB_ID = "1339713"; // Obsession
  const JWT_SECRET = 'jflix-secret-key';
  const token = jwt.sign({ id: 1, email: 'test@jfilms.net' }, JWT_SECRET);
  
  const sourceApiUrl = `http://localhost:3002/api/source/movie/${TMDB_ID}`;
  const apiRes = await fetch(sourceApiUrl, {
    headers: { 
      Authorization: `Bearer ${token}`,
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
    }
  });
  const data = await apiRes.json();
  
  const flixtorServer = data.data.servers.find(s => s.name === 'Flixtor Premium');
  if (!flixtorServer) {
    console.error("Flixtor Premium stream not resolved.");
    return;
  }
  
  const resolvedUrlObj = new URL(flixtorServer.url, 'http://localhost:3002');
  const streamUrl = resolvedUrlObj.searchParams.get('url');
  
  console.log("Resolved Stream URL:", streamUrl);
  
  // Run verbose curl
  const args = [
    '-4',
    '-v',
    '-L',
    '--compressed',
    '-H', 'User-Agent: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    '-H', 'Referer: https://flixtor.to/',
    '-H', 'Origin: https://flixtor.to',
    streamUrl
  ];
  
  const runResult = spawnSync('curl', args, { encoding: 'utf8' });
  console.log("\n--- stderr ---");
  console.log(runResult.stderr);
  console.log("\n--- stdout ---");
  console.log("Response Body Length:", runResult.stdout.length);
  console.log("Response Body:", runResult.stdout);
}

run().catch(err => console.error(err));
