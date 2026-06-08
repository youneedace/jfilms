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
    const workspaceId = "70a9e515-8ec2-4271-0a37-823600000002";
    console.log("Listing children of Workspace...");
    const workspaceChildren = await listChildren(workspaceId);
    
    console.log("Workspace Children Instances (first 10):");
    const instances = workspaceChildren.instances || [];
    console.log(JSON.stringify(instances.slice(0, 10), null, 2));
    
  } catch (err) {
    console.error("Error dumping:", err);
  }
}

run();
