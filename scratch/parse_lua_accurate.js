import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const filename = process.argv[2] || 'temp_maingame.lua';
const luaPath = path.join(__dirname, filename);
const content = fs.readFileSync(luaPath, 'utf8');

// A lexical scanner that keeps track of blocks
let i = 0;
const len = content.length;

let lineNum = 1;
let colNum = 1;

function next() {
  if (i >= len) return null;
  const char = content[i];
  i++;
  if (char === '\n') {
    lineNum++;
    colNum = 1;
  } else {
    colNum++;
  }
  return char;
}

function peek(offset = 0) {
  if (i + offset >= len) return null;
  return content[i + offset];
}

const stack = []; // will store { type: string, line: number, col: number }

while (i < len) {
  const c = peek();
  
  // 1. Comments
  if (c === '-' && peek(1) === '-') {
    next(); next(); // consume '--'
    if (peek() === '[' && peek(1) === '[') {
      // Block comment
      next(); next(); // consume '[['
      while (i < len) {
        if (peek() === ']' && peek(1) === ']') {
          next(); next();
          break;
        }
        next();
      }
    } else {
      // Single line comment
      while (i < len && peek() !== '\n') {
        next();
      }
    }
    continue;
  }
  
  // 2. Strings
  if (c === '"' || c === "'") {
    const quote = next();
    while (i < len) {
      const char = next();
      if (char === '\\') {
        next(); // skip escaped character
      } else if (char === quote) {
        break;
      }
    }
    continue;
  }
  
  if (c === '[' && peek(1) === '[') {
    // Multi-line string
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
  
  // 3. Identifiers / Keywords
  if (/[a-zA-Z_]/.test(c)) {
    let word = '';
    const startLine = lineNum;
    const startCol = colNum;
    while (i < len && /[a-zA-Z0-9_]/.test(peek())) {
      word += next();
    }
    
    // Check keywords
    if (word === 'if') {
      stack.push({ type: 'if', line: startLine, col: startCol });
    } else if (word === 'function') {
      stack.push({ type: 'function', line: startLine, col: startCol });
    } else if (word === 'for') {
      stack.push({ type: 'for', line: startLine, col: startCol });
    } else if (word === 'while') {
      stack.push({ type: 'while', line: startLine, col: startCol });
    } else if (word === 'do') {
      // in Lua: for/while loops have do, repeat doesn't, do/end blocks have do.
      // We push a 'do' block only if the previous token wasn't 'for' or 'while'.
      // But a simple way: if the top of the stack is 'for' or 'while', change it to 'for/while-do'
      const top = stack[stack.length - 1];
      if (top && (top.type === 'for' || top.type === 'while')) {
        top.type = top.type + '-do';
      } else {
        stack.push({ type: 'do', line: startLine, col: startCol });
      }
    } else if (word === 'end') {
      if (stack.length === 0) {
        console.warn(`[ERROR] Unmatched 'end' at line ${startLine}, col ${startCol}`);
      } else {
        const popped = stack.pop();
        // popped should be 'if', 'function', 'for-do', 'while-do', or 'do'
        // Let's print matched block
      }
    }
    continue;
  }
  
  next();
}

console.log(`\nFinished parsing. Remaining unmatched blocks in stack: ${stack.length}`);
for (const entry of stack) {
  console.log(`- '${entry.type}' opened at line ${entry.line}, col ${entry.col}`);
}
