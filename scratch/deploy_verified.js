// Try the Engine Instances API with proper Content-Type for large scripts
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const universeId = "10289169762";
const placeId = "114253008225009";
const mainGameScriptId = "154b3d37-96e6-fd98-0a37-890d000009df";
const leaderstatsScriptId = "154b3d37-96e6-fd98-0a37-890d000009dc";

const apiKey = fs.readFileSync(path.join(__dirname, '..', 'roblox-key.txt'), 'utf8').trim();

async function makeRequest(url, method = 'GET', body = null) {
  const options = {
    method,
    headers: { "x-api-key": apiKey }
  };
  if (body) {
    options.headers["Content-Type"] = "application/json";
    options.body = body; // pre-serialized string
  }
  const res = await fetch(url, options);
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 500)}`);
  return JSON.parse(text);
}

async function pollOperation(operationPath) {
  const url = `https://apis.roblox.com/cloud/v2/${operationPath}`;
  while (true) {
    const data = await makeRequest(url);
    if (data.done) {
      if (data.error) throw new Error(`Operation failed: ${JSON.stringify(data.error)}`);
      return data.response;
    }
    await new Promise(r => setTimeout(r, 1000));
  }
}

async function updateScript(instanceId, sourceCode) {
  const url = `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances/${instanceId}`;
  
  // Manually build JSON to avoid any serialization issues with large strings
  const body = JSON.stringify({
    engineInstance: {
      Id: instanceId,
      Details: {
        Script: {
          Source: sourceCode
        }
      }
    }
  });
  
  console.log(`Payload size: ${Buffer.byteLength(body, 'utf8')} bytes`);
  const op = await makeRequest(url, 'PATCH', body);
  console.log(`Operation: ${op.path}`);
  const result = await pollOperation(op.path);
  
  // Verify
  const verifyRes = await makeRequest(url);
  const deployed = verifyRes?.engineInstance?.Details?.Script?.Source || "";
  console.log(`Verification - deployed length: ${deployed.length}, expected: ${sourceCode.length}`);
  if (deployed.length === sourceCode.length) {
    console.log("✅ Script deployed and verified!");
  } else {
    console.log("❌ Mismatch! Deployed:", deployed.length, "vs expected:", sourceCode.length);
    console.log("First 100 of deployed:", deployed.slice(0, 100));
  }
  return result;
}

const mainGameSource = fs.readFileSync(path.join(__dirname, 'temp_maingame.lua'), 'utf8');
console.log(`Local script size: ${mainGameSource.length} chars, ${Buffer.byteLength(mainGameSource, 'utf8')} bytes`);

try {
  await updateScript(mainGameScriptId, mainGameSource);
} catch (e) {
  console.error("Error:", e.message);
}
