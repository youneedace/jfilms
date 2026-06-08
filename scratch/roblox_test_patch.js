import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const universeId = "10289169762";
const placeId = "114253008225009";
const scriptId = "154b3d37-96e6-fd98-0a37-890d000009dc"; // Leaderstats script ID

const apiKeyPath = path.join(__dirname, '..', 'roblox-key.txt');
const apiKey = fs.readFileSync(apiKeyPath, 'utf8').trim();

async function makeRequest(url, method, body) {
  const res = await fetch(url, {
    method,
    headers: {
      "x-api-key": apiKey,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });
  console.log(`URL: ${url}`);
  console.log(`HTTP Status: ${res.status}`);
  const text = await res.text();
  console.log(`Response text:`, text);
}

async function run() {
  // Try 1: JSON body containing engineInstance without updateMask
  console.log("--- Attempt 1: body with engineInstance.Details.Script.Source ---");
  await makeRequest(
    `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances/${scriptId}`,
    'PATCH',
    {
      engineInstance: {
        Id: scriptId,
        Details: {
          Script: {
            Source: "print('Attempt 1')"
          }
        }
      }
    }
  );

  // Try 2: Body with engineInstance and updateMask in URL
  console.log("\n--- Attempt 2: body with engineInstance and updateMask in URL ---");
  await makeRequest(
    `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances/${scriptId}?updateMask=engineInstance.Details.Script.Source`,
    'PATCH',
    {
      engineInstance: {
        Id: scriptId,
        Details: {
          Script: {
            Source: "print('Attempt 2')"
          }
        }
      }
    }
  );
}

run();
