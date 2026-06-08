import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const universeId = "10289169762";
const placeId = "114253008225009";

async function run() {
  const filePath = path.join(__dirname, '..', 'roblox-key.txt');
  console.log("Reading key from:", filePath);
  let apiKey = fs.readFileSync(filePath, 'utf8').trim();
  
  console.log("Key length:", apiKey.length);
  
  console.log(`Testing with Universe ID: ${universeId}, Place ID: ${placeId}`);
  const instancesUrl = `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances/root:listChildren`;
  try {
    const res = await fetch(instancesUrl, {
      headers: {
        "x-api-key": apiKey
      }
    });
    console.log(`Status code: ${res.status}`);
    const data = await res.json();
    console.log("Response data:", JSON.stringify(data, null, 2));
  } catch (err) {
    console.error("Fetch failed:", err);
  }
}

run();
