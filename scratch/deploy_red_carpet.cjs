const fs = require('fs');
const path = require('path');

const universeId = "10289169762";
const placeId = "114253008225009";
const workspaceId = "70a9e515-8ec2-4271-0a37-823600000000"; // Workspace root

const apiKeyPath = path.join(__dirname, '..', 'roblox-key.txt');
const apiKey = fs.readFileSync(apiKeyPath, 'utf8').trim();

const BASE = `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}`;

async function makeRequest(url, method = 'GET', body = null) {
  const options = {
    method,
    headers: {
      'x-api-key': apiKey,
      'Content-Type': 'application/json'
    }
  };
  if (body) options.body = JSON.stringify(body);

  const res = await fetch(url, options);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  return res.json();
}

async function pollOperation(operationPath) {
  const url = `https://apis.roblox.com${operationPath}`;
  let done = false;
  let result = null;

  while (!done) {
    const res = await makeRequest(url);
    done = res.done;
    if (done) {
      result = res.response;
    } else {
      await new Promise(r => setTimeout(r, 1000));
    }
  }
  return result;
}

async function createPart(name, size, position, color, material) {
  console.log(`Creating ${name}...`);
  
  const url = `${BASE}/instances`;
  const body = {
    parent: `universes/${universeId}/places/${placeId}/instances/${workspaceId}`,
    engineInstance: {
      Name: name,
      Details: {
        Part: {
          Size: {
            X: size[0],
            Y: size[1],
            Z: size[2]
          },
          CFrame: {
            Position: {
              X: position[0],
              Y: position[1],
              Z: position[2]
            }
          },
          Color: {
            R: color[0] / 255,
            G: color[1] / 255,
            B: color[2] / 255
          },
          Material: material,
          Anchored: true,
          CanCollide: false,
          TopSurface: "Smooth",
          BottomSurface: "Smooth"
        }
      }
    }
  };

  try {
    const op = await makeRequest(url, 'POST', body);
    const result = await pollOperation(op.path);
    console.log(`✅ ${name} created!`);
    return result;
  } catch (err) {
    console.error(`❌ Failed to create ${name}:`, err.message);
    return null;
  }
}

async function deployRedCarpet() {
  console.log("=== Deploying Red Carpet to Roblox ===\n");

  // Main red carpet
  const carpet = await createPart(
    "RedCarpet",
    [40, 0.2, 300],  // width, height, length
    [0, 2.1, 0],      // position
    [190, 35, 35],    // bright red
    "Fabric"
  );

  await new Promise(r => setTimeout(r, 2000));

  // Left border
  const leftBorder = await createPart(
    "CarpetBorderLeft",
    [1, 0.3, 300],
    [-20, 2.1, 0],
    [120, 20, 20],    // dark red
    "Fabric"
  );

  await new Promise(r => setTimeout(r, 2000));

  // Right border
  const rightBorder = await createPart(
    "CarpetBorderRight",
    [1, 0.3, 300],
    [20, 2.1, 0],
    [120, 20, 20],    // dark red
    "Fabric"
  );

  console.log("\n=== Deployment Complete ===");
  if (carpet && leftBorder && rightBorder) {
    console.log("🎉 Red carpet with borders deployed!");
  } else {
    console.log("⚠️ Some parts failed to deploy");
  }
}

deployRedCarpet().catch(console.error);
