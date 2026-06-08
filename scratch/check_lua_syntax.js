import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const luaPath = path.join(__dirname, 'temp_maingame.lua');
const content = fs.readFileSync(luaPath, 'utf8');

// Strip comments (simple regex, -- to end of line)
const cleanContent = content.replace(/--.*$/gm, '').replace(/\[\[[\s\S]*?\]\]/g, '');

const lines = cleanContent.split('\n');
let blockCount = 0;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line) continue;
  
  let lineStarters = 0;
  let lineEnds = 0;
  
  // Find all word starters
  const matchesIf = line.match(/\bif\b/g);
  const matchesFunc = line.match(/\bfunction\b/g);
  const matchesFor = line.match(/\bfor\b/g);
  const matchesWhile = line.match(/\bwhile\b/g);
  
  if (matchesIf) lineStarters += matchesIf.length;
  if (matchesFunc) lineStarters += matchesFunc.length;
  if (matchesFor) lineStarters += matchesFor.length;
  if (matchesWhile) lineStarters += matchesWhile.length;
  
  // Standalone do (not preceded by for or while on the same line)
  const matchesDo = line.match(/\bdo\b/g);
  if (matchesDo) {
    // Count 'do' only if it's not part of a for/while loop on this line
    const hasLoop = /\bfor\b/.test(line) || /\bwhile\b/.test(line);
    if (!hasLoop) {
      lineStarters += matchesDo.length;
    }
  }
  
  // Find all end tokens (end, end), end,)
  const matchesEnd = line.match(/\bend\b/g);
  if (matchesEnd) {
    lineEnds += matchesEnd.length;
  }
  
  blockCount += lineStarters - lineEnds;
  
  if (lineStarters > 0 || lineEnds > 0) {
    console.log(`Line ${i + 1}: ${line} | Starters: ${lineStarters}, Ends: ${lineEnds} | Depth: ${blockCount}`);
  }
}

console.log("\nFinal block depth:", blockCount);
