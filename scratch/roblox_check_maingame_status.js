import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const universeId = "10289169762";
const placeId = "114253008225009";
const apiKey = fs.readFileSync(path.join(__dirname, '..', 'roblox-key.txt'), 'utf8').trim();

async function makeRequest(url) {
  const res = await fetch(url, { headers: { "x-api-key": apiKey } });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  return res.json();
}

async function pollOperation(opPath) {
  const url = `https://apis.roblox.com/cloud/v2/${opPath}`;
  while (true) {
    const data = await makeRequest(url);
    if (data.done) {
      if (data.error) throw new Error(JSON.stringify(data.error));
      return data.response;
    }
    await new Promise(r => setTimeout(r, 1000));
  }
}

async function checkMainGame() {
  const url = `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances/154b3d37-96e6-fd98-0a37-890d000009df`;
  const op = await makeRequest(url);
  const inst = await pollOperation(op.path);
  console.log("MainGame Script Properties:");
  console.log("Name:", inst.engineInstance.Name);
  console.log("Parent:", inst.engineInstance.Parent);
  console.log("Enabled:", inst.engineInstance.Details?.Script?.Enabled);
  console.log("RunContext:", inst.engineInstance.Details?.Script?.RunContext);
  console.log("Source Length:", inst.engineInstance.Details?.Script?.Source?.length);
}

checkMainGame();
