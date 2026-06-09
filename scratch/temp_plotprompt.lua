-- PlotPromptController LocalScript
-- Place in StarterGui (or StarterPlayerScripts)
-- Hides "Plant Seed" prompts unless the local player has an egg equipped

local Players  = game:GetService("Players")
local player   = Players.LocalPlayer

local EGG_TOOLS = { "DragonEgg", "TinyDragon" }

local function hasEgg()
	local char = player.Character
	if not char then return false end
	for _, name in ipairs(EGG_TOOLS) do
		if char:FindFirstChild(name) then return true end
	end
	return false
end

local function setPlotPrompts(enabled)
	for _, obj in ipairs(workspace:GetDescendants()) do
		if obj:IsA("ProximityPrompt") and obj.Name == "EggPlacePrompt" then
			obj.Enabled = enabled
		end
	end
end

-- Also catch any new plots added after this script runs
workspace.DescendantAdded:Connect(function(obj)
	if obj:IsA("ProximityPrompt") and obj.Name == "EggPlacePrompt" then
		obj.Enabled = hasEgg()
	end
end)

local function onCharacterAdded(char)
	-- Disable on spawn (no egg yet)
	setPlotPrompts(false)

	-- Enable when egg is equipped
	char.ChildAdded:Connect(function(child)
		for _, name in ipairs(EGG_TOOLS) do
			if child.Name == name then
				setPlotPrompts(true)
				return
			end
		end
	end)

	-- Disable when egg is put away
	char.ChildRemoved:Connect(function(child)
		for _, name in ipairs(EGG_TOOLS) do
			if child.Name == name then
				task.wait(0.05)  -- small delay so swap doesn't flicker
				setPlotPrompts(hasEgg())
				return
			end
		end
	end)

	-- Sync after a short wait in case tools load late
	task.wait(0.3)
	setPlotPrompts(hasEgg())
end

player.CharacterAdded:Connect(onCharacterAdded)
if player.Character then
	onCharacterAdded(player.Character)
end

print("[PlotPromptController] Loaded!")
