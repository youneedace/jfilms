// The GET on script ID triggers an operation - poll it to get the actual script
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const apiKey = fs.readFileSync(path.join(__dirname, '..', 'roblox-key.txt'), 'utf8').trim();
const universeId = "10289169762";
const placeId = "114253008225009";
const mainGameId = "154b3d37-96e6-fd98-0a37-890d000009df";
const leaderstatsId = "154b3d37-96e6-fd98-0a37-890d000009dc";

async function get(url) {
  const r = await fetch(url, { headers: { "x-api-key": apiKey } });
  return r.json();
}

async function pollOp(opPath) {
  const url = `https://apis.roblox.com/cloud/v2/${opPath}`;
  for (let i = 0; i < 30; i++) {
    const d = await get(url);
    if (d.done) return d;
    await new Promise(r => setTimeout(r, 1000));
  }
  throw new Error("Timed out");
}

async function readScript(instanceId, name) {
  console.log(`\nReading ${name} (${instanceId})...`);
  const op = await get(`https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances/${instanceId}`);
  console.log("  Initial response:", JSON.stringify(op).slice(0, 150));
  
  if (op.path) {
    const result = await pollOp(op.path);
    const src = result.response?.engineInstance?.Details?.Script?.Source || "";
    console.log(`  Source length: ${src.length}`);
    console.log(`  First 100 chars: ${src.slice(0, 100)}`);
    return src;
  }
  return "";
}

// Read current script from Roblox
const currentSource = await readScript(mainGameId, "MainGame");
const localSource = fs.readFileSync(path.join(__dirname, 'temp_maingame.lua'), 'utf8');
console.log(`\nLocal file length: ${localSource.length}`);
console.log(`Match: ${currentSource === localSource ? "✅ MATCH" : "❌ MISMATCH"}`);
