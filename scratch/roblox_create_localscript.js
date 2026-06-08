import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const universeId = "10289169762";
const placeId = "114253008225009";
const apiKeyPath = path.join(__dirname, '..', 'roblox-key.txt');
const apiKey = fs.readFileSync(apiKeyPath, 'utf8').trim();

const scsId = "70a9e515-8ec2-4271-0a37-8236000003be"; // StarterCharacterScripts

const BASE = `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}`;

async function makeRequest(url, method = 'GET', body = null) {
  const options = { method, headers: { "x-api-key": apiKey } };
  if (body) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  const res = await fetch(url, options);
  const text = await res.text();
  console.log(`${method} ${res.status}: ${text.substring(0, 500)}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text}`);
  return JSON.parse(text);
}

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

const localScriptSource = `-- EggCarryController: Two-handed egg carry + E key drop
local RunService = game:GetService("RunService")
local UIS = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local player = game.Players.LocalPlayer
local character = script.Parent

local carrying = false
local inputConn = nil

local function startCarrying()
    if carrying then return end
    carrying = true
    RunService:BindToRenderStep("EggCarryArms", Enum.RenderPriority.Character.Value + 1, function()
        if not carrying then return end
        local upperTorso = character:FindFirstChild("UpperTorso")
        if upperTorso then
            local rs = upperTorso:FindFirstChild("RightShoulder")
            local ls = upperTorso:FindFirstChild("LeftShoulder")
            if rs then rs.Transform = CFrame.Angles(math.rad(-50), math.rad(-20), math.rad(15)) end
            if ls then ls.Transform = CFrame.Angles(math.rad(-50), math.rad(20), math.rad(-15)) end
            local rla = character:FindFirstChild("RightLowerArm")
            if rla then
                local re = rla:FindFirstChild("RightElbow")
                if re then re.Transform = CFrame.Angles(math.rad(-30), 0, 0) end
            end
            local lla = character:FindFirstChild("LeftLowerArm")
            if lla then
                local le = lla:FindFirstChild("LeftElbow")
                if le then le.Transform = CFrame.Angles(math.rad(-30), 0, 0) end
            end
        else
            local torso = character:FindFirstChild("Torso")
            if torso then
                local rs = torso:FindFirstChild("Right Shoulder")
                local ls = torso:FindFirstChild("Left Shoulder")
                if rs then rs.Transform = CFrame.Angles(math.rad(-50), 0, math.rad(15)) end
                if ls then ls.Transform = CFrame.Angles(math.rad(-50), 0, math.rad(-15)) end
            end
        end
    end)
    inputConn = UIS.InputBegan:Connect(function(input, gameProcessed)
        if gameProcessed then return end
        if input.KeyCode == Enum.KeyCode.E then
            local dropEvent = ReplicatedStorage:FindFirstChild("EggDropRequest")
            if dropEvent then dropEvent:FireServer() end
        end
    end)
end

local function stopCarrying()
    if not carrying then return end
    carrying = false
    pcall(function() RunService:UnbindFromRenderStep("EggCarryArms") end)
    if inputConn then inputConn:Disconnect() inputConn = nil end
end

character.ChildAdded:Connect(function(child)
    if child:IsA("Tool") and child.Name == "DragonEgg" then
        task.wait(0.1)
        startCarrying()
        child.AncestryChanged:Connect(function(_, newParent)
            if newParent ~= character then stopCarrying() end
        end)
    end
end)
for _, child in ipairs(character:GetChildren()) do
    if child:IsA("Tool") and child.Name == "DragonEgg" then startCarrying() end
end`;

async function run() {
  try {
    // Try method 1: POST to instances endpoint with parent in body
    console.log("=== Method 1: POST to /instances with parent ===");
    const url1 = `${BASE}/instances`;
    try {
      const body1 = {
        parent: `universes/${universeId}/places/${placeId}/instances/${scsId}`,
        engineInstance: {
          Name: "EggCarryController",
          Details: {
            LocalScript: {
              Source: localScriptSource
            }
          }
        }
      };
      const result1 = await makeRequest(url1, 'POST', body1);
      const opResult = await pollOperation(result1.path);
      console.log("Success!", JSON.stringify(opResult).substring(0, 200));
      return;
    } catch (e) {
      console.log("Method 1 failed:", e.message.substring(0, 200));
    }

    // Try method 2: POST with different body format  
    console.log("\n=== Method 2: POST with class type ===");
    try {
      const body2 = {
        parent: `universes/${universeId}/places/${placeId}/instances/${scsId}`,
        engineInstance: {
          type: "LocalScript",
          Name: "EggCarryController",
          Details: {
            LocalScript: {
              Source: localScriptSource
            }
          }
        }
      };
      const result2 = await makeRequest(url1, 'POST', body2);
      const opResult2 = await pollOperation(result2.path);
      console.log("Success!", JSON.stringify(opResult2).substring(0, 200));
      return;
    } catch (e) {
      console.log("Method 2 failed:", e.message.substring(0, 200));
    }

    // Try method 3: Using the v1 API  
    console.log("\n=== Method 3: Trying v1 API format ===");
    const url3 = `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances?parent=universes/${universeId}/places/${placeId}/instances/${scsId}`;
    try {
      const body3 = {
        engineInstance: {
          Name: "EggCarryController",
          Details: {
            LocalScript: {
              Source: localScriptSource
            }
          }
        }
      };
      const result3 = await makeRequest(url3, 'POST', body3);
      const opResult3 = await pollOperation(result3.path);
      console.log("Success!", JSON.stringify(opResult3).substring(0, 200));
      return;
    } catch (e) {
      console.log("Method 3 failed:", e.message.substring(0, 200));
    }

    console.log("\nAll methods failed. The API WAF is blocking instance creation.");
    console.log("Will try alternative approach...");
  } catch (err) {
    console.error("Fatal error:", err.message);
  }
}

run();
