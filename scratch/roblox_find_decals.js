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
  const res = await fetch(url, { headers: { "x-api-key": apiKey } });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

async function pollOperation(operationPath) {
  const url = `https://apis.roblox.com/cloud/v2/${operationPath}`;
  while (true) {
    const data = await makeRequest(url);
    if (data.done) {
      if (data.error) throw new Error(JSON.stringify(data.error));
      return data.response;
    }
    await new Promise(r => setTimeout(r, 1000));
  }
}

async function getChildrenRecursive(instanceId) {
  const url = `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances/${instanceId}:listChildren`;
  const op = await makeRequest(url);
  const res = await pollOperation(op.path);
  let children = res.instances || [];
  
  // Recursively fetch children
  for (const child of res.instances || []) {
    if (child.hasChildren) {
      const subChildren = await getChildrenRecursive(child.engineInstance.Id);
      children = children.concat(subChildren);
    }
  }
  return children;
}

async function run() {
  try {
    console.log("Listing all place instances recursively to find Decals/Textures...");
    const allInstances = await getChildrenRecursive("root");
    console.log("Total instances found:", allInstances.length);
    
    for (const inst of allInstances) {
      const className = inst.engineInstance?.ClassName;
      const details = inst.engineInstance?.Details;
      if (className === "Decal" || className === "Texture") {
        console.log(`- [${className}] Name: "${inst.engineInstance.Name}" | Details:`, JSON.stringify(details, null, 2));
      }
    }
  } catch (err) {
    console.error("Error:", err.message);
  }
}

run();
