import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const file = path.join(__dirname, 'roblox_update_scripts.js');
const content = fs.readFileSync(file, 'utf8');

// Find the start of const mainGameSource = `
const matchStr = 'const mainGameSource = `';
const startIndex = content.indexOf(matchStr);
if (startIndex === -1) {
  console.log("Could not find mainGameSource start");
  process.exit(1);
}

const afterStart = content.substring(startIndex + matchStr.length);
// Find matching ending backtick
const endTick = afterStart.indexOf('`.trim()');
if (endTick === -1) {
  console.log("Could not find end backtick");
  process.exit(1);
}

const mainGameCode = afterStart.substring(0, endTick);
const lines = mainGameCode.split('\n');

console.log("Total lines in mainGameCode:", lines.length);
for (let i = 630; i <= 645; i++) {
  console.log(`Line ${i}:`, lines[i - 1]);
}
