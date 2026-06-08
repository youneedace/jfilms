-- PASTE THIS INTO STUDIO COMMAND BAR AND PRESS ENTER
-- It will create all 5 UI LocalScripts in StarterGui

local StarterGui = game:GetService("StarterGui")

-- UI 1: RebirthUI
local rebirthUI = Instance.new("LocalScript")
rebirthUI.Name = "RebirthUI"
rebirthUI.Source = [[
-- Rebirth UI System
-- Auto-created by installer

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

closeBtn.MouseButton1Click:Connect(function()
	mainFrame.Visible = false
end)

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
rebirthBtn.Parent = mainFrame

local btnCorner = Instance.new("UICorner")
btnCorner.CornerRadius = UDim.new(0, 10)
btnCorner.Parent = rebirthBtn

rebirthBtn.MouseButton1Click:Connect(function()
	local rebirthEvent = game.ReplicatedStorage:FindFirstChild("RebirthRequest")
	if rebirthEvent then
		rebirthEvent:FireServer()
	end
end)

_G.OpenRebirthUI = function()
	mainFrame.Visible = true
end

print("[Rebirth UI] Loaded!")
]]
rebirthUI.Parent = StarterGui
print("✅ Created RebirthUI")

-- UI 2: IndexUI
local indexUI = Instance.new("LocalScript")
indexUI.Name = "IndexUI"
indexUI.Source = [[
-- Index/Collection UI System
local player = game.Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")

local screenGui = Instance.new("ScreenGui")
screenGui.Name = "IndexUI"
screenGui.ResetOnSpawn = false
screenGui.Parent = playerGui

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

local title = Instance.new("TextLabel")
title.Size = UDim2.new(1, 0, 0, 80)
title.BackgroundColor3 = Color3.fromRGB(55, 65, 75)
title.Text = "INDEX"
title.TextColor3 = Color3.fromRGB(255, 255, 255)
title.TextSize = 50
title.Font = Enum.Font.GothamBold
title.BorderSizePixel = 0
title.Parent = mainFrame

local closeBtn = Instance.new("TextButton")
closeBtn.Size = UDim2.new(0, 60, 0, 60)
closeBtn.Position = UDim2.new(1, -70, 0, 10)
closeBtn.BackgroundColor3 = Color3.fromRGB(180, 30, 30)
closeBtn.Text = "X"
closeBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
closeBtn.TextSize = 36
closeBtn.Font = Enum.Font.GothamBold
closeBtn.Parent = title

closeBtn.MouseButton1Click:Connect(function()
	mainFrame.Visible = false
end)

_G.OpenIndexUI = function()
	mainFrame.Visible = true
end

print("[Index UI] Loaded!")
]]
indexUI.Parent = StarterGui
print("✅ Created IndexUI")

-- UI 3: ShopUI
local shopUI = Instance.new("LocalScript")
shopUI.Name = "ShopUI"
shopUI.Source = [[
-- Shop UI System
local player = game.Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")

local screenGui = Instance.new("ScreenGui")
screenGui.Name = "ShopUI"
screenGui.ResetOnSpawn = false
screenGui.Parent = playerGui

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

local title = Instance.new("TextLabel")
title.Size = UDim2.new(1, 0, 0, 80)
title.BackgroundColor3 = Color3.fromRGB(60, 70, 80)
title.Text = "SHOP"
title.TextColor3 = Color3.fromRGB(255, 255, 255)
title.TextSize = 50
title.Font = Enum.Font.GothamBold
title.BorderSizePixel = 0
title.Parent = mainFrame

local closeBtn = Instance.new("TextButton")
closeBtn.Size = UDim2.new(0, 60, 0, 60)
closeBtn.Position = UDim2.new(1, -70, 0, 10)
closeBtn.BackgroundColor3 = Color3.fromRGB(180, 30, 30)
closeBtn.Text = "X"
closeBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
closeBtn.TextSize = 36
closeBtn.Font = Enum.Font.GothamBold
closeBtn.Parent = title

closeBtn.MouseButton1Click:Connect(function()
	mainFrame.Visible = false
end)

_G.OpenShopUI = function()
	mainFrame.Visible = true
end

print("[Shop UI] Loaded!")
]]
shopUI.Parent = StarterGui
print("✅ Created ShopUI")

-- UI 4: TradeMachineUI
local tradeMachineUI = Instance.new("LocalScript")
tradeMachineUI.Name = "TradeMachineUI"
tradeMachineUI.Source = [[
-- Trade Machine UI System
local player = game.Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")

local screenGui = Instance.new("ScreenGui")
screenGui.Name = "TradeMachineUI"
screenGui.ResetOnSpawn = false
screenGui.Parent = playerGui

local mainFrame = Instance.new("Frame")
mainFrame.Name = "MainFrame"
mainFrame.Size = UDim2.new(0, 900, 0, 650)
mainFrame.Position = UDim2.new(0.5, 0, 0.5, 0)
mainFrame.AnchorPoint = Vector2.new(0.5, 0.5)
mainFrame.BackgroundColor3 = Color3.fromRGB(65, 75, 85)
mainFrame.BorderSizePixel = 0
mainFrame.Visible = false
mainFrame.Parent = screenGui

local mainCorner = Instance.new("UICorner")
mainCorner.CornerRadius = UDim.new(0, 12)
mainCorner.Parent = mainFrame

local title = Instance.new("TextLabel")
title.Size = UDim2.new(1, 0, 0, 80)
title.BackgroundColor3 = Color3.fromRGB(55, 65, 75)
title.Text = "TRADE MACHINE"
title.TextColor3 = Color3.fromRGB(255, 255, 255)
title.TextSize = 44
title.Font = Enum.Font.GothamBold
title.BorderSizePixel = 0
title.Parent = mainFrame

local closeBtn = Instance.new("TextButton")
closeBtn.Size = UDim2.new(0, 60, 0, 60)
closeBtn.Position = UDim2.new(1, -70, 0, 10)
closeBtn.BackgroundColor3 = Color3.fromRGB(180, 30, 30)
closeBtn.Text = "X"
closeBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
closeBtn.TextSize = 36
closeBtn.Font = Enum.Font.GothamBold
closeBtn.Parent = title

closeBtn.MouseButton1Click:Connect(function()
	mainFrame.Visible = false
end)

_G.OpenTradeMachineUI = function()
	mainFrame.Visible = true
end

print("[Trade Machine UI] Loaded!")
]]
tradeMachineUI.Parent = StarterGui
print("✅ Created TradeMachineUI")

-- UI 5: TradeWindowUI
local tradeWindowUI = Instance.new("LocalScript")
tradeWindowUI.Name = "TradeWindowUI"
tradeWindowUI.Source = [[
-- Trade Window UI System
local player = game.Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")

local screenGui = Instance.new("ScreenGui")
screenGui.Name = "TradeWindowUI"
screenGui.ResetOnSpawn = false
screenGui.Parent = playerGui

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

local title = Instance.new("TextLabel")
title.Size = UDim2.new(1, 0, 0, 70)
title.BackgroundColor3 = Color3.fromRGB(50, 60, 70)
title.Text = "TRADING WITH: Player123"
title.TextColor3 = Color3.fromRGB(255, 255, 255)
title.TextSize = 38
title.Font = Enum.Font.GothamBold
title.BorderSizePixel = 0
title.Parent = mainFrame

local closeBtn = Instance.new("TextButton")
closeBtn.Size = UDim2.new(0, 60, 0, 50)
closeBtn.Position = UDim2.new(1, -70, 0, 10)
closeBtn.BackgroundColor3 = Color3.fromRGB(180, 30, 30)
closeBtn.Text = "X"
closeBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
closeBtn.TextSize = 32
closeBtn.Font = Enum.Font.GothamBold
closeBtn.Parent = title

closeBtn.MouseButton1Click:Connect(function()
	mainFrame.Visible = false
end)

_G.OpenTradeWindowUI = function(playerName)
	mainFrame.Visible = true
	title.Text = "TRADING WITH: " .. (playerName or "Unknown")
end

print("[Trade Window UI] Loaded!")
]]
tradeWindowUI.Parent = StarterGui
print("✅ Created TradeWindowUI")

-- UI 6: Navigation Bar
local navBar = Instance.new("LocalScript")
navBar.Name = "NavigationBar"
navBar.Source = [[
local player = game.Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")
local screenGui = Instance.new("ScreenGui")
screenGui.Name = "NavigationBar"
screenGui.ResetOnSpawn = false
screenGui.Parent = playerGui
local navContainer = Instance.new("Frame")
navContainer.Size = UDim2.new(0, 180, 0, 400)
navContainer.Position = UDim2.new(0, 20, 0.5, -200)
navContainer.BackgroundTransparency = 1
navContainer.Parent = screenGui
local navLayout = Instance.new("UIGridLayout")
navLayout.CellSize = UDim2.new(0, 150, 0, 150)
navLayout.CellPadding = UDim2.new(0, 15, 0, 15)
navLayout.SortOrder = Enum.SortOrder.LayoutOrder
navLayout.Parent = navContainer
local buttons = {
	{name = "Shop", icon = "🏪", color = Color3.fromRGB(120, 80, 160), openFunc = "_G.OpenShopUI", order = 1},
	{name = "Rebirth", icon = "🔄", color = Color3.fromRGB(80, 120, 140), openFunc = "_G.OpenRebirthUI", order = 2, badge = true},
	{name = "Index", icon = "📖", color = Color3.fromRGB(70, 90, 110), openFunc = "_G.OpenIndexUI", order = 3},
	{name = "Duels", icon = "⚔️", color = Color3.fromRGB(80, 100, 120), openFunc = nil, order = 4}
}
for _, btnData in ipairs(buttons) do
	local btnFrame = Instance.new("ImageButton")
	btnFrame.BackgroundColor3 = btnData.color
	btnFrame.BorderSizePixel = 0
	btnFrame.LayoutOrder = btnData.order
	btnFrame.Parent = navContainer
	local btnCorner = Instance.new("UICorner")
	btnCorner.CornerRadius = UDim.new(0, 12)
	btnCorner.Parent = btnFrame
	local iconLabel = Instance.new("TextLabel")
	iconLabel.Size = UDim2.new(1, 0, 0, 70)
	iconLabel.Position = UDim2.new(0, 0, 0, 20)
	iconLabel.BackgroundTransparency = 1
	iconLabel.Text = btnData.icon
	iconLabel.TextSize = 60
	iconLabel.Parent = btnFrame
	local nameLabel = Instance.new("TextLabel")
	nameLabel.Size = UDim2.new(1, 0, 0, 40)
	nameLabel.Position = UDim2.new(0, 0, 1, -45)
	nameLabel.BackgroundTransparency = 1
	nameLabel.Text = btnData.name
	nameLabel.TextColor3 = Color3.fromRGB(255, 255, 255)
	nameLabel.TextSize = 24
	nameLabel.Font = Enum.Font.GothamBold
	nameLabel.TextStrokeTransparency = 0.3
	nameLabel.Parent = btnFrame
	if btnData.badge then
		local badge = Instance.new("Frame")
		badge.Size = UDim2.new(0, 40, 0, 40)
		badge.Position = UDim2.new(1, -10, 0, -10)
		badge.AnchorPoint = Vector2.new(1, 0)
		badge.BackgroundColor3 = Color3.fromRGB(220, 30, 30)
		badge.BorderSizePixel = 0
		badge.ZIndex = 2
		badge.Parent = btnFrame
		local badgeCorner = Instance.new("UICorner")
		badgeCorner.CornerRadius = UDim.new(1, 0)
		badgeCorner.Parent = badge
		local badgeText = Instance.new("TextLabel")
		badgeText.Size = UDim2.new(1, 0, 1, 0)
		badgeText.BackgroundTransparency = 1
		badgeText.Text = "!"
		badgeText.TextColor3 = Color3.fromRGB(255, 255, 255)
		badgeText.TextSize = 28
		badgeText.Font = Enum.Font.GothamBold
		badgeText.Parent = badge
	end
	btnFrame.MouseButton1Click:Connect(function()
		if btnData.openFunc then
			pcall(function()
				local func = loadstring("return " .. btnData.openFunc)()
				if func then func() end
			end)
		end
	end)
end
local tradeBtn = Instance.new("ImageButton")
tradeBtn.Size = UDim2.new(0, 150, 0, 70)
tradeBtn.Position = UDim2.new(0, 15, 1, 20)
tradeBtn.BackgroundColor3 = Color3.fromRGB(90, 140, 90)
tradeBtn.BorderSizePixel = 0
tradeBtn.Parent = navContainer
local tradeCorner = Instance.new("UICorner")
tradeCorner.CornerRadius = UDim.new(0, 12)
tradeCorner.Parent = tradeBtn
local tradeIcon = Instance.new("TextLabel")
tradeIcon.Size = UDim2.new(0, 50, 1, 0)
tradeIcon.Position = UDim2.new(0, 10, 0, 0)
tradeIcon.BackgroundTransparency = 1
tradeIcon.Text = "🤝"
tradeIcon.TextSize = 40
tradeIcon.Parent = tradeBtn
local tradeLabel = Instance.new("TextLabel")
tradeLabel.Size = UDim2.new(0, 80, 1, 0)
tradeLabel.Position = UDim2.new(0, 65, 0, 0)
tradeLabel.BackgroundTransparency = 1
tradeLabel.Text = "Trade"
tradeLabel.TextColor3 = Color3.fromRGB(255, 255, 255)
tradeLabel.TextSize = 22
tradeLabel.Font = Enum.Font.GothamBold
tradeLabel.TextStrokeTransparency = 0.3
tradeLabel.TextXAlignment = Enum.TextXAlignment.Left
tradeLabel.Parent = tradeBtn
tradeBtn.MouseButton1Click:Connect(function()
	if _G.OpenTradeMachineUI then
		_G.OpenTradeMachineUI()
	end
end)
print("[Navigation Bar] Loaded!")
]]
navBar.Parent = StarterGui
print("✅ Created NavigationBar")

print("\n🎉 ALL 6 UIS INSTALLED!")
print("✨ Navigation bar with 5 icon buttons on left side!")
print("\n💡 Click the icon buttons on the left to open UIs!")
print("Or test with commands:")
print("  _G.OpenRebirthUI()")
print("  _G.OpenIndexUI()")
print("  _G.OpenShopUI()")
print("  _G.OpenTradeMachineUI()")
print("  _G.OpenTradeWindowUI('PlayerName')")
