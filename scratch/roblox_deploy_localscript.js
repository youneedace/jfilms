import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const universeId = "10289169762";
const placeId = "114253008225009";
const apiKeyPath = path.join(__dirname, '..', 'roblox-key.txt');
const apiKey = fs.readFileSync(apiKeyPath, 'utf8').trim();

const localScriptId = "154b3d37-96e6-fd98-0a37-890d00002b0f"; // EggCarryController

const BASE = `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}`;

async function pollOperation(operationPath) {
  const url = `https://apis.roblox.com/cloud/v2/${operationPath}`;
  while (true) {
    const res = await fetch(url, { headers: { "x-api-key": apiKey } });
    const data = await res.json();
    if (data.done) {
      if (data.error) throw new Error(JSON.stringify(data.error));
      return data.response;
    }
    await new Promise(r => setTimeout(r, 1000));
  }
}

const localScriptSource = fs.readFileSync(path.join(__dirname, 'temp_localscript.lua'), 'utf8');

function validateLuaCode(name, source) {
  let i = 0;
  const len = source.length;
  let lineNum = 1;
  let colNum = 1;
  
  function nextChar() {
    if (i >= len) return null;
    const char = source[i];
    i++;
    if (char === '\n') {
      lineNum++;
      colNum = 1;
    } else {
      colNum++;
    }
    return char;
  }
  
  function peekChar(offset = 0) {
    if (i + offset >= len) return null;
    return source[i + offset];
  }
  
  const stack = [];
  
  while (i < len) {
    const c = peekChar();
    
    // Comments
    if (c === '-' && peekChar(1) === '-') {
      nextChar(); nextChar();
      if (peekChar() === '[' && peekChar(1) === '[') {
        nextChar(); nextChar();
        while (i < len) {
          if (peekChar() === ']' && peekChar(1) === ']') {
            nextChar(); nextChar();
            break;
          }
          nextChar();
        }
      } else {
        while (i < len && peekChar() !== '\n') nextChar();
      }
      continue;
    }
    
    // Strings
    if (c === '"' || c === "'") {
      const quote = nextChar();
      while (i < len) {
        const char = nextChar();
        if (char === '\\') nextChar();
        else if (char === quote) break;
      }
      continue;
    }
    
    if (c === '[' && peekChar(1) === '[') {
      nextChar(); nextChar();
      while (i < len) {
        if (peekChar() === ']' && peekChar(1) === ']') {
          nextChar(); nextChar();
          break;
        }
        nextChar();
      }
      continue;
    }
    
    // Identifiers
    if (/[a-zA-Z_]/.test(c)) {
      let word = '';
      const startLine = lineNum;
      const startCol = colNum;
      while (i < len && /[a-zA-Z0-9_]/.test(peekChar())) {
        word += nextChar();
      }
      
      if (word === 'if') {
        stack.push({ type: 'if', line: startLine, col: startCol });
      } else if (word === 'function') {
        stack.push({ type: 'function', line: startLine, col: startCol });
      } else if (word === 'for') {
        stack.push({ type: 'for', line: startLine, col: startCol });
      } else if (word === 'while') {
        stack.push({ type: 'while', line: startLine, col: startCol });
      } else if (word === 'do') {
        const top = stack[stack.length - 1];
        if (top && (top.type === 'for' || top.type === 'while')) {
          top.type = top.type + '-do';
        } else {
          stack.push({ type: 'do', line: startLine, col: startCol });
        }
      } else if (word === 'end') {
        if (stack.length === 0) {
          throw new Error(`[SYNTAX ERROR] Unmatched 'end' in ${name} at line ${startLine}, col ${startCol}`);
        } else {
          stack.pop();
        }
      }
      continue;
    }
    
    nextChar();
  }
  
  if (stack.length > 0) {
    const details = stack.map(entry => `'${entry.type}' opened at line ${entry.line}, col ${entry.col}`).join('\n');
    throw new Error(`[SYNTAX ERROR] Unclosed block structures in ${name}. Remaining unmatched blocks in stack:\n${details}`);
  }
}

async function run() {
  try {
    console.log("=== Deploying updated EggCarryController ===");
    console.log("Validating client EggCarryController syntax...");
    validateLuaCode("EggCarryController", localScriptSource);
    console.log("Client script syntax validation passed. Deploying...");
    
    const patchUrl = `${BASE}/instances/${localScriptId}`;
    const patchBody = {
      engineInstance: {
        Id: localScriptId,
        Details: {
          LocalScript: {
            Source: localScriptSource
          }
        }
      }
    };
    
    const patchRes = await fetch(patchUrl, {
      method: 'PATCH',
      headers: { "x-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify(patchBody)
    });
    const patchData = await patchRes.json();
    
    if (patchData.path) {
      console.log(`Operation: ${patchData.path}`);
      await pollOperation(patchData.path);
      console.log("EggCarryController updated successfully!");
    } else {
      console.log("Response:", JSON.stringify(patchData));
    }
  } catch (err) {
    console.error("Error:", err.message || err);
  }
}

run();
