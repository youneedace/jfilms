const fs = require('fs');
const path = require('path');
const content = fs.readFileSync(path.join(__dirname, 'temp_maingame.lua'), 'utf8');

const lines = content.split('\n');
let depth = 0;

const starters = [/\bdo\b/, /\bif\b/, /\bfunction\b/, /\bfor\b/, /\bwhile\b/, /\bthen\b/];
const ender = /\bend\b/;

for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/--.*$/, ''); // Remove comments
    
    // Count starters (approximate)
    const sMatches = (line.match(/\b(do|if|function|for|while)\b/g) || []).length;
    const eMatches = (line.match(/\bend\b/g) || []).length;
    
    const prevDepth = depth;
    depth += sMatches - eMatches;
    
    if (depth < 0) {
        console.log(`Line ${i+1}: UNDERFLOW (Depth ${depth}): ${lines[i].trim()}`);
        depth = 0;
    }
}
console.log(`Final total depth: ${depth}`);
