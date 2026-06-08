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

async function listRecursive(id, depth = 0) {
  if (depth > 3) return [];
  const url = "https://apis.roblox.com/cloud/v2/universes/" + universeId + "/places/" + placeId + "/instances/" + id + ":listChildren?maxPageSize=100";
  const res = await fetch(url, { headers: { 'x-api-key': apiKey } });
  const data = await res.json();
  if (!data.path) return [];
  const result = await pollOperation(data.path);
  const instances = result.instances || [];
  let found = [];
  for (const inst of instances) {
    const name = inst.engineInstance.Name;
    if (name.toLowerCase().includes("leaderboard") || name.toLowerCase().includes("list") || name.toLowerCase().includes("brainrot")) {
      found.push(inst);
    }
    if (inst.hasChildren) {
      const children = await listRecursive(inst.engineInstance.Id, depth + 1);
      found = found.concat(children);
    }
  }
  return found;
}

async function run() {
  console.log("Searching for leaderboards...");
  const found = await listRecursive(workspaceId);
  for (const inst of found) {
    console.log("MATCH: " + inst.engineInstance.Name + " (" + inst.engineInstance.Id + ")");
    const details = inst.engineInstance.Details;
    if (details && details.Part) {
      console.log("  Pos: " + JSON.stringify(details.Part.CFrame.Position));
      console.log("  Size: " + JSON.stringify(details.Part.Size));
    }
  }
}
run().catch(console.error);
