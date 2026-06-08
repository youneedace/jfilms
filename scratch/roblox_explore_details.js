import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const universeId = "10289169762";
const placeId = "114253008225009";

const apiKeyPath = path.join(__dirname, '..', 'roblox-key.txt');
const apiKey = fs.readFileSync(apiKeyPath, 'utf8').trim();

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
    const rootData = await listChildren("root");
    const instances = rootData.instances || [];
    
    console.log(`Found ${instances.length} top-level services.`);
    
    const keyServices = ["Workspace", "ServerScriptService", "ReplicatedStorage", "ServerStorage", "StarterPlayer", "StarterGui"];
    const foundServices = {};
    
    for (const inst of instances) {
      const eng = inst.engineInstance;
      if (eng) {
        if (keyServices.includes(eng.Name)) {
          foundServices[eng.Name] = {
            id: eng.Id,
            hasChildren: inst.hasChildren,
            details: eng.Details
          };
        }
      }
    }
    
    console.log("\n--- Key Services Found ---");
    console.log(JSON.stringify(foundServices, null, 2));
    
    // Let's recursively search for any scripts inside ServerScriptService or Workspace if found!
    if (foundServices["ServerScriptService"]) {
      console.log("\nListing children of ServerScriptService...");
      const sssChildren = await listChildren(foundServices["ServerScriptService"].id);
      console.log("ServerScriptService Children:");
      console.log(JSON.stringify(sssChildren, null, 2));
    }
    
  } catch (err) {
    console.error("Error exploring details:", err);
  }
}

run();
