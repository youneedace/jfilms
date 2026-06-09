import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const apiKey = fs.readFileSync(path.join(__dirname, '..', 'roblox-key.txt'), 'utf8').trim();
const universeId = "10289169762";
const placeId = "114253008225009";

async function tryUrl(url) {
  const r = await fetch(url, { headers: { "x-api-key": apiKey } });
  const t = await r.text();
  return { status: r.status, body: t.slice(0, 400) };
}

// Try getting a specific known script instance
const knownId = "154b3d37-96e6-fd98-0a37-890d000009df";
const r1 = await tryUrl(`https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances/${knownId}`);
console.log("Known script ID GET:", r1.status, r1.body);

// Try listing all instances with the 'type' filter
const r2 = await tryUrl(`https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances?type=Script&pageSize=50`);
console.log("\nListing Scripts:", r2.status, r2.body);

// Try the place publish API
const r3 = await tryUrl(`https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}:publish`);
console.log("\nPublish endpoint:", r3.status, r3.body);
