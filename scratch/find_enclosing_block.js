import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const content = fs.readFileSync(path.join(__dirname, 'temp_maingame.lua'), 'utf8');
const lines = content.split('\n');

const stack = [];
for (let i = 0; i < lines.length; i++) {
  const lineNum = i + 1;
  const line = lines[i].replace(/--.*$/, ''); // strip comments
  
  // Find starters
  const starters = (line.match(/\b(do|if|function|for|while)\b/g) || []);
  const elseifs = (line.match(/\belseif\b/g) || []).length;
  const enders = (line.match(/\bend\b/g) || []).length;
  
  for (let s = 0; s < starters.length - elseifs; s++) {
    stack.push({ lineNum, content: lines[i].trim() });
  }
  for (let e = 0; e < enders; e++) {
    if (stack.length > 0) {
      stack.pop();
    }
  }
  
  if (lineNum === 2803) {
    console.log("Scope stack at line 2803:");
    console.log(stack.map(entry => `  Line ${entry.lineNum}: ${entry.content}`).join('\n'));
    break;
  }
}
