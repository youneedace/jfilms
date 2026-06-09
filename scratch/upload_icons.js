import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const apiKey = fs.readFileSync(path.join(__dirname, '..', 'roblox-key.txt'), 'utf8').trim();
const userId = "10788365555"; // cinurm's user ID from the logs

const icons = [
  { name: "MenuIcon_Shop",    file: "/Users/nic/.gemini/antigravity-ide/brain/331513f0-f9db-44e1-a903-d3862943ba78/icon_shop_1780960130251.png" },
  { name: "MenuIcon_Rebirth", file: "/Users/nic/.gemini/antigravity-ide/brain/331513f0-f9db-44e1-a903-d3862943ba78/icon_rebirth_1780960145606.png" },
  { name: "MenuIcon_Index",   file: "/Users/nic/.gemini/antigravity-ide/brain/331513f0-f9db-44e1-a903-d3862943ba78/icon_index_1780960162196.png" },
  { name: "MenuIcon_Duels",   file: "/Users/nic/.gemini/antigravity-ide/brain/331513f0-f9db-44e1-a903-d3862943ba78/icon_duels_1780960177455.png" },
];

const results = {};

for (const icon of icons) {
  console.log(`\nUploading ${icon.name}...`);
  
  const imageData = fs.readFileSync(icon.file);
  
  const formData = new FormData();
  formData.append('request', JSON.stringify({
    assetType: "Decal",
    displayName: icon.name,
    description: "Menu button icon for Grow A Brainrot",
    creationContext: {
      creator: {
        userId: userId
      }
    }
  }));
  formData.append('fileContent', new Blob([imageData], { type: 'image/png' }), icon.name + '.png');

  const res = await fetch('https://apis.roblox.com/assets/v1/assets', {
    method: 'POST',
    headers: { 'x-api-key': apiKey },
    body: formData
  });

  const text = await res.text();
  console.log(`Status: ${res.status}`);
  console.log(`Response: ${text.slice(0, 300)}`);
  
  try {
    const json = JSON.parse(text);
    if (json.assetId) {
      results[icon.name] = json.assetId;
      console.log(`✅ ${icon.name} → assetId: ${json.assetId}`);
    } else if (json.path) {
      // Poll operation
      console.log(`Operation: ${json.path}`);
      for (let i = 0; i < 30; i++) {
        await new Promise(r => setTimeout(r, 2000));
        const opRes = await fetch(`https://apis.roblox.com/assets/v1/${json.path}`, {
          headers: { 'x-api-key': apiKey }
        });
        const opData = await opRes.json();
        console.log(`  Poll ${i+1}: ${JSON.stringify(opData).slice(0, 150)}`);
        if (opData.done) {
          const assetId = opData.response?.assetId || opData.assetId;
          if (assetId) {
            results[icon.name] = assetId;
            console.log(`✅ ${icon.name} → assetId: ${assetId}`);
          }
          break;
        }
      }
    }
  } catch(e) {
    console.log('Parse error:', e.message);
  }
}

console.log('\n=== RESULTS ===');
console.log(JSON.stringify(results, null, 2));
fs.writeFileSync(path.join(__dirname, 'icon_asset_ids.json'), JSON.stringify(results, null, 2));
console.log('Saved to scratch/icon_asset_ids.json');
