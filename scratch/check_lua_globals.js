import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const filename = process.argv[2] || 'temp_maingame.lua';
const luaPath = path.join(__dirname, filename);
const content = fs.readFileSync(luaPath, 'utf8');

// List of standard global keywords in Roblox Luau environment
const standardGlobals = new Set([
  'game', 'workspace', 'script', 'Instance', 'Color3', 'Vector3', 'Enum', 'math', 
  'table', 'ipairs', 'pairs', 'print', 'warn', 'pcall', 'tostring', 'tonumber', 
  'string', 'task', 'delay', 'tick', 'ColorSequence', 'NumberSequence', 
  'NumberSequenceKeypoint', 'NumberRange', 'require', 'next', 'spawn', 'delay',
  'shared', 'typeof', 'type', 'assert', 'error', 'select', 'setmetatable', 'getmetatable',
  'Vector2', 'UDim2', 'UDim', 'Rect', 'TweenInfo'
]);

// Simple parser to identify declared local variables and look for global usage
let i = 0;
const len = content.length;
let lineNum = 1;

function next() {
  if (i >= len) return null;
  const char = content[i];
  i++;
  if (char === '\n') lineNum++;
  return char;
}

function peek(offset = 0) {
  if (i + offset >= len) return null;
  return content[i + offset];
}

// Scope tracking
const scopes = [new Set()];

function pushScope() {
  scopes.push(new Set());
}

function popScope() {
  scopes.pop();
}

function addLocal(name) {
  scopes[scopes.length - 1].add(name);
}

function isDeclared(name) {
  for (let s = scopes.length - 1; s >= 0; s--) {
    if (scopes[s].has(name)) return true;
  }
  return false;
}

const warnings = [];

while (i < len) {
  const c = peek();
  
  // Comments
  if (c === '-' && peek(1) === '-') {
    next(); next();
    if (peek() === '[' && peek(1) === '[') {
      next(); next();
      while (i < len) {
        if (peek() === ']' && peek(1) === ']') {
          next(); next();
          break;
        }
        next();
      }
    } else {
      while (i < len && peek() !== '\n') next();
    }
    continue;
  }
  
  // Strings
  if (c === '"' || c === "'") {
    const quote = next();
    while (i < len) {
      const char = next();
      if (char === '\\') next();
      else if (char === quote) break;
    }
    continue;
  }
  
  if (c === '[' && peek(1) === '[') {
    next(); next();
    while (i < len) {
      if (peek() === ']' && peek(1) === ']') {
        next(); next();
        break;
      }
      next();
    }
    continue;
  }
  
  // Word extraction
  if (/[a-zA-Z_]/.test(c)) {
    let word = '';
    const startLine = lineNum;
    while (i < len && /[a-zA-Z0-9_]/.test(peek())) {
      word += next();
    }
    
    // Simple block scopes
    if (word === 'then' || word === 'do' || word === 'function') {
      pushScope();
    } else if (word === 'end') {
      popScope();
    } else if (word === 'local') {
      // Find declared variable names
      // skip whitespace
      while (i < len && /\s/.test(peek())) next();
      
      // Check if it's 'local function'
      let isFunc = false;
      const nextWordStart = i;
      let checkWord = '';
      while (i < len && /[a-zA-Z0-9_]/.test(peek())) {
        checkWord += next();
      }
      if (checkWord === 'function') {
        isFunc = true;
        // skip whitespace
        while (i < len && /\s/.test(peek())) next();
        // get function name
        let funcName = '';
        while (i < len && /[a-zA-Z0-9_]/.test(peek())) {
          funcName += next();
        }
        if (funcName) {
          addLocal(funcName);
          pushScope(); // function scope starts
        }
      } else {
        // Reset and parse variable names (e.g. local a, b, c = ...)
        i = nextWordStart;
        let declaredName = checkWord;
        if (declaredName) {
          addLocal(declaredName);
        }
        while (true) {
          // skip whitespace
          while (i < len && /\s/.test(peek())) next();
          if (peek() === ',') {
            next();
            while (i < len && /\s/.test(peek())) next();
            let additionalName = '';
            while (i < len && /[a-zA-Z0-9_]/.test(peek())) {
              additionalName += next();
            }
            if (additionalName) addLocal(additionalName);
          } else {
            break;
          }
        }
      }
    } else if (word === 'function') {
      // global function name
      while (i < len && /\s/.test(peek())) next();
      let funcName = '';
      while (i < len && /[a-zA-Z0-9_\.]/.test(peek())) {
        funcName += next();
      }
      const parts = funcName.split('.');
      if (parts[0] && !isDeclared(parts[0]) && !standardGlobals.has(parts[0])) {
        // it's a global function name or a method/property of object
        // we check only the root part
        warnings.push({ word: parts[0], line: startLine, type: 'global_func' });
      }
      pushScope();
    } else {
      // Check if this word is used as a global variable
      // Ensure it's not a property access like object.word
      // So peek backwards if possible (but we only scan forwards)
      // A simple check: if it is not declared, not standard global, and not a field index in a table.
      // But we can check if it is a potential global.
      if (!isDeclared(word) && !standardGlobals.has(word)) {
        // Let's filter out false positives:
        // - if it is preceded by a dot '.' (like player.Name, workspace.EggModel)
        // Let's check backwards:
        let idx = i - word.length - 1;
        while (idx >= 0 && /\s/.test(content[idx])) idx--;
        if (idx >= 0 && content[idx] === '.') {
          // It's a property/member reference, not a variable reference
          continue;
        }
        
        // Also ensure it's not a keyword (like else, elseif, return, and, or, not, true, false, nil)
        const luaKeywords = new Set([
          'and', 'break', 'do', 'else', 'elseif', 'end', 'false', 'for', 'function',
          'if', 'in', 'local', 'nil', 'not', 'or', 'repeat', 'return', 'then', 'true',
          'until', 'while'
        ]);
        if (luaKeywords.has(word)) continue;
        
        warnings.push({ word, line: startLine, type: 'global_usage' });
      }
    }
    continue;
  }
  
  next();
}

console.log(`\nFound ${warnings.length} global usage occurrences:`);
for (const w of warnings) {
  console.log(`Line ${w.line}: Potential global usage of '${w.word}'`);
}
