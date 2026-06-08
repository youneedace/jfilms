-- Rebirth UI System
-- Put this LocalScript in StarterGui

local player = game.Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")

-- Create ScreenGui
local screenGui = Instance.new("ScreenGui")
screenGui.Name = "RebirthUI"
screenGui.ResetOnSpawn = false
screenGui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
screenGui.Parent = playerGui

-- Main Frame (hidden by default)
local mainFrame = Instance.new("Frame")
mainFrame.Name = "MainFrame"
mainFrame.Size = UDim2.new(0, 950, 0, 680)
mainFrame.Position = UDim2.new(0.5, 0, 0.5, 0)
mainFrame.AnchorPoint = Vector2.new(0.5, 0.5)
mainFrame.BackgroundColor3 = Color3.fromRGB(70, 85, 95)
mainFrame.BorderSizePixel = 0
mainFrame.Visible = false
mainFrame.Parent = screenGui

local mainCorner = Instance.new("UICorner")
mainCorner.CornerRadius = UDim.new(0, 12)
mainCorner.Parent = mainFrame

-- Header
local header = Instance.new("Frame")
header.Size = UDim2.new(1, 0, 0, 90)
header.BackgroundColor3 = Color3.fromRGB(60, 75, 85)
header.BorderSizePixel = 0
header.Parent = mainFrame

local headerCorner = Instance.new("UICorner")
headerCorner.CornerRadius = UDim.new(0, 12)
headerCorner.Parent = header

local title = Instance.new("TextLabel")
title.Size = UDim2.new(0, 400, 1, 0)
title.Position = UDim2.new(0, 30, 0, 0)
title.BackgroundTransparency = 1
title.Text = "REBIRTH"
title.TextColor3 = Color3.fromRGB(255, 255, 255)
title.TextSize = 60
title.Font = Enum.Font.GothamBold
title.TextXAlignment = Enum.TextXAlignment.Left
title.TextStrokeTransparency = 0.5
title.Parent = header

-- Close Button
local closeBtn = Instance.new("TextButton")
closeBtn.Size = UDim2.new(0, 70, 0, 70)
closeBtn.Position = UDim2.new(1, -80, 0, 10)
closeBtn.BackgroundColor3 = Color3.fromRGB(180, 30, 30)
closeBtn.Text = "X"
closeBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
closeBtn.TextSize = 40
closeBtn.Font = Enum.Font.GothamBold
closeBtn.Parent = header

local closeCorner = Instance.new("UICorner")
closeCorner.CornerRadius = UDim.new(0, 8)
closeCorner.Parent = closeBtn

-- Warning Text
local warningText = Instance.new("TextLabel")
warningText.Size = UDim2.new(1, -60, 0, 50)
warningText.Position = UDim2.new(0, 30, 0, 100)
warningText.BackgroundTransparency = 1
warningText.Text = "[WARNING] You will lose all Cash and Brainrot characters you own when you rebirth"
warningText.TextColor3 = Color3.fromRGB(255, 60, 60)
warningText.TextSize = 20
warningText.Font = Enum.Font.GothamBold
warningText.TextWrapped = true
warningText.Parent = mainFrame

-- Unlock Section Title
local unlockTitle = Instance.new("TextLabel")
unlockTitle.Size = UDim2.new(1, -60, 0, 40)
unlockTitle.Position = UDim2.new(0, 30, 0, 160)
unlockTitle.BackgroundTransparency = 1
unlockTitle.Text = "You Will Unlock:"
unlockTitle.TextColor3 = Color3.fromRGB(255, 255, 100)
unlockTitle.TextSize = 28
unlockTitle.Font = Enum.Font.GothamBold
unlockTitle.TextXAlignment = Enum.TextXAlignment.Left
unlockTitle.Parent = mainFrame

-- Rewards Container
local rewardsFrame = Instance.new("Frame")
rewardsFrame.Size = UDim2.new(1, -60, 0, 120)
rewardsFrame.Position = UDim2.new(0, 30, 0, 210)
rewardsFrame.BackgroundTransparency = 1
rewardsFrame.Parent = mainFrame

local rewardsLayout = Instance.new("UIListLayout")
rewardsLayout.FillDirection = Enum.FillDirection.Horizontal
rewardsLayout.HorizontalAlignment = Enum.HorizontalAlignment.Center
rewardsLayout.Padding = UDim.new(0, 15)
rewardsLayout.Parent = rewardsFrame

-- Reward Cards
local rewards = {
	{name = "MULTI", value = "x3", icon = "🔺", color = Color3.fromRGB(80, 140, 80)},
	{name = "CASH", value = "$50K", icon = "💵", color = Color3.fromRGB(80, 160, 80)},
	{name = "LOCK BASE", value = "+10 Sec", icon = "🔒", color = Color3.fromRGB(100, 120, 80)},
	{name = "Slot", value = "+1", icon = "📦", color = Color3.fromRGB(90, 110, 90)},
	{name = "EMERALD SLAP", value = "", icon = "⚡", color = Color3.fromRGB(70, 180, 70)},
	{name = "INVISIBILITY CLOAK", value = "", icon = "👻", color = Color3.fromRGB(60, 70, 80)},
	{name = "BOOGIE BOMB", value = "", icon = "💣", color = Color3.fromRGB(140, 100, 180)}
}

for _, reward in ipairs(rewards) do
	local card = Instance.new("Frame")
	card.Size = UDim2.new(0, 120, 0, 110)
	card.BackgroundColor3 = reward.color
	card.BorderSizePixel = 0
	card.Parent = rewardsFrame
	
	local cardCorner = Instance.new("UICorner")
	cardCorner.CornerRadius = UDim.new(0, 8)
	cardCorner.Parent = card
	
	local nameLabel = Instance.new("TextLabel")
	nameLabel.Size = UDim2.new(1, 0, 0, 25)
	nameLabel.BackgroundTransparency = 1
	nameLabel.Text = reward.name
	nameLabel.TextColor3 = Color3.fromRGB(255, 255, 255)
	nameLabel.TextSize = 14
	nameLabel.Font = Enum.Font.GothamBold
	nameLabel.TextStrokeTransparency = 0.5
	nameLabel.Parent = card
	
	local iconLabel = Instance.new("TextLabel")
	iconLabel.Size = UDim2.new(1, 0, 0, 50)
	iconLabel.Position = UDim2.new(0, 0, 0, 30)
	iconLabel.BackgroundTransparency = 1
	iconLabel.Text = reward.icon
	iconLabel.TextSize = 40
	iconLabel.Parent = card
	
	local valueLabel = Instance.new("TextLabel")
	valueLabel.Size = UDim2.new(1, 0, 0, 25)
	valueLabel.Position = UDim2.new(0, 0, 1, -25)
	valueLabel.BackgroundTransparency = 1
	valueLabel.Text = reward.value
	valueLabel.TextColor3 = Color3.fromRGB(255, 255, 255)
	valueLabel.TextSize = 16
	valueLabel.Font = Enum.Font.GothamBold
	valueLabel.TextStrokeTransparency = 0.5
	valueLabel.Parent = card
end

-- Requirements Title
local reqTitle = Instance.new("TextLabel")
reqTitle.Size = UDim2.new(1, -60, 0, 40)
reqTitle.Position = UDim2.new(0, 30, 0, 350)
reqTitle.BackgroundTransparency = 1
reqTitle.Text = "Requirements:"
reqTitle.TextColor3 = Color3.fromRGB(255, 255, 100)
reqTitle.TextSize = 28
reqTitle.Font = Enum.Font.GothamBold
reqTitle.TextXAlignment = Enum.TextXAlignment.Left
reqTitle.Parent = mainFrame

-- Requirements Display
local reqDisplay = Instance.new("Frame")
reqDisplay.Size = UDim2.new(1, -60, 0, 140)
reqDisplay.Position = UDim2.new(0, 30, 0, 400)
reqDisplay.BackgroundColor3 = Color3.fromRGB(90, 110, 120)
reqDisplay.BorderSizePixel = 0
reqDisplay.Parent = mainFrame

local reqCorner = Instance.new("UICorner")
reqCorner.CornerRadius = UDim.new(0, 8)
reqCorner.Parent = reqDisplay

local reqAmount = Instance.new("TextLabel")
reqAmount.Size = UDim2.new(1, 0, 0, 50)
reqAmount.Position = UDim2.new(0, 0, 0, 10)
reqAmount.BackgroundTransparency = 1
reqAmount.Text = "$ 35M / $ 35M"
reqAmount.TextColor3 = Color3.fromRGB(150, 255, 150)
reqAmount.TextSize = 32
reqAmount.Font = Enum.Font.GothamBold
reqAmount.Parent = reqDisplay

-- Pet Requirements (example pets)
local petFrame = Instance.new("Frame")
petFrame.Size = UDim2.new(1, -20, 0, 70)
petFrame.Position = UDim2.new(0, 10, 0, 60)
petFrame.BackgroundTransparency = 1
petFrame.Parent = reqDisplay

local petLayout = Instance.new("UIListLayout")
petLayout.FillDirection = Enum.FillDirection.Horizontal
petLayout.HorizontalAlignment = Enum.HorizontalAlignment.Center
petLayout.Padding = UDim.new(0, 10)
petLayout.Parent = petFrame

for i = 1, 2 do
	local petCard = Instance.new("Frame")
	petCard.Size = UDim2.new(0, 140, 0, 70)
	petCard.BackgroundColor3 = Color3.fromRGB(255, 255, 100)
	petCard.Parent = petFrame
	
	local petCorner = Instance.new("UICorner")
	petCorner.CornerRadius = UDim.new(0, 6)
	petCorner.Parent = petCard
	
	local petName = Instance.new("TextLabel")
	petName.Size = UDim2.new(1, 0, 0.5, 0)
	petName.BackgroundTransparency = 1
	petName.Text = i == 1 and "Chef Crabracadabra" or "Clarbo Fruttodrillo"
	petName.TextColor3 = Color3.fromRGB(0, 0, 0)
	petName.TextSize = 12
	petName.Font = Enum.Font.GothamBold
	petName.Parent = petCard
	
	local checkmark = Instance.new("TextLabel")
	checkmark.Size = UDim2.new(1, 0, 0.5, 0)
	checkmark.Position = UDim2.new(0, 0, 0.5, 0)
	checkmark.BackgroundTransparency = 1
	checkmark.Text = "✓"
	checkmark.TextColor3 = Color3.fromRGB(0, 200, 0)
	checkmark.TextSize = 30
	checkmark.Font = Enum.Font.GothamBold
	checkmark.Parent = petCard
end

-- Rebirth Button
local rebirthBtn = Instance.new("TextButton")
rebirthBtn.Size = UDim2.new(0, 340, 0, 70)
rebirthBtn.Position = UDim2.new(0.5, 0, 1, -90)
rebirthBtn.AnchorPoint = Vector2.new(0.5, 0)
rebirthBtn.BackgroundColor3 = Color3.fromRGB(255, 200, 50)
rebirthBtn.Text = "Rebirth"
rebirthBtn.TextColor3 = Color3.fromRGB(0, 0, 0)
rebirthBtn.TextSize = 36
rebirthBtn.Font = Enum.Font.GothamBold
rebirthBtn.TextStrokeTransparency = 0.7
rebirthBtn.Parent = mainFrame

local btnCorner = Instance.new("UICorner")
btnCorner.CornerRadius = UDim.new(0, 10)
btnCorner.Parent = rebirthBtn

-- Button Functions
closeBtn.MouseButton1Click:Connect(function()
	mainFrame.Visible = false
end)

rebirthBtn.MouseButton1Click:Connect(function()
	local rebirthEvent = game.ReplicatedStorage:FindFirstChild("RebirthRequest")
	if rebirthEvent then
		rebirthEvent:FireServer()
	end
end)

-- Open UI function (call this from a button in your game)
_G.OpenRebirthUI = function()
	mainFrame.Visible = true
	
	-- Update requirements
	local stats = player:FindFirstChild("leaderstats")
	if stats then
		local brainrot = stats:FindFirstChild("Brainrot")
		local rebirths = stats:FindFirstChild("Rebirths")
		if brainrot and rebirths then
			local price = 50000 * math.pow(3, rebirths.Value)
			reqAmount.Text = "$ " .. brainrot.Value .. " / $ " .. price
			
			if brainrot.Value >= price then
				reqAmount.TextColor3 = Color3.fromRGB(150, 255, 150)
			else
				reqAmount.TextColor3 = Color3.fromRGB(255, 100, 100)
			end
		end
	end
end

print("[Rebirth UI] Loaded! Call _G.OpenRebirthUI() to open")
