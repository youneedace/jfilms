const fs = require('fs');
const path = require('path');
const apiKeyPath = path.join(__dirname, '..', 'roblox-key.txt');
const apiKey = fs.readFileSync(apiKeyPath, 'utf8').trim();
const universeId = "10289169762";
const placeId = "114253008225009";
const workspaceId = "70a9e515-8ec2-4271-0a37-823600000002";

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
  if (!data.path) {
    console.log("No children found or error:", data);
    return;
  }
  const result = await pollOperation(data.path);
  const instances = result.instances || [];
  
  console.log("--- Current Wall Stats in Workspace ---");
  for (const inst of instances) {
    const name = inst.engineInstance.Name;
    if (name.includes("Wall") || name.includes("Perimeter")) {
      const p = inst.engineInstance.Details.Part;
      if (p) {
        console.log(`${name}:`);
        console.log(`  Size: [${p.Size.X}, ${p.Size.Y}, ${p.Size.Z}]`);
        console.log(`  Pos: [${p.CFrame.Position.X}, ${p.CFrame.Position.Y}, ${p.CFrame.Position.Z}]`);
      }
    }
  }
}
run().catch(console.error);
