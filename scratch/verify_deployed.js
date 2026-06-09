import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const universeId = "10289169762";
const placeId = "114253008225009";
const mainGameScriptId = "154b3d37-96e6-fd98-0a37-890d000009df";

const apiKey = fs.readFileSync(path.join(__dirname, '..', 'roblox-key.txt'), 'utf8').trim();

const res = await fetch(
  `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances/${mainGameScriptId}`,
  { headers: { "x-api-key": apiKey } }
);
const data = await res.json();
const source = data?.engineInstance?.Details?.Script?.Source || "";
console.log("Script length on Roblox:", source.length);
console.log("First 200 chars:", source.slice(0, 200));
console.log("Last 200 chars:", source.slice(-200));

const localSource = fs.readFileSync(path.join(__dirname, 'temp_maingame.lua'), 'utf8');
console.log("\nLocal file length:", localSource.length);
console.log("Match:", source === localSource ? "✅ MATCH" : "❌ MISMATCH");
