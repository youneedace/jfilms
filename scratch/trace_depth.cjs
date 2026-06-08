const fs = require('fs');
const path = require('path');
const content = fs.readFileSync(path.join(__dirname, 'temp_maingame.lua'), 'utf8');
const lines = content.split('\n');
let depth = 0;
for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/--.*$/, '');
    const starters = (line.match(/\b(do|if|function|for|while)\b/g) || []).length;
    const elseifs = (line.match(/\belseif\b/g) || []).length;
    const enders = (line.match(/\bend\b/g) || []).length;
    depth += (starters - elseifs) - enders;
    if (depth < 0) {
        console.log("Line " + (i+1) + " UNDERFLOW: " + lines[i].trim());
        depth = 0;
    }
}
console.log("Final total depth: " + depth);
