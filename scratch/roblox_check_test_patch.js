import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const apiKeyPath = path.join(__dirname, '..', 'roblox-key.txt');
const apiKey = fs.readFileSync(apiKeyPath, 'utf8').trim();

async function makeRequest(url) {
  const res = await fetch(url, {
    headers: {
      "x-api-key": apiKey
    }
  });
  console.log(`URL: ${url}`);
  console.log(`HTTP Status: ${res.status}`);
  const data = await res.json();
  console.log(`Response:`, JSON.stringify(data, null, 2));
}

async function run() {
  const op1 = "universes/10289169762/places/114253008225009/instances/154b3d37-96e6-fd98-0a37-890d000009dc/operations/3f3535e8-d570-4326-b985-9380c98bbb89";
  const op2 = "universes/10289169762/places/114253008225009/instances/154b3d37-96e6-fd98-0a37-890d000009dc/operations/35eacab4-b921-4275-b234-59e5e51b2e38";
  
  console.log("Checking Operation 1 (No updateMask)...");
  await makeRequest(`https://apis.roblox.com/cloud/v2/${op1}`);
  
  console.log("\nChecking Operation 2 (With updateMask)...");
  await makeRequest(`https://apis.roblox.com/cloud/v2/${op2}`);
}

run();
