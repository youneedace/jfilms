import fs from 'fs';
import path from 'path';

// Configuration
const PROMO_TEXT = "Stream free in HD with no VIP restrictions at JFILMS.NET";
const START_OFFSET_SEC = 1; // Show promo 1 second in
const PROMO_DURATION_SEC = 6; // Show for 6 seconds

function parseTimestamp(timeStr, isVtt) {
  // Parses HH:MM:SS,mmm or HH:MM:SS.mmm to seconds
  const regex = /(\d{2}):(\d{2}):(\d{2})[,.](\d{3})/;
  const match = timeStr.match(regex);
  if (!match) return 0;
  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  const s = parseInt(match[3], 10);
  const ms = parseInt(match[4], 10);
  return h * 3600 + m * 60 + s + ms / 1000;
}

function formatTimestamp(seconds, isVtt) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);

  const pad = (num, size) => String(num).padStart(size, '0');
  const separator = isVtt ? '.' : ',';

  return `${pad(h, 2)}:${pad(m, 2)}:${pad(s, 2)}${separator}${pad(ms, 3)}`;
}

function injectSubtitle(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const isVtt = ext === '.vtt';
  const isSrt = ext === '.srt';

  if (!isSrt && !isVtt) {
    console.error("Error: Only .srt and .vtt files are supported.");
    return;
  }

  const content = fs.readFileSync(filePath, 'utf8');
  
  // Normalize line endings
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  
  let blocks = [];
  let currentBlock = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line === '') {
      if (currentBlock.length > 0) {
        blocks.push(currentBlock);
        currentBlock = [];
      }
    } else {
      currentBlock.push(lines[i]);
    }
  }
  if (currentBlock.length > 0) {
    blocks.push(currentBlock);
  }

  // Parse blocks into structured data
  const parsedBlocks = [];
  let vttHeader = [];

  blocks.forEach((block, index) => {
    // If it's VTT, the first block might be "WEBVTT"
    if (isVtt && index === 0 && block[0].toUpperCase().startsWith('WEBVTT')) {
      vttHeader = block;
      return;
    }

    let id = null;
    let timeLineIdx = 0;
    
    // In SRT, block[0] is usually the numeric ID.
    // In VTT, IDs are optional and block[0] might be the timeline directly.
    if (block[0].includes('-->')) {
      timeLineIdx = 0;
    } else {
      id = block[0];
      timeLineIdx = 1;
    }

    const timeLine = block[timeLineIdx];
    if (!timeLine || !timeLine.includes('-->')) {
      // Just some text block, keep it as is
      parsedBlocks.push({ raw: block });
      return;
    }

    const times = timeLine.split('-->').map(t => t.trim());
    const startSec = parseTimestamp(times[0], isVtt);
    const endSec = parseTimestamp(times[1], isVtt);
    const textLines = block.slice(timeLineIdx + 1);

    parsedBlocks.push({
      id,
      startSec,
      endSec,
      timeLine,
      textLines
    });
  });

  // Filter out any existing promo blocks (if we ran this script before)
  const filteredBlocks = parsedBlocks.filter(b => {
    if (b.raw) return true;
    const text = b.textLines.join(' ');
    return !text.includes("JFILMS.NET");
  });

  // Determine last timestamp to place the outro promo
  let lastTime = 10;
  filteredBlocks.forEach(b => {
    if (!b.raw && b.endSec > lastTime) {
      lastTime = b.endSec;
    }
  });

  // Create Intro Block
  const introBlock = {
    startSec: START_OFFSET_SEC,
    endSec: START_OFFSET_SEC + PROMO_DURATION_SEC,
    textLines: [PROMO_TEXT]
  };

  // Create Outro Block (show 3 seconds after the last subtitle ends, for 6 seconds)
  const outroBlock = {
    startSec: lastTime + 3,
    endSec: lastTime + 3 + PROMO_DURATION_SEC,
    textLines: [PROMO_TEXT]
  };

  // Re-assemble and re-index
  let finalBlocks = [];
  let srtIndex = 1;

  // Add intro
  finalBlocks.push(introBlock);

  // Add original blocks
  filteredBlocks.forEach(b => {
    if (b.raw) {
      finalBlocks.push(b);
    } else {
      // If original subtitle overlaps with the intro promo, shift the intro slightly or just keep both
      finalBlocks.push(b);
    }
  });

  // Add outro
  finalBlocks.push(outroBlock);

  // Sort blocks by start time (excluding raw/header blocks)
  finalBlocks.sort((a, b) => {
    if (a.raw || b.raw) return 0; // Keep header/raw blocks in place
    return a.startSec - b.startSec;
  });

  // Format back to string
  let output = "";
  if (isVtt && vttHeader.length > 0) {
    output += vttHeader.join('\n') + '\n\n';
  }

  finalBlocks.forEach(b => {
    if (b.raw) {
      output += b.raw.join('\n') + '\n\n';
    } else {
      const startStr = formatTimestamp(b.startSec, isVtt);
      const endStr = formatTimestamp(b.endSec, isVtt);
      
      if (isSrt) {
        output += `${srtIndex}\n`;
        srtIndex++;
      } else if (b.id) {
        output += `${b.id}\n`;
      }
      
      output += `${startStr} --> ${endStr}\n`;
      output += b.textLines.join('\n') + '\n\n';
    }
  });

  const parsedPath = path.parse(filePath);
  const outPath = path.join(parsedPath.dir, `${parsedPath.name}_promoted${parsedPath.ext}`);
  fs.writeFileSync(outPath, output.trim() + '\n', 'utf8');
  console.log(`\n[SUCCESS] Subtitles modified successfully!`);
  console.log(`Saved to: ${outPath}\n`);
}

// Run from CLI
const args = process.argv.slice(2);
if (args.length === 0) {
  console.log("Usage: node inject_promo.js <path_to_subtitle_file>");
} else {
  injectSubtitle(path.resolve(args[0]));
}
