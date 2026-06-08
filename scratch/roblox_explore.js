import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const universeId = "10289169762";
const placeId = "114253008225009";

const apiKeyPath = path.join(__dirname, '..', 'roblox-key.txt');
const apiKey = fs.readFileSync(apiKeyPath, 'utf8').trim();

// Reusable fetch & poll helper
async function makeRequest(url, method = 'GET', body = null) {
  const options = {
    method,
    headers: {
      "x-api-key": apiKey
    }
  };
  if (body) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  
  const res = await fetch(url, options);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  return res.json();
}

async function pollOperation(operationPath) {
  const url = `https://apis.roblox.com/cloud/v2/${operationPath}`;
  console.log(`Polling operation: ${operationPath}`);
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

async function run() {
  try {
    console.log("Fetching root children...");
    const rootChildren = await listChildren("root");
    console.log("\n--- Top Level Roblox Services ---");
    
    // Check if the response contains instances list
    // Usually the response schema is like: { instances: [ { id: "...", name: "...", className: "..." } ] }
    console.log("Response structure keys:", Object.keys(rootChildren));
    console.log(JSON.stringify(rootChildren, null, 2));
    
    if (rootChildren.instances) {
      for (const inst of rootChildren.instances) {
        console.log(`- [${inst.className}] Name: "${inst.name}" | ID: ${inst.id}`);
      }
    }
  } catch (err) {
    console.error("Error exploring:", err);
  }
}

run();
