-- Index/Collection UI System
-- Put this LocalScript in StarterGui

local player = game.Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")

-- Create ScreenGui
local screenGui = Instance.new("ScreenGui")
screenGui.Name = "IndexUI"
screenGui.ResetOnSpawn = false
screenGui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
screenGui.Parent = playerGui

-- Main Frame (hidden by default)
local mainFrame = Instance.new("Frame")
mainFrame.Name = "MainFrame"
mainFrame.Size = UDim2.new(0, 1100, 0, 750)
mainFrame.Position = UDim2.new(0.5, 0, 0.5, 0)
mainFrame.AnchorPoint = Vector2.new(0.5, 0.5)
mainFrame.BackgroundColor3 = Color3.fromRGB(65, 75, 85)
mainFrame.BorderSizePixel = 0
mainFrame.Visible = false
mainFrame.Parent = screenGui

local mainCorner = Instance.new("UICorner")
mainCorner.CornerRadius = UDim.new(0, 12)
mainCorner.Parent = mainFrame

-- Header
local header = Instance.new("Frame")
header.Size = UDim2.new(1, 0, 0, 80)
header.BackgroundColor3 = Color3.fromRGB(55, 65, 75)
header.BorderSizePixel = 0
header.Parent = mainFrame

local headerCorner = Instance.new("UICorner")
headerCorner.CornerRadius = UDim.new(0, 12)
headerCorner.Parent = header

local title = Instance.new("TextLabel")
title.Size = UDim2.new(0, 300, 1, 0)
title.Position = UDim2.new(0, 25, 0, 0)
title.BackgroundTransparency = 1
title.Text = "INDEX"
title.TextColor3 = Color3.fromRGB(255, 255, 255)
title.TextSize = 50
title.Font = Enum.Font.GothamBold
title.TextXAlignment = Enum.TextXAlignment.Left
title.TextStrokeTransparency = 0.5
title.Parent = header

-- Close Button
local closeBtn = Instance.new("TextButton")
closeBtn.Size = UDim2.new(0, 60, 0, 60)
closeBtn.Position = UDim2.new(1, -70, 0, 10)
closeBtn.BackgroundColor3 = Color3.fromRGB(180, 30, 30)
closeBtn.Text = "X"
closeBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
closeBtn.TextSize = 36
closeBtn.Font = Enum.Font.GothamBold
closeBtn.Parent = header

local closeCorner = Instance.new("UICorner")
closeCorner.CornerRadius = UDim.new(0, 8)
closeCorner.Parent = closeBtn

-- Category Tabs Container
local tabsFrame = Instance.new("Frame")
tabsFrame.Size = UDim2.new(1, -40, 0, 60)
tabsFrame.Position = UDim2.new(0, 20, 0, 90)
tabsFrame.BackgroundTransparency = 1
tabsFrame.Parent = mainFrame

local tabsLayout = Instance.new("UIListLayout")
tabsLayout.FillDirection = Enum.FillDirection.Horizontal
tabsLayout.HorizontalAlignment = Enum.HorizontalAlignment.Left
tabsLayout.Padding = UDim.new(0, 10)
tabsLayout.Parent = tabsFrame

-- Categories
local categories = {
	{name = "Normal", color = Color3.fromRGB(140, 140, 140)},
	{name = "Gold", color = Color3.fromRGB(255, 215, 0)},
	{name = "Diamond", color = Color3.fromRGB(100, 200, 255)},
	{name = "Rainbow", color = Color3.fromRGB(255, 100, 200)},
	{name = "Cyber", color = Color3.fromRGB(0, 255, 200)}
}

local selectedCategory = "Normal"
local categoryButtons = {}

for _, cat in ipairs(categories) do
	local btn = Instance.new("TextButton")
	btn.Size = UDim2.new(0, 180, 0, 50)
	btn.BackgroundColor3 = cat.color
	btn.Text = cat.name
	btn.TextColor3 = Color3.fromRGB(255, 255, 255)
	btn.TextSize = 24
	btn.Font = Enum.Font.GothamBold
	btn.TextStrokeTransparency = 0.5
	btn.Parent = tabsFrame
	
	local btnCorner = Instance.new("UICorner")
	btnCorner.CornerRadius = UDim.new(0, 8)
	btnCorner.Parent = btn
	
	categoryButtons[cat.name] = btn
end

-- Progress Counter
local progressLabel = Instance.new("TextLabel")
progressLabel.Size = UDim2.new(1, -40, 0, 35)
progressLabel.Position = UDim2.new(0, 20, 0, 160)
progressLabel.BackgroundTransparency = 1
progressLabel.Text = "Progress: 12 / 45 (26.7%)"
progressLabel.TextColor3 = Color3.fromRGB(255, 255, 100)
progressLabel.TextSize = 22
progressLabel.Font = Enum.Font.GothamBold
progressLabel.TextXAlignment = Enum.TextXAlignment.Left
progressLabel.Parent = mainFrame

-- ScrollingFrame for Pet Grid
local scrollFrame = Instance.new("ScrollingFrame")
scrollFrame.Size = UDim2.new(1, -40, 1, -220)
scrollFrame.Position = UDim2.new(0, 20, 0, 205)
scrollFrame.BackgroundColor3 = Color3.fromRGB(80, 90, 100)
scrollFrame.BorderSizePixel = 0
scrollFrame.ScrollBarThickness = 8
scrollFrame.ScrollBarImageColor3 = Color3.fromRGB(120, 130, 140)
scrollFrame.Parent = mainFrame

local scrollCorner = Instance.new("UICorner")
scrollCorner.CornerRadius = UDim.new(0, 8)
scrollCorner.Parent = scrollFrame

local gridLayout = Instance.new("UIGridLayout")
gridLayout.CellSize = UDim2.new(0, 150, 0, 180)
gridLayout.CellPadding = UDim2.new(0, 15, 0, 15)
gridLayout.HorizontalAlignment = Enum.HorizontalAlignment.Center
gridLayout.SortOrder = Enum.SortOrder.LayoutOrder
gridLayout.Parent = scrollFrame

-- Sample Pets (you'll populate this with real data)
local samplePets = {
	{name = "Tiny Dragon", owned = true, icon = "🐉", rarity = "Normal"},
	{name = "Strawberry Elephant", owned = true, icon = "🐘", rarity = "Normal"},
	{name = "Chef Crabracadabra", owned = false, icon = "🦀", rarity = "Gold"},
	{name = "Clarbo Fruttodrillo", owned = false, icon = "🍓", rarity = "Gold"},
	{name = "Diamond Tiger", owned = false, icon = "🐯", rarity = "Diamond"},
	{name = "Rainbow Unicorn", owned = false, icon = "🦄", rarity = "Rainbow"},
	{name = "Cyber Wolf", owned = false, icon = "🐺", rarity = "Cyber"},
	{name = "Golden Cat", owned = true, icon = "🐱", rarity = "Gold"},
	{name = "Diamond Phoenix", owned = false, icon = "🦅", rarity = "Diamond"},
	{name = "Rainbow Butterfly", owned = false, icon = "🦋", rarity = "Rainbow"},
	{name = "Cyber Shark", owned = false, icon = "🦈", rarity = "Cyber"},
	{name = "Tiny Bunny", owned = true, icon = "🐰", rarity = "Normal"}
}

local petCards = {}

local function createPetCard(petData)
	local card = Instance.new("Frame")
	card.BackgroundColor3 = petData.owned and Color3.fromRGB(100, 120, 100) or Color3.fromRGB(60, 60, 60)
	card.BorderSizePixel = 0
	card.Parent = scrollFrame
	card.Visible = petData.rarity == selectedCategory
	
	local cardCorner = Instance.new("UICorner")
	cardCorner.CornerRadius = UDim.new(0, 8)
	cardCorner.Parent = card
	
	-- Icon
	local iconLabel = Instance.new("TextLabel")
	iconLabel.Size = UDim2.new(1, 0, 0, 80)
	iconLabel.Position = UDim2.new(0, 0, 0, 20)
	iconLabel.BackgroundTransparency = 1
	iconLabel.Text = petData.owned and petData.icon or "❓"
	iconLabel.TextSize = 60
	iconLabel.Parent = card
	
	-- Name
	local nameLabel = Instance.new("TextLabel")
	nameLabel.Size = UDim2.new(1, -10, 0, 40)
	nameLabel.Position = UDim2.new(0, 5, 0, 110)
	nameLabel.BackgroundTransparency = 1
	nameLabel.Text = petData.owned and petData.name or "???"
	nameLabel.TextColor3 = Color3.fromRGB(255, 255, 255)
	nameLabel.TextSize = 16
	nameLabel.Font = Enum.Font.GothamBold
	nameLabel.TextWrapped = true
	nameLabel.TextStrokeTransparency = 0.5
	nameLabel.Parent = card
	
	-- Status
	local statusLabel = Instance.new("TextLabel")
	statusLabel.Size = UDim2.new(1, 0, 0, 30)
	statusLabel.Position = UDim2.new(0, 0, 1, -30)
	statusLabel.BackgroundColor3 = petData.owned and Color3.fromRGB(0, 150, 0) or Color3.fromRGB(100, 0, 0)
	statusLabel.Text = petData.owned and "OWNED ✓" or "LOCKED 🔒"
	statusLabel.TextColor3 = Color3.fromRGB(255, 255, 255)
	statusLabel.TextSize = 14
	statusLabel.Font = Enum.Font.GothamBold
	statusLabel.BorderSizePixel = 0
	statusLabel.Parent = card
	
	local statusCorner = Instance.new("UICorner")
	statusCorner.CornerRadius = UDim.new(0, 6)
	statusCorner.Parent = statusLabel
	
	table.insert(petCards, {card = card, data = petData})
end

for _, pet in ipairs(samplePets) do
	createPetCard(pet)
end

-- Update canvas size
scrollFrame.CanvasSize = UDim2.new(0, 0, 0, math.ceil(#samplePets / 6) * 195)

-- Category Button Functions
for catName, btn in pairs(categoryButtons) do
	btn.MouseButton1Click:Connect(function()
		selectedCategory = catName
		
		-- Update button appearances
		for name, button in pairs(categoryButtons) do
			if name == catName then
				button.BorderSizePixel = 4
				button.BorderColor3 = Color3.fromRGB(255, 255, 255)
			else
				button.BorderSizePixel = 0
			end
		end
		
		-- Filter pet cards
		local visibleCount = 0
		local ownedCount = 0
		for _, cardInfo in ipairs(petCards) do
			if cardInfo.data.rarity == selectedCategory then
				cardInfo.card.Visible = true
				visibleCount = visibleCount + 1
				if cardInfo.data.owned then
					ownedCount = ownedCount + 1
				end
			else
				cardInfo.card.Visible = false
			end
		end
		
		-- Update progress
		local percentage = visibleCount > 0 and (ownedCount / visibleCount * 100) or 0
		progressLabel.Text = string.format("Progress: %d / %d (%.1f%%)", ownedCount, visibleCount, percentage)
	end)
end

-- Initialize first category as selected
categoryButtons["Normal"].BorderSizePixel = 4
categoryButtons["Normal"].BorderColor3 = Color3.fromRGB(255, 255, 255)

-- Close Button Function
closeBtn.MouseButton1Click:Connect(function()
	mainFrame.Visible = false
end)

-- Open UI function
_G.OpenIndexUI = function()
	mainFrame.Visible = true
	
	-- Update with real data from server if needed
	-- TODO: Fire a RemoteFunction to get player's owned pets
end

print("[Index UI] Loaded! Call _G.OpenIndexUI() to open")
