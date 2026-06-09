// Find ALL scripts - try listing all instances
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const universeId = "10289169762";
const placeId = "114253008225009";
const apiKey = fs.readFileSync(path.join(__dirname, '..', 'roblox-key.txt'), 'utf8').trim();

async function get(url) {
  const res = await fetch(url, { headers: { "x-api-key": apiKey } });
  const text = await res.text();
  console.log(`GET ${url.split('instances')[1] || url} -> status ${res.status}`);
  try { return JSON.parse(text); } catch { return { raw: text.slice(0, 200) }; }
}

// Try root listing
const root = await get(`https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances`);
console.log("Root result:", JSON.stringify(root).slice(0, 500));

// Try ServerScriptService directly with known ID
const sss = await get(`https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances?parent=154b3d37-96e6-fd98-0a37-890d000009df`);
console.log("\nChildren of mainGameScriptId:", JSON.stringify(sss).slice(0, 500));
