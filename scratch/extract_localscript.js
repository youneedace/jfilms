import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const deployScriptPath = path.join(__dirname, 'roblox_deploy_localscript.js');
const deployContent = fs.readFileSync(deployScriptPath, 'utf8');

// Find localScriptSource = `...`
const startIdx = deployContent.indexOf('const localScriptSource = `');
if (startIdx === -1) {
  console.error("Could not find localScriptSource start");
  process.exit(1);
}

const sourceStart = startIdx + 'const localScriptSource = `'.length;
const endIdx = deployContent.indexOf('`;', sourceStart);
if (endIdx === -1) {
  console.error("Could not find localScriptSource end");
  process.exit(1);
}

const source = deployContent.slice(sourceStart, endIdx);
fs.writeFileSync(path.join(__dirname, 'temp_localscript.lua'), source);
console.log("Successfully extracted client script to temp_localscript.lua");
