const fs = require('fs');
const path = require('path');

const universeId = "10289169762";
const placeId = "114253008225009";
const starterGuiId = "70a9e515-8ec2-4271-0a37-82360000027a"; // StarterGui

const apiKeyPath = path.join(__dirname, '..', 'roblox-key.txt');
const apiKey = fs.readFileSync(apiKeyPath, 'utf8').trim();

const BASE = `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}`;

// UI Files to deploy
const uiFiles = [
  { file: 'RebirthUI.lua', name: 'RebirthUI' },
  { file: 'IndexUI.lua', name: 'IndexUI' },
  { file: 'ShopUI.lua', name: 'ShopUI' },
  { file: 'TradeMachineUI.lua', name: 'TradeMachineUI' },
  { file: 'TradeWindowUI.lua', name: 'TradeWindowUI' }
];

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

async function createLocalScript(scriptName, sourceCode) {
  console.log(`\n📦 Creating ${scriptName}...`);
  
  const url = `${BASE}/instances`;
  const body = {
    parent: `universes/${universeId}/places/${placeId}/instances/${starterGuiId}`,
    engineInstance: {
      Name: scriptName,
      Details: {
        LocalScript: {
          Source: {
            Script: sourceCode
          }
        }
      }
    }
  };

  try {
    const op = await makeRequest(url, 'POST', body);
    const result = await pollOperation(op.path);
    console.log(`✅ ${scriptName} created successfully!`);
    return result;
  } catch (err) {
    console.error(`❌ Failed to create ${scriptName}:`, err.message);
    return null;
  }
}

async function deployAllUIs() {
  console.log("=== Deploying All 5 UIs to Roblox ===\n");
  console.log(`Universe ID: ${universeId}`);
  console.log(`Place ID: ${placeId}`);
  console.log(`StarterGui ID: ${starterGuiId}\n`);

  let successCount = 0;
  let failCount = 0;

  for (const ui of uiFiles) {
    const filePath = path.join(__dirname, ui.file);
    
    if (!fs.existsSync(filePath)) {
      console.error(`❌ File not found: ${ui.file}`);
      failCount++;
      continue;
    }

    const sourceCode = fs.readFileSync(filePath, 'utf8');
    const sizeKB = (Buffer.byteLength(sourceCode, 'utf8') / 1024).toFixed(2);
    
    console.log(`📄 ${ui.file} (${sizeKB} KB)`);
    
    if (Buffer.byteLength(sourceCode, 'utf8') > 200000) {
      console.error(`❌ File too large (>200KB)! Skipping ${ui.file}`);
      failCount++;
      continue;
    }

    const result = await createLocalScript(ui.name, sourceCode);
    if (result) {
      successCount++;
    } else {
      failCount++;
    }

    // Wait a bit between deployments
    await new Promise(r => setTimeout(r, 2000));
  }

  console.log("\n=== Deployment Summary ===");
  console.log(`✅ Success: ${successCount}`);
  console.log(`❌ Failed: ${failCount}`);
  console.log(`📊 Total: ${uiFiles.length}`);
  
  if (successCount === uiFiles.length) {
    console.log("\n🎉 All UIs deployed successfully!");
    console.log("\n💡 How to use:");
    console.log("  _G.OpenRebirthUI()");
    console.log("  _G.OpenIndexUI()");
    console.log("  _G.OpenShopUI()");
    console.log("  _G.OpenTradeMachineUI()");
    console.log("  _G.OpenTradeWindowUI(playerName)");
  }
}

deployAllUIs().catch(console.error);
