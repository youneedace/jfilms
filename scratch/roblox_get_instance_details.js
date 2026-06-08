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

async function getInstance(instanceId) {
  const url = `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances/${instanceId}`;
  const op = await makeRequest(url);
  return pollOperation(op.path);
}

async function run() {
  try {
    const cameraId = "70a9e515-8ec2-4271-0a37-8236000003b6";
    const baseplateId = "70a9e515-8ec2-4271-0a37-8236000003b7";
    
    console.log("Fetching Camera instance details...");
    const cameraDetails = await getInstance(cameraId);
    console.log("Camera Details:", JSON.stringify(cameraDetails, null, 2));

    console.log("\nFetching Baseplate instance details...");
    const baseplateDetails = await getInstance(baseplateId);
    console.log("Baseplate Details:", JSON.stringify(baseplateDetails, null, 2));

  } catch (err) {
    console.error("Error fetching details:", err);
  }
}

run();
