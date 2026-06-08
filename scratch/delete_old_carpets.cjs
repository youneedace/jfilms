const fs = require('fs');
const path = require('path');

const universeId = "10289169762";
const placeId = "114253008225009";
const workspaceId = "70a9e515-8ec2-4271-0a37-823600000000";

const apiKeyPath = path.join(__dirname, '..', 'roblox-key.txt');
const apiKey = fs.readFileSync(apiKeyPath, 'utf8').trim();

const BASE = `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}`;

async function makeRequest(url, method = 'GET', body = null) {
  const options = {
    method,
    headers: {
      'x-api-key': apiKey,
      'Content-Type': 'application/json'
    }
  };
  if (body) options.body = JSON.stringify(body);

  const res = await fetch(url, options);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  return res.json();
}

async function pollOperation(operationPath) {
  const url = `https://apis.roblox.com${operationPath}`;
  let done = false;
  let result = null;

  while (!done) {
    const res = await makeRequest(url);
    done = res.done;
    if (done) {
      result = res.response;
    } else {
      await new Promise(r => setTimeout(r, 1000));
    }
  }
  return result;
}

async function listChildren(instanceId) {
  const url = `${BASE}/instances/${instanceId}:listChildren`;
  
  try {
    const op = await makeRequest(url, 'POST');
    return await pollOperation(op.path);
  } catch (err) {
    console.error(`Failed to list children:`, err.message);
    return null;
  }
}

async function deleteInstance(instanceId, name) {
  const url = `${BASE}/instances/${instanceId}`;
  
  try {
    console.log(`Deleting ${name}...`);
    const op = await makeRequest(url, 'DELETE');
    await pollOperation(op.path);
    console.log(`✅ Deleted ${name}`);
    return true;
  } catch (err) {
    console.error(`❌ Failed to delete ${name}:`, err.message);
    return false;
  }
}

async function findAndDeleteCarpets() {
  console.log("=== Finding and Deleting Old Carpets ===\n");
  
  // List all children in Workspace
  console.log("Scanning Workspace...");
  const result = await listChildren(workspaceId);
  
  if (!result || !result.instances) {
    console.log("Could not read Workspace contents");
    return;
  }
  
  console.log(`Found ${result.instances.length} objects in Workspace\n`);
  
  let deletedCount = 0;
  
  for (const instance of result.instances) {
    const name = instance.engineInstance?.Name || "Unknown";
    const type = instance.engineInstance?.Details ? Object.keys(instance.engineInstance.Details)[0] : "Unknown";
    
    // Delete anything that looks like a carpet
    if (name.includes("Carpet") || name.includes("carpet") || 
        name.includes("Border") || name.includes("border") ||
        (type === "Part" && name === "Part")) {
      
      const instanceId = instance.path.split('/').pop();
      const deleted = await deleteInstance(instanceId, name);
      if (deleted) deletedCount++;
      
      await new Promise(r => setTimeout(r, 2000));
    } else {
      console.log(`Skipping: ${name} (${type})`);
    }
  }
  
  console.log(`\n=== Summary ===`);
  console.log(`Deleted ${deletedCount} objects`);
}

findAndDeleteCarpets().catch(console.error);
