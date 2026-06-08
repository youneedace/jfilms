import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const universeId = "10289169762";
const placeId = "114253008225009";
const mainGameScriptId = "154b3d37-96e6-fd98-0a37-890d000009df";

const apiKeyPath = path.join(__dirname, '..', 'roblox-key.txt');
const apiKey = fs.readFileSync(apiKeyPath, 'utf8').trim();

async function makeRequest(url) {
  const res = await fetch(url, {
    headers: {
      "x-api-key": apiKey
    }
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  return res.json();
}

async function pollOperation(operationPath) {
  const url = `https://apis.roblox.com/cloud/v2/${operationPath}`;
  while (true) {
    const data = await makeRequest(url);
    if (data.done) {
      if (data.error) {
        throw new Error(`Operation failed: ${JSON.stringify(data.error)}`);
      }
      return data.response;
    }
    await new Promise(r => setTimeout(r, 1000));
  }
}

async function run() {
  try {
    const url = `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances/${mainGameScriptId}`;
    console.log("Fetching script from cloud...");
    const op = await makeRequest(url);
    const details = await pollOperation(op.path);
    
    const source = details.engineInstance?.Details?.Script?.Source;
    if (source) {
      fs.writeFileSync(path.join(__dirname, 'temp_maingame.lua'), source);
      console.log("Saved deployed source to temp_maingame.lua");
    } else {
      console.log("No source code found in details:", JSON.stringify(details, null, 2));
    }
  } catch (err) {
    console.error("Error:", err);
  }
}

run();
