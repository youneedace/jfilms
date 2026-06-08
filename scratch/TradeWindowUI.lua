-- Trade Window UI System
-- Put this LocalScript in StarterGui

local player = game.Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")

-- Create ScreenGui
local screenGui = Instance.new("ScreenGui")
screenGui.Name = "TradeWindowUI"
screenGui.ResetOnSpawn = false
screenGui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
screenGui.Parent = playerGui

-- Main Frame (hidden by default)
local mainFrame = Instance.new("Frame")
mainFrame.Name = "MainFrame"
mainFrame.Size = UDim2.new(0, 1200, 0, 700)
mainFrame.Position = UDim2.new(0.5, 0, 0.5, 0)
mainFrame.AnchorPoint = Vector2.new(0.5, 0.5)
mainFrame.BackgroundColor3 = Color3.fromRGB(60, 70, 80)
mainFrame.BorderSizePixel = 0
mainFrame.Visible = false
mainFrame.Parent = screenGui

local mainCorner = Instance.new("UICorner")
mainCorner.CornerRadius = UDim.new(0, 12)
mainCorner.Parent = mainFrame

-- Header
local header = Instance.new("Frame")
header.Size = UDim2.new(1, 0, 0, 70)
header.BackgroundColor3 = Color3.fromRGB(50, 60, 70)
header.BorderSizePixel = 0
header.Parent = mainFrame

local headerCorner = Instance.new("UICorner")
headerCorner.CornerRadius = UDim.new(0, 12)
headerCorner.Parent = header

local title = Instance.new("TextLabel")
title.Size = UDim2.new(0, 500, 1, 0)
title.Position = UDim2.new(0, 25, 0, 0)
title.BackgroundTransparency = 1
title.Text = "TRADING WITH: Player123"
title.TextColor3 = Color3.fromRGB(255, 255, 255)
title.TextSize = 38
title.Font = Enum.Font.GothamBold
title.TextXAlignment = Enum.TextXAlignment.Left
title.TextStrokeTransparency = 0.5
title.Parent = header

-- Close Button
local closeBtn = Instance.new("TextButton")
closeBtn.Size = UDim2.new(0, 60, 0, 50)
closeBtn.Position = UDim2.new(1, -70, 0, 10)
closeBtn.BackgroundColor3 = Color3.fromRGB(180, 30, 30)
closeBtn.Text = "X"
closeBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
closeBtn.TextSize = 32
closeBtn.Font = Enum.Font.GothamBold
closeBtn.Parent = header

local closeBtnCorner = Instance.new("UICorner")
closeBtnCorner.CornerRadius = UDim.new(0, 8)
closeBtnCorner.Parent = closeBtn

-- Left Side (Your Offer)
local leftFrame = Instance.new("Frame")
leftFrame.Size = UDim2.new(0.48, 0, 1, -150)
leftFrame.Position = UDim2.new(0, 20, 0, 80)
leftFrame.BackgroundColor3 = Color3.fromRGB(75, 85, 95)
leftFrame.BorderSizePixel = 0
leftFrame.Parent = mainFrame

local leftCorner = Instance.new("UICorner")
leftCorner.CornerRadius = UDim.new(0, 10)
leftCorner.Parent = leftFrame

-- Left Header
local leftHeader = Instance.new("Frame")
leftHeader.Size = UDim2.new(1, 0, 0, 60)
leftHeader.BackgroundColor3 = Color3.fromRGB(85, 95, 105)
leftHeader.BorderSizePixel = 0
leftHeader.Parent = leftFrame

local leftHeaderCorner = Instance.new("UICorner")
leftHeaderCorner.CornerRadius = UDim.new(0, 10)
leftHeaderCorner.Parent = leftHeader

local leftTitle = Instance.new("TextLabel")
leftTitle.Size = UDim2.new(1, -20, 0, 30)
leftTitle.Position = UDim2.new(0, 10, 0, 5)
leftTitle.BackgroundTransparency = 1
leftTitle.Text = "YOUR OFFER"
leftTitle.TextColor3 = Color3.fromRGB(100, 200, 255)
leftTitle.TextSize = 24
leftTitle.Font = Enum.Font.GothamBold
leftTitle.TextXAlignment = Enum.TextXAlignment.Left
leftTitle.Parent = leftHeader

local leftCount = Instance.new("TextLabel")
leftCount.Size = UDim2.new(1, -20, 0, 20)
leftCount.Position = UDim2.new(0, 10, 0, 35)
leftCount.BackgroundTransparency = 1
leftCount.Text = "0 / 12 slots used"
leftCount.TextColor3 = Color3.fromRGB(200, 200, 200)
leftCount.TextSize = 16
leftCount.Font = Enum.Font.Gotham
leftCount.TextXAlignment = Enum.TextXAlignment.Left
leftCount.Parent = leftHeader

-- Left ScrollFrame
local leftScroll = Instance.new("ScrollingFrame")
leftScroll.Size = UDim2.new(1, -20, 1, -75)
leftScroll.Position = UDim2.new(0, 10, 0, 65)
leftScroll.BackgroundColor3 = Color3.fromRGB(65, 75, 85)
leftScroll.BorderSizePixel = 0
leftScroll.ScrollBarThickness = 6
leftScroll.ScrollBarImageColor3 = Color3.fromRGB(100, 110, 120)
leftScroll.Parent = leftFrame

local leftScrollCorner = Instance.new("UICorner")
leftScrollCorner.CornerRadius = UDim.new(0, 8)
leftScrollCorner.Parent = leftScroll

local leftGrid = Instance.new("UIGridLayout")
leftGrid.CellSize = UDim2.new(0, 130, 0, 150)
leftGrid.CellPadding = UDim2.new(0, 10, 0, 10)
leftGrid.HorizontalAlignment = Enum.HorizontalAlignment.Center
leftGrid.SortOrder = Enum.SortOrder.LayoutOrder
leftGrid.Parent = leftScroll

-- Right Side (Their Offer)
local rightFrame = Instance.new("Frame")
rightFrame.Size = UDim2.new(0.48, 0, 1, -150)
rightFrame.Position = UDim2.new(0.52, 0, 0, 80)
rightFrame.BackgroundColor3 = Color3.fromRGB(75, 85, 95)
rightFrame.BorderSizePixel = 0
rightFrame.Parent = mainFrame

local rightCorner = Instance.new("UICorner")
rightCorner.CornerRadius = UDim.new(0, 10)
rightCorner.Parent = rightFrame

-- Right Header
local rightHeader = Instance.new("Frame")
rightHeader.Size = UDim2.new(1, 0, 0, 60)
rightHeader.BackgroundColor3 = Color3.fromRGB(85, 95, 105)
rightHeader.BorderSizePixel = 0
rightHeader.Parent = rightFrame

local rightHeaderCorner = Instance.new("UICorner")
rightHeaderCorner.CornerRadius = UDim.new(0, 10)
rightHeaderCorner.Parent = rightHeader

local rightTitle = Instance.new("TextLabel")
rightTitle.Size = UDim2.new(1, -20, 0, 30)
rightTitle.Position = UDim2.new(0, 10, 0, 5)
rightTitle.BackgroundTransparency = 1
rightTitle.Text = "THEIR OFFER"
rightTitle.TextColor3 = Color3.fromRGB(255, 100, 100)
rightTitle.TextSize = 24
rightTitle.Font = Enum.Font.GothamBold
rightTitle.TextXAlignment = Enum.TextXAlignment.Left
rightTitle.Parent = rightHeader

local rightCount = Instance.new("TextLabel")
rightCount.Size = UDim2.new(1, -20, 0, 20)
rightCount.Position = UDim2.new(0, 10, 0, 35)
rightCount.BackgroundTransparency = 1
rightCount.Text = "14 / 14 slots used"
rightCount.TextColor3 = Color3.fromRGB(200, 200, 200)
rightCount.TextSize = 16
rightCount.Font = Enum.Font.Gotham
rightCount.TextXAlignment = Enum.TextXAlignment.Left
rightCount.Parent = rightHeader

-- Right ScrollFrame
local rightScroll = Instance.new("ScrollingFrame")
rightScroll.Size = UDim2.new(1, -20, 1, -75)
rightScroll.Position = UDim2.new(0, 10, 0, 65)
rightScroll.BackgroundColor3 = Color3.fromRGB(65, 75, 85)
rightScroll.BorderSizePixel = 0
rightScroll.ScrollBarThickness = 6
rightScroll.ScrollBarImageColor3 = Color3.fromRGB(100, 110, 120)
rightScroll.Parent = rightFrame

local rightScrollCorner = Instance.new("UICorner")
rightScrollCorner.CornerRadius = UDim.new(0, 8)
rightScrollCorner.Parent = rightScroll

local rightGrid = Instance.new("UIGridLayout")
rightGrid.CellSize = UDim2.new(0, 130, 0, 150)
rightGrid.CellPadding = UDim2.new(0, 10, 0, 10)
rightGrid.HorizontalAlignment = Enum.HorizontalAlignment.Center
rightGrid.SortOrder = Enum.SortOrder.LayoutOrder
rightGrid.Parent = rightScroll

-- Function to create pet card
local function createPetCard(parent, petName, petIcon, petValue, isOwn)
	local card = Instance.new("Frame")
	card.BackgroundColor3 = isOwn and Color3.fromRGB(80, 120, 160) or Color3.fromRGB(160, 80, 80)
	card.BorderSizePixel = 0
	card.Parent = parent
	
	local cardCorner = Instance.new("UICorner")
	cardCorner.CornerRadius = UDim.new(0, 8)
	cardCorner.Parent = card
	
	-- Pet Icon
	local icon = Instance.new("TextLabel")
	icon.Size = UDim2.new(1, 0, 0, 70)
	icon.Position = UDim2.new(0, 0, 0, 10)
	icon.BackgroundTransparency = 1
	icon.Text = petIcon
	icon.TextSize = 60
	icon.Parent = card
	
	-- Pet Name
	local name = Instance.new("TextLabel")
	name.Size = UDim2.new(1, -10, 0, 35)
	name.Position = UDim2.new(0, 5, 0, 85)
	name.BackgroundTransparency = 1
	name.Text = petName
	name.TextColor3 = Color3.fromRGB(255, 255, 255)
	name.TextSize = 14
	name.Font = Enum.Font.GothamBold
	name.TextWrapped = true
	name.TextStrokeTransparency = 0.5
	name.Parent = card
	
	-- Value Label
	local value = Instance.new("TextLabel")
	value.Size = UDim2.new(1, 0, 0, 30)
	value.Position = UDim2.new(0, 0, 1, -30)
	value.BackgroundColor3 = Color3.fromRGB(255, 215, 0)
	value.Text = "💎 " .. petValue
	value.TextColor3 = Color3.fromRGB(0, 0, 0)
	value.TextSize = 16
	value.Font = Enum.Font.GothamBold
	value.BorderSizePixel = 0
	value.Parent = card
	
	local valueCorner = Instance.new("UICorner")
	valueCorner.CornerRadius = UDim.new(0, 6)
	valueCorner.Parent = value
	
	return card
end

-- Sample pets for demonstration
local yourPets = {}

local theirPets = {
	{name = "Tiny Dragon", icon = "🐉", value = "500"},
	{name = "Golden Cat", icon = "🐱", value = "1.2K"},
	{name = "Diamond Tiger", icon = "🐯", value = "5K"},
	{name = "Rainbow Unicorn", icon = "🦄", value = "10K"},
	{name = "Cyber Wolf", icon = "🐺", value = "2.5K"},
	{name = "Strawberry Elephant", icon = "🐘", value = "750"},
	{name = "Golden Phoenix", icon = "🦅", value = "8K"},
	{name = "Diamond Shark", icon = "🦈", value = "6K"},
	{name = "Cyber Bunny", icon = "🐰", value = "3K"},
	{name = "Rainbow Butterfly", icon = "🦋", value = "15K"},
	{name = "Golden Crab", icon = "🦀", value = "4K"},
	{name = "Diamond Dragon", icon = "🐲", value = "20K"},
	{name = "Cyber Cat", icon = "🐈", value = "2K"},
	{name = "Rainbow Fox", icon = "🦊", value = "12K"}
}

for _, pet in ipairs(theirPets) do
	createPetCard(rightScroll, pet.name, pet.icon, pet.value, false)
end

-- Update canvas sizes
leftScroll.CanvasSize = UDim2.new(0, 0, 0, math.ceil(#yourPets / 4) * 160 + 20)
rightScroll.CanvasSize = UDim2.new(0, 0, 0, math.ceil(#theirPets / 4) * 160 + 20)

-- Bottom Action Bar
local actionBar = Instance.new("Frame")
actionBar.Size = UDim2.new(1, -40, 0, 60)
actionBar.Position = UDim2.new(0, 20, 1, -70)
actionBar.BackgroundTransparency = 1
actionBar.Parent = mainFrame

-- Ready Button
local readyBtn = Instance.new("TextButton")
readyBtn.Size = UDim2.new(0, 350, 0, 60)
readyBtn.Position = UDim2.new(0, 0, 0, 0)
readyBtn.BackgroundColor3 = Color3.fromRGB(80, 180, 80)
readyBtn.Text = "READY ✓"
readyBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
readyBtn.TextSize = 28
readyBtn.Font = Enum.Font.GothamBold
readyBtn.Parent = actionBar

local readyCorner = Instance.new("UICorner")
readyCorner.CornerRadius = UDim.new(0, 10)
readyCorner.Parent = readyBtn

-- Status Label (center)
local statusLabel = Instance.new("TextLabel")
statusLabel.Size = UDim2.new(0, 400, 0, 60)
statusLabel.Position = UDim2.new(0.5, -200, 0, 0)
statusLabel.BackgroundColor3 = Color3.fromRGB(90, 100, 110)
statusLabel.Text = "Waiting for both players..."
statusLabel.TextColor3 = Color3.fromRGB(255, 255, 100)
statusLabel.TextSize = 20
statusLabel.Font = Enum.Font.GothamBold
statusLabel.BorderSizePixel = 0
statusLabel.Parent = actionBar

local statusCorner = Instance.new("UICorner")
statusCorner.CornerRadius = UDim.new(0, 10)
statusCorner.Parent = statusLabel

-- Cancel Button
local cancelBtn = Instance.new("TextButton")
cancelBtn.Size = UDim2.new(0, 350, 0, 60)
cancelBtn.Position = UDim2.new(1, -350, 0, 0)
cancelBtn.BackgroundColor3 = Color3.fromRGB(180, 60, 60)
cancelBtn.Text = "CANCEL"
cancelBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
cancelBtn.TextSize = 28
cancelBtn.Font = Enum.Font.GothamBold
cancelBtn.Parent = actionBar

local cancelCorner = Instance.new("UICorner")
cancelCorner.CornerRadius = UDim.new(0, 10)
cancelCorner.Parent = cancelBtn

-- Variables
local isReady = false
local otherPlayerReady = false

-- Ready Button Function
readyBtn.MouseButton1Click:Connect(function()
	isReady = not isReady
	
	if isReady then
		readyBtn.BackgroundColor3 = Color3.fromRGB(0, 150, 0)
		readyBtn.Text = "READY ✓✓"
		statusLabel.Text = "You are ready! Waiting for other player..."
		statusLabel.TextColor3 = Color3.fromRGB(100, 255, 100)
	else
		readyBtn.BackgroundColor3 = Color3.fromRGB(80, 180, 80)
		readyBtn.Text = "READY ✓"
		statusLabel.Text = "Waiting for both players..."
		statusLabel.TextColor3 = Color3.fromRGB(255, 255, 100)
	end
	
	-- Fire event to server
	local readyEvent = game.ReplicatedStorage:FindFirstChild("TradeReady")
	if readyEvent then
		readyEvent:FireServer(isReady)
	end
	
	-- Check if both ready
	if isReady and otherPlayerReady then
		statusLabel.Text = "Both ready! Completing trade..."
		statusLabel.TextColor3 = Color3.fromRGB(100, 255, 100)
		wait(2)
		-- Complete trade
		local completeEvent = game.ReplicatedStorage:FindFirstChild("CompleteTrade")
		if completeEvent then
			completeEvent:FireServer()
		end
		mainFrame.Visible = false
	end
end)

-- Cancel Button Function
cancelBtn.MouseButton1Click:Connect(function()
	-- Fire cancel event to server
	local cancelEvent = game.ReplicatedStorage:FindFirstChild("CancelTrade")
	if cancelEvent then
		cancelEvent:FireServer()
	end
	mainFrame.Visible = false
end)

-- Close Button Function
closeBtn.MouseButton1Click:Connect(function()
	-- Fire cancel event to server
	local cancelEvent = game.ReplicatedStorage:FindFirstChild("CancelTrade")
	if cancelEvent then
		cancelEvent:FireServer()
	end
	mainFrame.Visible = false
end)

-- Open UI function
_G.OpenTradeWindowUI = function(otherPlayerName)
	mainFrame.Visible = true
	title.Text = "TRADING WITH: " .. (otherPlayerName or "Unknown")
	
	-- Reset state
	isReady = false
	otherPlayerReady = false
	readyBtn.BackgroundColor3 = Color3.fromRGB(80, 180, 80)
	readyBtn.Text = "READY ✓"
	statusLabel.Text = "Waiting for both players..."
	statusLabel.TextColor3 = Color3.fromRGB(255, 255, 100)
	
	-- TODO: Load actual trade data from server
end

-- Listen for other player ready state (from server)
local otherReadyEvent = game.ReplicatedStorage:FindFirstChild("OtherPlayerReady")
if otherReadyEvent then
	otherReadyEvent.OnClientEvent:Connect(function(ready)
		otherPlayerReady = ready
		if otherPlayerReady then
			statusLabel.Text = isReady and "Both ready! Completing trade..." or "Other player is ready!"
			statusLabel.TextColor3 = Color3.fromRGB(100, 255, 100)
			
			if isReady then
				wait(2)
				local completeEvent = game.ReplicatedStorage:FindFirstChild("CompleteTrade")
				if completeEvent then
					completeEvent:FireServer()
				end
				mainFrame.Visible = false
			end
		else
			statusLabel.Text = isReady and "You are ready! Waiting for other player..." or "Waiting for both players..."
			statusLabel.TextColor3 = isReady and Color3.fromRGB(100, 255, 100) or Color3.fromRGB(255, 255, 100)
		end
	end)
end

print("[Trade Window UI] Loaded! Call _G.OpenTradeWindowUI(playerName) to open")
