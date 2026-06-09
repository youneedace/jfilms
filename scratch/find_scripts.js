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
  return { status: res.status, data: JSON.parse(text) };
}

async function listChildren(parentId) {
  const url = parentId
    ? `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances?parent=${parentId}&pageSize=200`
    : `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances?pageSize=200`;
  const r = await get(url);
  if (r.status !== 200) {
    console.log(`  ERROR ${r.status}:`, JSON.stringify(r.data).slice(0, 200));
    return [];
  }
  return r.data.instances || [];
}

async function findScripts(parentId, parentName, depth) {
  if (depth > 4) return;
  const children = await listChildren(parentId);
  for (const inst of children) {
    const id = inst.engineInstance?.Id;
    const name = inst.engineInstance?.Name;
    const cls = inst.engineInstance?.Details?.ClassName;
    const src = inst.engineInstance?.Details?.Script?.Source;
    const pad = '  '.repeat(depth);
    if (cls === 'Script' || cls === 'LocalScript' || cls === 'ModuleScript') {
      console.log(`${pad}[${cls}] "${name}" id=${id} srcLen=${src?.length ?? 0}`);
    } else {
      console.log(`${pad}[${cls}] "${name}" id=${id}`);
      if (id) await findScripts(id, name, depth + 1);
    }
  }
}

// First try root
console.log("=== Root children ===");
const root = await listChildren(null);
if (root.length === 0) {
  console.log("Root returned empty - trying known workspace ID approach");
  // Try listing with no parent
  const r2 = await get(`https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances?pageSize=200`);
  console.log("Status:", r2.status);
  console.log("Response:", JSON.stringify(r2.data).slice(0, 1000));
} else {
  for (const inst of root) {
    const id = inst.engineInstance?.Id;
    const name = inst.engineInstance?.Name;
    const cls = inst.engineInstance?.Details?.ClassName;
    console.log(`[${cls}] "${name}" id=${id}`);
    if (['ServerScriptService', 'StarterGui', 'StarterPack', 'StarterPlayer', 'ReplicatedStorage'].includes(name)) {
      await findScripts(id, name, 1);
    }
  }
}
