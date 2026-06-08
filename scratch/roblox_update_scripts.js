import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const universeId = "10289169762";
const placeId = "114253008225009";

const leaderstatsScriptId = "154b3d37-96e6-fd98-0a37-890d000009dc";
const mainGameScriptId = "154b3d37-96e6-fd98-0a37-890d000009df";

const apiKeyPath = path.join(__dirname, '..', 'roblox-key.txt');
const apiKey = fs.readFileSync(apiKeyPath, 'utf8').trim();

async function makeRequest(url, method = 'GET', body = null) {
  const options = {
    method,
    headers: {
      "x-api-key": apiKey
    }
  };
  if (body) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  
  const res = await fetch(url, options);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  return res.json();
}

async function pollOperation(operationPath) {
  const url = `https://apis.roblox.com/cloud/v2/${operationPath}`;
  while (true) {
    const data = await makeRequest(url);
    if (data.done) {
      if (data.error) {
        throw new Error(`Operation failed: ${JSON.stringify(data.error)}`);
      }
      return data.response;
    }
    await new Promise(r => setTimeout(r, 1000));
  }
}

async function updateScript(instanceId, sourceCode) {
  const url = `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances/${instanceId}`;
  
  const body = {
    "engineInstance": {
      "Id": instanceId,
      "Details": {
        "Script": {
          "Source": sourceCode
        }
      }
    }
  };
  
  console.log(`Sending PATCH request to update script ${instanceId}...`);
  const op = await makeRequest(url, 'PATCH', body);
  console.log(`Operation initiated: ${op.path}`);
  return pollOperation(op.path);
}

const leaderstatsSource = `
local DataStoreService = game:GetService("DataStoreService")
local BrainrotStore = DataStoreService:GetDataStore("BrainrotDataStore_v1")
local HttpService = game:GetService("HttpService")

local function getInventoryTools(player)
	local toolsList = {}
	local character = player.Character
	
	local function checkContainer(container)
		if not container then return end
		for _, child in ipairs(container:GetChildren()) do
			if child:IsA("Tool") then
				if child.Name == "DragonEgg" then
					table.insert(toolsList, {
						Type = "Egg",
						Rarity = child:GetAttribute("Rarity") or "Common"
					})
				elseif child.Name == "TinyDragon" then
					table.insert(toolsList, {
						Type = "Pet",
						Rarity = child:GetAttribute("Rarity") or "Common",
						Stage = child:GetAttribute("Stage") or 2,
						Growth = child:GetAttribute("Growth") or 0,
						Mutation = child:GetAttribute("Mutation") or "None"
					})
				end
			end
		end
	end
	
	checkContainer(player:FindFirstChild("Backpack"))
	checkContainer(character)
	return toolsList
end

local function getPlacedPets(player)
	local placedList = {}
	local gardenArea = workspace:FindFirstChild("GardenArea")
	if gardenArea then
		for g = 1, 6 do
			local gardenPlot = workspace:FindFirstChild("PremiumGarden") and workspace.PremiumGarden:FindFirstChild("GardenPlot_" .. g)
			if gardenPlot and gardenPlot:GetAttribute("Owner") == player.Name then
				for p = 1, 4 do
					local plotIndex = (g - 1) * 4 + p
					local pl = gardenArea:FindFirstChild("SoilPlot_" .. plotIndex)
					if pl then
						local pet = pl:FindFirstChild("HatchedPetBlock")
						if pet then
							table.insert(placedList, {
								PlotNum = p,
								Rarity = pet:GetAttribute("Rarity") or "Common",
								Stage = pet:GetAttribute("Stage") or 2,
								Growth = pet:GetAttribute("Growth") or 0,
								Mutation = pet:GetAttribute("Mutation") or "None"
							})
						end
					end
				end
			end
		end
	end
	return placedList
end

game.Players.PlayerAdded:Connect(function(player)
	local leaderstats = Instance.new("Folder")
	leaderstats.Name = "leaderstats"
	leaderstats.Parent = player

	local brainrot = Instance.new("IntValue")
	brainrot.Name = "Brainrot"
	brainrot.Value = 0
	brainrot.Parent = leaderstats

	local rebirths = Instance.new("IntValue")
	rebirths.Name = "Rebirths"
	rebirths.Value = 0
	rebirths.Parent = leaderstats

	-- Load saved data
	local dataKey = "Player_" .. player.UserId
	local success, savedData = pcall(function()
		return BrainrotStore:GetAsync(dataKey)
	end)

	if success and savedData then
		brainrot.Value = savedData.Brainrot or 0
		rebirths.Value = savedData.Rebirths or 0
		player:SetAttribute("GrowthSpeedUpgrade", savedData.GrowthSpeedUpgrade or false)
		player:SetAttribute("DoubleRewardsUpgrade", savedData.DoubleRewardsUpgrade or false)
		
		local unlocked = savedData.PlotsUnlocked or {1}
		for _, idx in ipairs(unlocked) do
			player:SetAttribute("PlotUnlocked_" .. idx, true)
		end
		
		-- Load persistence attributes
		local toolsList = savedData.InventoryTools or {}
		local placedPets = savedData.PlacedPets or {}
		local lastLeaveTime = savedData.LastLeaveTime or 0
		
		player:SetAttribute("SavedToolsData", HttpService:JSONEncode(toolsList))
		player:SetAttribute("SavedPlacedPetsData", HttpService:JSONEncode(placedPets))
		player:SetAttribute("SavedLastLeaveTime", lastLeaveTime)
		
		print("Loaded data for player: " .. player.Name)
	else
		player:SetAttribute("GrowthSpeedUpgrade", false)
		player:SetAttribute("DoubleRewardsUpgrade", false)
		player:SetAttribute("PlotUnlocked_1", true) -- Plot 1 is unlocked by default
		
		player:SetAttribute("SavedToolsData", HttpService:JSONEncode({}))
		player:SetAttribute("SavedPlacedPetsData", HttpService:JSONEncode({}))
		player:SetAttribute("SavedLastLeaveTime", 0)
		
		print("No saved data found for player: " .. player.Name)
	end
end)

-- Auto-save on leave
game.Players.PlayerRemoving:Connect(function(player)
	local leaderstats = player:FindFirstChild("leaderstats")
	if leaderstats then
		local brainrot = leaderstats:FindFirstChild("Brainrot")
		local rebirths = leaderstats:FindFirstChild("Rebirths")
		
		if brainrot and rebirths then
			local plotsList = {}
			for idx = 1, 4 do
				if player:GetAttribute("PlotUnlocked_" .. idx) then
					table.insert(plotsList, idx)
				end
			end
			
			local toolsList = getInventoryTools(player)
			local placedList = getPlacedPets(player)
			
			local dataKey = "Player_" .. player.UserId
			local dataToSave = {
				Brainrot = brainrot.Value,
				Rebirths = rebirths.Value,
				GrowthSpeedUpgrade = player:GetAttribute("GrowthSpeedUpgrade") or false,
				DoubleRewardsUpgrade = player:GetAttribute("DoubleRewardsUpgrade") or false,
				PlotsUnlocked = plotsList,
				InventoryTools = toolsList,
				PlacedPets = placedList,
				LastLeaveTime = os.time()
			}
			
			pcall(function()
				BrainrotStore:SetAsync(dataKey, dataToSave)
			end)
			print("Saved data for player: " .. player.Name)
		end
	end
end)

-- Save on close
game:BindToClose(function()
	for _, player in ipairs(game.Players:GetPlayers()) do
		local leaderstats = player:FindFirstChild("leaderstats")
		if leaderstats then
			local brainrot = leaderstats:FindFirstChild("Brainrot")
			local rebirths = leaderstats:FindFirstChild("Rebirths")
			if brainrot and rebirths then
				local plotsList = {}
				for idx = 1, 4 do
					if player:GetAttribute("PlotUnlocked_" .. idx) then
						table.insert(plotsList, idx)
					end
				end
				
				local toolsList = getInventoryTools(player)
				local placedList = getPlacedPets(player)
				
				local dataKey = "Player_" .. player.UserId
				local dataToSave = {
					Brainrot = brainrot.Value,
					Rebirths = rebirths.Value,
					GrowthSpeedUpgrade = player:GetAttribute("GrowthSpeedUpgrade") or false,
					DoubleRewardsUpgrade = player:GetAttribute("DoubleRewardsUpgrade") or false,
					PlotsUnlocked = plotsList,
					InventoryTools = toolsList,
					PlacedPets = placedList,
					LastLeaveTime = os.time()
				}
				pcall(function()
					BrainrotStore:SetAsync(dataKey, dataToSave)
				end)
			end
		end
	end
end)
`.trim();

const mainGameSource = fs.readFileSync(path.join(__dirname, 'temp_maingame.lua'), 'utf8');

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
    console.log("Starting code deployment...");
    
    console.log("Validating Leaderstats syntax...");
    validateLuaCode("Leaderstats", leaderstatsSource);
    
    console.log("Validating MainGame syntax...");
    validateLuaCode("MainGame", mainGameSource);
    
    console.log("Syntax validation passed. Deploying...");
    
    console.log("\n--- Deploying Leaderstats Code ---");
    const leaderstatsResult = await updateScript(leaderstatsScriptId, leaderstatsSource);
    console.log("Leaderstats script updated successfully!");
    
    console.log("\n--- Deploying MainGame Code ---");
    const mainGameResult = await updateScript(mainGameScriptId, mainGameSource);
    console.log("MainGame script updated successfully!");
    
    console.log("\nDeployment completed successfully!");
  } catch (err) {
    console.error("Deployment failed:", err.message || err);
  }
}

run();
