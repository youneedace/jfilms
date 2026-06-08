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

async function getInstance(instanceId) {
  const url = `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances/${instanceId}`;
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
      
      // Let's print out what we found
      console.log(`${indent}- Name: "${eng.Name}" | ID: ${eng.Id} | HasChildren: ${inst.hasChildren} | Details: ${JSON.stringify(eng.Details)}`);
      
      // If it has children, recurse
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
    console.log("Starting scan of Workspace...");
    const workspaceId = "70a9e515-8ec2-4271-0a37-823600000002";
    await scan(workspaceId, 1, 4);

    console.log("\nStarting scan of StarterPlayer...");
    const starterPlayerId = "70a9e515-8ec2-4271-0a37-82360000035c";
    await scan(starterPlayerId, 1, 4);
    
  } catch (err) {
    console.error("Scan failed:", err);
  }
}

run();
