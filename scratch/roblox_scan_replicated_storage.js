import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const universeId = "10289169762";
const placeId = "114253008225009";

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

async function listChildren(instanceId) {
  const url = `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances/${instanceId}:listChildren`;
  const op = await makeRequest(url);
  return pollOperation(op.path);
}

async function scan(instanceId, depth = 0, maxDepth = 5) {
  if (depth > maxDepth) return;
  try {
    const childrenData = await listChildren(instanceId);
    const instances = childrenData.instances || [];
    
    for (const inst of instances) {
      const eng = inst.engineInstance;
      if (!eng) continue;
      const indent = "  ".repeat(depth);
      console.log(`${indent}- Name: "${eng.Name}" | Class: ${eng.className || "Unknown"} | ID: ${eng.Id} | HasChildren: ${inst.hasChildren}`);
      if (inst.hasChildren) {
        await scan(eng.Id, depth + 1, maxDepth);
      }
    }
  } catch (err) {
    console.error(`Error scanning ${instanceId}:`, err.message);
  }
}

async function run() {
  try {
    console.log("Fetching root...");
    const rootData = await listChildren("root");
    const instances = rootData.instances || [];
    let repStorageId = null;
    for (const inst of instances) {
      const eng = inst.engineInstance;
      if (eng && eng.Name === "ReplicatedStorage") {
        repStorageId = eng.Id;
        break;
      }
    }
    if (repStorageId) {
      console.log(`ReplicatedStorage ID found: ${repStorageId}. Scanning recursively...`);
      await scan(repStorageId, 1, 4);
    } else {
      console.log("ReplicatedStorage not found");
    }
  } catch (err) {
    console.error("Failed:", err);
  }
}

run();
