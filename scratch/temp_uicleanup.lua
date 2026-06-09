-- UICleanup LocalScript
-- Place in StarterGui
-- Removes: stats bar, Lucky Mutation banner, Rebirth button from dock

local Players   = game:GetService("Players")
local player    = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")

-- Exact names confirmed from output logs
local REMOVE_FROM_INVENTORY_GUI = {
	"RebirthButton",       -- ⚡ Rebirth button in dock
	"RebirthConfirmFrame", -- Rebirth popup
	"CustomStatsBar",      -- 🧠 stats bar (brainrot / rebirths / per sec)
	"MutationBanner",      -- Lucky Mutation banner (name TBD)
	"LuckyMutationFrame",
	"EventBanner",
}

local function cleanGui(gui)
	task.wait(0.2)
	for _, name in ipairs(REMOVE_FROM_INVENTORY_GUI) do
		local el = gui:FindFirstChild(name, true)
		if el then
			el:Destroy()
			print("[UICleanup] Removed:", name)
		end
	end
end

-- Clean existing gui on load
local existing = playerGui:FindFirstChild("CustomInventoryGui")
if existing then task.spawn(cleanGui, existing) end

-- Clean on create (respawn etc.)
playerGui.ChildAdded:Connect(function(child)
	if child.Name == "CustomInventoryGui" then
		task.spawn(cleanGui, child)
	end
end)

print("[UICleanup] Loaded!")
