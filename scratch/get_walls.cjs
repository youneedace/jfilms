const fs = require('fs');
const path = require('path');
const apiKeyPath = path.join(__dirname, '..', 'roblox-key.txt');
const apiKey = fs.readFileSync(apiKeyPath, 'utf8').trim();
const universeId = "10289169762";
const placeId = "114253008225009";
const workspaceId = "70a9e515-8ec2-4271-0a37-823600000002"; // Correct Workspace ID

async function pollOperation(operationPath) {
  const url = `https://apis.roblox.com/cloud/v2/${operationPath}`;
  while (true) {
    const res = await fetch(url, { headers: { 'x-api-key': apiKey } });
    const data = await res.json();
    if (data.done) return data.response;
    await new Promise(r => setTimeout(r, 1000));
  }
}

async function run() {
  const url = `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances/${workspaceId}:listChildren?maxPageSize=100`;
  const res = await fetch(url, { headers: { 'x-api-key': apiKey } });
  const data = await res.json();
  const result = await pollOperation(data.path);
  const instances = result.instances || [];
  for (const inst of instances) {
      if (inst.engineInstance && inst.engineInstance.Name && inst.engineInstance.Name.toLowerCase().includes('wall')) {
          console.log(`Wall: ${inst.engineInstance.Name} - ID: ${inst.engineInstance.Id}`);
          console.log(JSON.stringify(inst.engineInstance.Details));
      }
  }
}
run().catch(console.error);
