const fs = require('fs');
const path = require('path');
const apiKeyPath = path.join(__dirname, '..', 'roblox-key.txt');
const apiKey = fs.readFileSync(apiKeyPath, 'utf8').trim();
const universeId = "10289169762";
const placeId = "114253008225009";
const eggModelId = "154b3d37-96e6-fd98-0a37-890d00000e26";

async function pollOperation(operationPath) {
  const url = "https://apis.roblox.com/cloud/v2/" + operationPath;
  while (true) {
    const res = await fetch(url, { headers: { 'x-api-key': apiKey } });
    const data = await res.json();
    if (data.done) return data.response;
    await new Promise(r => setTimeout(r, 1000));
  }
}

async function run() {
  const url = "https://apis.roblox.com/cloud/v2/universes/" + universeId + "/places/" + placeId + "/instances/" + eggModelId + ":listChildren?maxPageSize=100";
  const res = await fetch(url, { headers: { 'x-api-key': apiKey } });
  const data = await res.json();
  if (!data.path) {
    console.log("No children or error");
    return;
  }
  const result = await pollOperation(data.path);
  const instances = result.instances || [];
  console.log("EggModel Children:");
  for (const inst of instances) {
    console.log("- " + inst.engineInstance.Name);
  }
}
run().catch(console.error);
