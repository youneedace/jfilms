-- Shop UI System
-- Put this LocalScript in StarterGui

local player = game.Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")

-- Create ScreenGui
local screenGui = Instance.new("ScreenGui")
screenGui.Name = "ShopUI"
screenGui.ResetOnSpawn = false
screenGui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
screenGui.Parent = playerGui

-- Main Frame (hidden by default)
local mainFrame = Instance.new("Frame")
mainFrame.Name = "MainFrame"
mainFrame.Size = UDim2.new(0, 1000, 0, 700)
mainFrame.Position = UDim2.new(0.5, 0, 0.5, 0)
mainFrame.AnchorPoint = Vector2.new(0.5, 0.5)
mainFrame.BackgroundColor3 = Color3.fromRGB(70, 80, 90)
mainFrame.BorderSizePixel = 0
mainFrame.Visible = false
mainFrame.Parent = screenGui

local mainCorner = Instance.new("UICorner")
mainCorner.CornerRadius = UDim.new(0, 12)
mainCorner.Parent = mainFrame

-- Header
local header = Instance.new("Frame")
header.Size = UDim2.new(1, 0, 0, 80)
header.BackgroundColor3 = Color3.fromRGB(60, 70, 80)
header.BorderSizePixel = 0
header.Parent = mainFrame

local headerCorner = Instance.new("UICorner")
headerCorner.CornerRadius = UDim.new(0, 12)
headerCorner.Parent = header

local title = Instance.new("TextLabel")
title.Size = UDim2.new(0, 300, 1, 0)
title.Position = UDim2.new(0, 25, 0, 0)
title.BackgroundTransparency = 1
title.Text = "SHOP"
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

-- Tab Buttons Container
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

-- Tabs
local tabs = {"Gear", "Gamepasses", "Money"}
local selectedTab = "Gear"
local tabButtons = {}

for _, tabName in ipairs(tabs) do
	local btn = Instance.new("TextButton")
	btn.Size = UDim2.new(0, 200, 0, 50)
	btn.BackgroundColor3 = Color3.fromRGB(100, 110, 120)
	btn.Text = tabName
	btn.TextColor3 = Color3.fromRGB(255, 255, 255)
	btn.TextSize = 24
	btn.Font = Enum.Font.GothamBold
	btn.Parent = tabsFrame
	
	local btnCorner = Instance.new("UICorner")
	btnCorner.CornerRadius = UDim.new(0, 8)
	btnCorner.Parent = btn
	
	tabButtons[tabName] = btn
end

-- Content Container
local contentFrame = Instance.new("ScrollingFrame")
contentFrame.Size = UDim2.new(1, -40, 1, -220)
contentFrame.Position = UDim2.new(0, 20, 0, 160)
contentFrame.BackgroundColor3 = Color3.fromRGB(85, 95, 105)
contentFrame.BorderSizePixel = 0
contentFrame.ScrollBarThickness = 8
contentFrame.ScrollBarImageColor3 = Color3.fromRGB(120, 130, 140)
contentFrame.Parent = mainFrame

local contentCorner = Instance.new("UICorner")
contentCorner.CornerRadius = UDim.new(0, 8)
contentCorner.Parent = contentFrame

local contentLayout = Instance.new("UIListLayout")
contentLayout.HorizontalAlignment = Enum.HorizontalAlignment.Center
contentLayout.Padding = UDim.new(0, 15)
contentLayout.SortOrder = Enum.SortOrder.LayoutOrder
contentLayout.Parent = contentFrame

-- Server Luck Booster Card
local luckCard = Instance.new("Frame")
luckCard.Size = UDim2.new(0, 920, 0, 120)
luckCard.BackgroundColor3 = Color3.fromRGB(255, 200, 50)
luckCard.BorderSizePixel = 0
luckCard.LayoutOrder = 1
luckCard.Parent = contentFrame

local luckCorner = Instance.new("UICorner")
luckCorner.CornerRadius = UDim.new(0, 10)
luckCorner.Parent = luckCard

local luckTitle = Instance.new("TextLabel")
luckTitle.Size = UDim2.new(0.6, 0, 0, 40)
luckTitle.Position = UDim2.new(0, 20, 0, 10)
luckTitle.BackgroundTransparency = 1
luckTitle.Text = "🍀 Server Luck Booster"
luckTitle.TextColor3 = Color3.fromRGB(0, 0, 0)
luckTitle.TextSize = 28
luckTitle.Font = Enum.Font.GothamBold
luckTitle.TextXAlignment = Enum.TextXAlignment.Left
luckTitle.Parent = luckCard

local luckDesc = Instance.new("TextLabel")
luckDesc.Size = UDim2.new(0.6, 0, 0, 60)
luckDesc.Position = UDim2.new(0, 20, 0, 50)
luckDesc.BackgroundTransparency = 1
luckDesc.Text = "Boost the entire server's luck for 10 minutes!"
luckDesc.TextColor3 = Color3.fromRGB(40, 40, 40)
luckDesc.TextSize = 18
luckDesc.Font = Enum.Font.Gotham
luckDesc.TextXAlignment = Enum.TextXAlignment.Left
luckDesc.TextWrapped = true
luckDesc.Parent = luckCard

local luckBtn = Instance.new("TextButton")
luckBtn.Size = UDim2.new(0, 200, 0, 60)
luckBtn.Position = UDim2.new(1, -220, 0.5, -30)
luckBtn.BackgroundColor3 = Color3.fromRGB(0, 180, 0)
luckBtn.Text = "💎 250 Robux"
luckBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
luckBtn.TextSize = 24
luckBtn.Font = Enum.Font.GothamBold
luckBtn.Parent = luckCard

local luckBtnCorner = Instance.new("UICorner")
luckBtnCorner.CornerRadius = UDim.new(0, 8)
luckBtnCorner.Parent = luckBtn

-- Lucky Blocks Section Title
local luckyTitle = Instance.new("TextLabel")
luckyTitle.Size = UDim2.new(0, 920, 0, 40)
luckyTitle.BackgroundTransparency = 1
luckyTitle.Text = "Lucky Blocks"
luckyTitle.TextColor3 = Color3.fromRGB(255, 255, 100)
luckyTitle.TextSize = 26
luckyTitle.Font = Enum.Font.GothamBold
luckyTitle.TextXAlignment = Enum.TextXAlignment.Left
luckyTitle.LayoutOrder = 2
luckyTitle.Parent = contentFrame

-- Lucky Blocks Container
local luckyBlocksFrame = Instance.new("Frame")
luckyBlocksFrame.Size = UDim2.new(0, 920, 0, 250)
luckyBlocksFrame.BackgroundTransparency = 1
luckyBlocksFrame.LayoutOrder = 3
luckyBlocksFrame.Parent = contentFrame

local blocksLayout = Instance.new("UIGridLayout")
blocksLayout.CellSize = UDim2.new(0, 290, 0, 115)
blocksLayout.CellPadding = UDim2.new(0, 15, 0, 15)
blocksLayout.HorizontalAlignment = Enum.HorizontalAlignment.Center
blocksLayout.Parent = luckyBlocksFrame

-- Lucky Block Items
local luckyBlocks = {
	{name = "Mini Lucky Block", price = "50", icon = "📦"},
	{name = "Medium Lucky Block", price = "150", icon = "🎁"},
	{name = "Mega Lucky Block", price = "400", icon = "🎉"}
}

for _, block in ipairs(luckyBlocks) do
	local blockCard = Instance.new("Frame")
	blockCard.BackgroundColor3 = Color3.fromRGB(120, 80, 200)
	blockCard.BorderSizePixel = 0
	blockCard.Parent = luckyBlocksFrame
	
	local blockCorner = Instance.new("UICorner")
	blockCorner.CornerRadius = UDim.new(0, 8)
	blockCorner.Parent = blockCard
	
	local blockIcon = Instance.new("TextLabel")
	blockIcon.Size = UDim2.new(0, 60, 0, 60)
	blockIcon.Position = UDim2.new(0, 15, 0.5, -30)
	blockIcon.BackgroundTransparency = 1
	blockIcon.Text = block.icon
	blockIcon.TextSize = 50
	blockIcon.Parent = blockCard
	
	local blockName = Instance.new("TextLabel")
	blockName.Size = UDim2.new(0, 150, 0, 40)
	blockName.Position = UDim2.new(0, 85, 0, 20)
	blockName.BackgroundTransparency = 1
	blockName.Text = block.name
	blockName.TextColor3 = Color3.fromRGB(255, 255, 255)
	blockName.TextSize = 16
	blockName.Font = Enum.Font.GothamBold
	blockName.TextWrapped = true
	blockName.TextXAlignment = Enum.TextXAlignment.Left
	blockName.Parent = blockCard
	
	local blockBtn = Instance.new("TextButton")
	blockBtn.Size = UDim2.new(0, 140, 0, 35)
	blockBtn.Position = UDim2.new(0, 85, 1, -45)
	blockBtn.BackgroundColor3 = Color3.fromRGB(0, 200, 100)
	blockBtn.Text = "💎 " .. block.price
	blockBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
	blockBtn.TextSize = 18
	blockBtn.Font = Enum.Font.GothamBold
	blockBtn.Parent = blockCard
	
	local blockBtnCorner = Instance.new("UICorner")
	blockBtnCorner.CornerRadius = UDim.new(0, 6)
	blockBtnCorner.Parent = blockBtn
end

-- Gift Player Section
local giftFrame = Instance.new("Frame")
giftFrame.Size = UDim2.new(0, 920, 0, 140)
giftFrame.BackgroundColor3 = Color3.fromRGB(100, 190, 255)
giftFrame.BorderSizePixel = 0
giftFrame.LayoutOrder = 4
giftFrame.Parent = contentFrame

local giftCorner = Instance.new("UICorner")
giftCorner.CornerRadius = UDim.new(0, 10)
giftCorner.Parent = giftFrame

local giftIcon = Instance.new("TextLabel")
giftIcon.Size = UDim2.new(0, 80, 0, 80)
giftIcon.Position = UDim2.new(0, 20, 0.5, -40)
giftIcon.BackgroundTransparency = 1
giftIcon.Text = "🎁"
giftIcon.TextSize = 70
giftIcon.Parent = giftFrame

local giftTitle = Instance.new("TextLabel")
giftTitle.Size = UDim2.new(0.6, 0, 0, 40)
giftTitle.Position = UDim2.new(0, 110, 0, 20)
giftTitle.BackgroundTransparency = 1
giftTitle.Text = "Gift a Player"
giftTitle.TextColor3 = Color3.fromRGB(255, 255, 255)
giftTitle.TextSize = 28
giftTitle.Font = Enum.Font.GothamBold
giftTitle.TextXAlignment = Enum.TextXAlignment.Left
giftTitle.TextStrokeTransparency = 0.6
giftTitle.Parent = giftFrame

local giftDesc = Instance.new("TextLabel")
giftDesc.Size = UDim2.new(0.6, 0, 0, 60)
giftDesc.Position = UDim2.new(0, 110, 0, 60)
giftDesc.BackgroundTransparency = 1
giftDesc.Text = "Send Robux items to your friends!"
giftDesc.TextColor3 = Color3.fromRGB(240, 240, 240)
giftDesc.TextSize = 18
giftDesc.Font = Enum.Font.Gotham
giftDesc.TextXAlignment = Enum.TextXAlignment.Left
giftDesc.Parent = giftFrame

local giftBtn = Instance.new("TextButton")
giftBtn.Size = UDim2.new(0, 200, 0, 60)
giftBtn.Position = UDim2.new(1, -220, 0.5, -30)
giftBtn.BackgroundColor3 = Color3.fromRGB(255, 100, 100)
giftBtn.Text = "SEND GIFT 🎁"
giftBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
giftBtn.TextSize = 20
giftBtn.Font = Enum.Font.GothamBold
giftBtn.Parent = giftFrame

local giftBtnCorner = Instance.new("UICorner")
giftBtnCorner.CornerRadius = UDim.new(0, 8)
giftBtnCorner.Parent = giftBtn

-- Update canvas size
contentFrame.CanvasSize = UDim2.new(0, 0, 0, 600)

-- Tab Button Functions
for tabName, btn in pairs(tabButtons) do
	btn.MouseButton1Click:Connect(function()
		selectedTab = tabName
		
		-- Update button appearances
		for name, button in pairs(tabButtons) do
			if name == tabName then
				button.BackgroundColor3 = Color3.fromRGB(150, 160, 170)
				button.BorderSizePixel = 3
				button.BorderColor3 = Color3.fromRGB(255, 255, 255)
			else
				button.BackgroundColor3 = Color3.fromRGB(100, 110, 120)
				button.BorderSizePixel = 0
			end
		end
		
		-- TODO: Change content based on selected tab
		-- For now, showing the same content
	end)
end

-- Initialize first tab as selected
tabButtons["Gear"].BackgroundColor3 = Color3.fromRGB(150, 160, 170)
tabButtons["Gear"].BorderSizePixel = 3
tabButtons["Gear"].BorderColor3 = Color3.fromRGB(255, 255, 255)

-- Close Button Function
closeBtn.MouseButton1Click:Connect(function()
	mainFrame.Visible = false
end)

-- Open UI function
_G.OpenShopUI = function()
	mainFrame.Visible = true
end

print("[Shop UI] Loaded! Call _G.OpenShopUI() to open")
