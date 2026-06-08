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
  console.log("Found " + children.length + " top-level instances");
  for (const inst of children) {
    const name = inst.engineInstance.Name;
    const details = inst.engineInstance.Details;
    if (name.toLowerCase().includes("wall") || name.toLowerCase().includes("perimeter") || name.toLowerCase().includes("carpet")) {
       console.log("MATCH: " + name);
       if (details && details.Part) {
         console.log("  Size: " + JSON.stringify(details.Part.Size));
         console.log("  Pos: " + JSON.stringify(details.Part.CFrame.Position));
         console.log("  Color: " + JSON.stringify(details.Part.Color));
       }
    }
  }
}
run().catch(console.error);
