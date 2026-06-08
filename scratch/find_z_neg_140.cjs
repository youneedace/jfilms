const fs = require('fs');
const path = require('path');
const apiKeyPath = path.join(__dirname, '..', 'roblox-key.txt');
const apiKey = fs.readFileSync(apiKeyPath, 'utf8').trim();
const universeId = "10289169762";
const placeId = "114253008225009";
const workspaceId = "70a9e515-8ec2-4271-0a37-823600000002";

async function pollOperation(operationPath) {
  const url = "https://apis.roblox.com/cloud/v2/" + operationPath;
  while (true) {
    const res = await fetch(url, { headers: { 'x-api-key': apiKey } });
    const data = await res.json();
    if (data.done) return data.response;
    await new Promise(r => setTimeout(r, 1000));
  }
}

async function listAll(id) {
  const url = "https://apis.roblox.com/cloud/v2/universes/" + universeId + "/places/" + placeId + "/instances/" + id + ":listChildren?maxPageSize=100";
  const res = await fetch(url, { headers: { 'x-api-key': apiKey } });
  const data = await res.json();
  if (!data.path) return [];
  const result = await pollOperation(data.path);
  return result.instances || [];
}

async function run() {
  const children = await listAll(workspaceId);
  for (const inst of children) {
    const details = inst.engineInstance.Details;
    if (details && details.Part) {
      const z = details.Part.CFrame.Position.Z;
      if (Math.abs(z - (-140)) < 10) {
        console.log("Found part near Z=-140: " + inst.engineInstance.Name);
        console.log("  Pos: " + JSON.stringify(details.Part.CFrame.Position));
        console.log("  Size: " + JSON.stringify(details.Part.Size));
      }
    }
  }
}
run().catch(console.error);
