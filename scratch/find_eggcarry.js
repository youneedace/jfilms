import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const apiKey = fs.readFileSync(path.join(__dirname, '..', 'roblox-key.txt'), 'utf8').trim();
const universeId = "10289169762";
const placeId = "114253008225009";

async function listChildren(id, name="root") {
  const url = `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances/${id}/children?maxPageSize=100`;
  const res = await fetch(url, { headers: { 'x-api-key': apiKey } });
  const data = await res.json();
  if (!data.instances) { console.log("No instances at", name, JSON.stringify(data).slice(0,200)); return; }
  for (const inst of data.instances) {
    const n = inst.engineInstance?.Name || "?";
    const cls = inst.engineInstance?.Details?.className || inst.engineInstance?.className || "?";
    console.log(`  [${cls}] ${n}  id=${inst.path?.split('/').pop()}`);
    if (n === "EggCarryController" || n === "StarterGui" || n === "StarterPlayer" || n === "StarterPlayerScripts") {
      console.log("  ^^^ FOUND:", n, inst.path);
    }
  }
  return data.instances;
}

// Start from root
const rootUrl = `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances?maxPageSize=100`;
const rootRes = await fetch(rootUrl, { headers: { 'x-api-key': apiKey } });
const rootData = await rootRes.json();
console.log("=== Root instances ===");
const rootInsts = rootData.instances || [];
for (const inst of rootInsts) {
  const n = inst.engineInstance?.Name || "?";
  const cls = inst.engineInstance?.Details?.className || "?";
  const id = inst.path?.split('/').pop();
  console.log(`[${cls}] ${n}  id=${id}`);
}
