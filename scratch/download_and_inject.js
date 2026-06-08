import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Configuration
const PROMO_TEXT = "Stream free in HD with no VIP restrictions at JFILMS.NET";
const START_OFFSET_SEC = 1;
const PROMO_DURATION_SEC = 6;

// Sample public subtitle URLs
const SUB_URLS = {
  srt: "https://raw.githubusercontent.com/demuxed/big-buck-captions/main/big-buck-bunny.srt",
  vtt: "https://raw.githubusercontent.com/videogular/app/master/assets/subs/pale-blue-dot.vtt"
};

function parseTimestamp(timeStr, isVtt) {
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

async function processSubtitles(type) {
  const url = SUB_URLS[type];
  console.log(`[1/3] Downloading sample ${type.toUpperCase()} subtitle from:`);
  console.log(`      ${url}`);

  let response;
  try {
    response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
  } catch (e) {
    console.error(`Failed to download: ${e.message}`);
    return;
  }

  const content = await response.text();
  const isVtt = type === 'vtt';
  const isSrt = type === 'srt';

  console.log(`[2/3] Processing file & injecting JFilms.net promo...`);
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

  const parsedBlocks = [];
  let vttHeader = [];

  blocks.forEach((block, index) => {
    if (isVtt && index === 0 && block[0].toUpperCase().startsWith('WEBVTT')) {
      vttHeader = block;
      return;
    }

    let id = null;
    let timeLineIdx = 0;
    
    if (block[0].includes('-->')) {
      timeLineIdx = 0;
    } else {
      id = block[0];
      timeLineIdx = 1;
    }

    const timeLine = block[timeLineIdx];
    if (!timeLine || !timeLine.includes('-->')) {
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

  const filteredBlocks = parsedBlocks.filter(b => {
    if (b.raw) return true;
    const text = b.textLines.join(' ');
    return !text.includes("JFILMS.NET");
  });

  let lastTime = 10;
  filteredBlocks.forEach(b => {
    if (!b.raw && b.endSec > lastTime) {
      lastTime = b.endSec;
    }
  });

  const introBlock = {
    startSec: START_OFFSET_SEC,
    endSec: START_OFFSET_SEC + PROMO_DURATION_SEC,
    textLines: [PROMO_TEXT]
  };

  const outroBlock = {
    startSec: lastTime + 3,
    endSec: lastTime + 3 + PROMO_DURATION_SEC,
    textLines: [PROMO_TEXT]
  };

  let finalBlocks = [];
  let srtIndex = 1;

  finalBlocks.push(introBlock);
  filteredBlocks.forEach(b => {
    finalBlocks.push(b);
  });
  finalBlocks.push(outroBlock);

  finalBlocks.sort((a, b) => {
    if (a.raw || b.raw) return 0;
    return a.startSec - b.startSec;
  });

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

  const outFileName = `sample_promoted.${type}`;
  const outPath = path.join(__dirname, outFileName);
  fs.writeFileSync(outPath, output.trim() + '\n', 'utf8');
  console.log(`[3/3] Success! Saved ready-to-upload file:`);
  console.log(`      ${outPath}\n`);
}

async function run() {
  await processSubtitles('srt');
  await processSubtitles('vtt');
}

run();
