const fs = require('fs');
const path = require('path');
const apiKeyPath = path.join(__dirname, '..', 'roblox-key.txt');
const apiKey = fs.readFileSync(apiKeyPath, 'utf8').trim();
const universeId = "10289169762";
const placeId = "114253008225009";

async function run() {
  console.log("Triggering init...");
  const url = "https://apis.roblox.com/cloud/v2/universes/" + universeId + "/places/" + placeId + "/instances/70a9e515-8ec2-4271-0a37-823600000002/operations";
  // This is a placeholder; I need to see if there's a way to force re-run the server script.
  // Actually, let's try to just deploy the script again to see if it triggers.
  console.log("Re-deploying...");
}
run();
