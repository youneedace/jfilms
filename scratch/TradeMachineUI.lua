-- Trade Machine UI System
-- Put this LocalScript in StarterGui

local player = game.Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")
local Players = game:GetService("Players")

-- Create ScreenGui
local screenGui = Instance.new("ScreenGui")
screenGui.Name = "TradeMachineUI"
screenGui.ResetOnSpawn = false
screenGui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
screenGui.Parent = playerGui

-- Main Frame (hidden by default)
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
title.Size = UDim2.new(0, 400, 1, 0)
title.Position = UDim2.new(0, 25, 0, 0)
title.BackgroundTransparency = 1
title.Text = "TRADE MACHINE"
title.TextColor3 = Color3.fromRGB(255, 255, 255)
title.TextSize = 44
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
tabsFrame.Size = UDim2.new(1, -40, 0, 55)
tabsFrame.Position = UDim2.new(0, 20, 0, 90)
tabsFrame.BackgroundTransparency = 1
tabsFrame.Parent = mainFrame

local tabsLayout = Instance.new("UIListLayout")
tabsLayout.FillDirection = Enum.FillDirection.Horizontal
tabsLayout.HorizontalAlignment = Enum.HorizontalAlignment.Left
tabsLayout.Padding = UDim.new(0, 10)
tabsLayout.Parent = tabsFrame

-- Tabs
local tabs = {"Server", "Friends", "Search"}
local selectedTab = "Server"
local tabButtons = {}

for _, tabName in ipairs(tabs) do
	local btn = Instance.new("TextButton")
	btn.Size = UDim2.new(0, 200, 0, 45)
	btn.BackgroundColor3 = Color3.fromRGB(90, 100, 110)
	btn.Text = tabName
	btn.TextColor3 = Color3.fromRGB(255, 255, 255)
	btn.TextSize = 22
	btn.Font = Enum.Font.GothamBold
	btn.Parent = tabsFrame
	
	local btnCorner = Instance.new("UICorner")
	btnCorner.CornerRadius = UDim.new(0, 8)
	btnCorner.Parent = btn
	
	tabButtons[tabName] = btn
end

-- Search TextBox (only visible when Search tab is selected)
local searchBox = Instance.new("TextBox")
searchBox.Size = UDim2.new(0, 420, 0, 45)
searchBox.Position = UDim2.new(0, 20, 0, 155)
searchBox.BackgroundColor3 = Color3.fromRGB(90, 100, 110)
searchBox.PlaceholderText = "Search for player username..."
searchBox.PlaceholderColor3 = Color3.fromRGB(150, 150, 150)
searchBox.Text = ""
searchBox.TextColor3 = Color3.fromRGB(255, 255, 255)
searchBox.TextSize = 18
searchBox.Font = Enum.Font.Gotham
searchBox.TextXAlignment = Enum.TextXAlignment.Left
searchBox.Visible = false
searchBox.Parent = mainFrame

local searchCorner = Instance.new("UICorner")
searchCorner.CornerRadius = UDim.new(0, 8)
searchCorner.Parent = searchBox

local searchPadding = Instance.new("UIPadding")
searchPadding.PaddingLeft = UDim.new(0, 15)
searchPadding.Parent = searchBox

-- ScrollingFrame for Player List
local scrollFrame = Instance.new("ScrollingFrame")
scrollFrame.Size = UDim2.new(1, -40, 1, -230)
scrollFrame.Position = UDim2.new(0, 20, 0, 210)
scrollFrame.BackgroundColor3 = Color3.fromRGB(80, 90, 100)
scrollFrame.BorderSizePixel = 0
scrollFrame.ScrollBarThickness = 8
scrollFrame.ScrollBarImageColor3 = Color3.fromRGB(120, 130, 140)
scrollFrame.Parent = mainFrame

local scrollCorner = Instance.new("UICorner")
scrollCorner.CornerRadius = UDim.new(0, 8)
scrollCorner.Parent = scrollFrame

local listLayout = Instance.new("UIListLayout")
listLayout.HorizontalAlignment = Enum.HorizontalAlignment.Center
listLayout.Padding = UDim.new(0, 10)
listLayout.SortOrder = Enum.SortOrder.LayoutOrder
listLayout.Parent = scrollFrame

-- Function to create player card
local function createPlayerCard(playerName, isOnline, avatarIcon)
	local card = Instance.new("Frame")
	card.Size = UDim2.new(0, 820, 0, 100)
	card.BackgroundColor3 = isOnline and Color3.fromRGB(100, 120, 100) or Color3.fromRGB(80, 80, 80)
	card.BorderSizePixel = 0
	card.Parent = scrollFrame
	
	local cardCorner = Instance.new("UICorner")
	cardCorner.CornerRadius = UDim.new(0, 8)
	cardCorner.Parent = card
	
	-- Avatar Background Circle
	local avatarBg = Instance.new("Frame")
	avatarBg.Size = UDim2.new(0, 70, 0, 70)
	avatarBg.Position = UDim2.new(0, 15, 0.5, -35)
	avatarBg.BackgroundColor3 = Color3.fromRGB(120, 140, 160)
	avatarBg.BorderSizePixel = 0
	avatarBg.Parent = card
	
	local avatarCorner = Instance.new("UICorner")
	avatarCorner.CornerRadius = UDim.new(1, 0)
	avatarCorner.Parent = avatarBg
	
	-- Avatar Icon
	local avatar = Instance.new("TextLabel")
	avatar.Size = UDim2.new(1, 0, 1, 0)
	avatar.BackgroundTransparency = 1
	avatar.Text = avatarIcon or "👤"
	avatar.TextSize = 50
	avatar.Parent = avatarBg
	
	-- Player Name
	local nameLabel = Instance.new("TextLabel")
	nameLabel.Size = UDim2.new(0, 400, 0, 35)
	nameLabel.Position = UDim2.new(0, 100, 0, 20)
	nameLabel.BackgroundTransparency = 1
	nameLabel.Text = playerName
	nameLabel.TextColor3 = Color3.fromRGB(255, 255, 255)
	nameLabel.TextSize = 24
	nameLabel.Font = Enum.Font.GothamBold
	nameLabel.TextXAlignment = Enum.TextXAlignment.Left
	nameLabel.TextStrokeTransparency = 0.5
	nameLabel.Parent = card
	
	-- Status
	local statusLabel = Instance.new("TextLabel")
	statusLabel.Size = UDim2.new(0, 150, 0, 25)
	statusLabel.Position = UDim2.new(0, 100, 0, 58)
	statusLabel.BackgroundTransparency = 1
	statusLabel.Text = isOnline and "🟢 Online" or "⚫ Offline"
	statusLabel.TextColor3 = isOnline and Color3.fromRGB(100, 255, 100) or Color3.fromRGB(150, 150, 150)
	statusLabel.TextSize = 16
	statusLabel.Font = Enum.Font.Gotham
	statusLabel.TextXAlignment = Enum.TextXAlignment.Left
	statusLabel.Parent = card
	
	-- Send Trade Button
	local sendBtn = Instance.new("TextButton")
	sendBtn.Size = UDim2.new(0, 140, 0, 55)
	sendBtn.Position = UDim2.new(1, -160, 0.5, -27.5)
	sendBtn.BackgroundColor3 = Color3.fromRGB(100, 200, 255)
	sendBtn.Text = "SEND"
	sendBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
	sendBtn.TextSize = 24
	sendBtn.Font = Enum.Font.GothamBold
	sendBtn.Active = isOnline
	sendBtn.Parent = card
	
	if not isOnline then
		sendBtn.BackgroundColor3 = Color3.fromRGB(60, 60, 60)
		sendBtn.TextColor3 = Color3.fromRGB(120, 120, 120)
	end
	
	local sendCorner = Instance.new("UICorner")
	sendCorner.CornerRadius = UDim.new(0, 8)
	sendCorner.Parent = sendBtn
	
	-- Button click handler
	sendBtn.MouseButton1Click:Connect(function()
		if isOnline then
			-- Fire event to open trade window with this player
			local tradeEvent = game.ReplicatedStorage:FindFirstChild("RequestTrade")
			if tradeEvent then
				tradeEvent:FireServer(playerName)
			end
			
			-- Open trade window UI
			if _G.OpenTradeWindowUI then
				_G.OpenTradeWindowUI(playerName)
			end
		end
	end)
	
	return card
end

-- Populate with players from server
local function populateServerPlayers()
	-- Clear existing cards
	for _, child in ipairs(scrollFrame:GetChildren()) do
		if child:IsA("Frame") then
			child:Destroy()
		end
	end
	
	-- Add all players in server except local player
	local playerList = Players:GetPlayers()
	for _, plr in ipairs(playerList) do
		if plr ~= player then
			createPlayerCard(plr.Name, true, "👤")
		end
	end
	
	-- Update canvas size
	scrollFrame.CanvasSize = UDim2.new(0, 0, 0, (#playerList - 1) * 110 + 20)
end

-- Populate with sample friends (you'd get this from server)
local function populateFriends()
	-- Clear existing cards
	for _, child in ipairs(scrollFrame:GetChildren()) do
		if child:IsA("Frame") then
			child:Destroy()
		end
	end
	
	-- Sample friends data (you'd get real data from server)
	local friends = {
		{name = "Friend1", online = true},
		{name = "Friend2", online = false},
		{name = "BestFriend123", online = true},
		{name = "CoolPlayer456", online = false}
	}
	
	for _, friend in ipairs(friends) do
		createPlayerCard(friend.name, friend.online, "👥")
	end
	
	scrollFrame.CanvasSize = UDim2.new(0, 0, 0, #friends * 110 + 20)
end

-- Tab Button Functions
for tabName, btn in pairs(tabButtons) do
	btn.MouseButton1Click:Connect(function()
		selectedTab = tabName
		
		-- Update button appearances
		for name, button in pairs(tabButtons) do
			if name == tabName then
				button.BackgroundColor3 = Color3.fromRGB(140, 150, 160)
				button.BorderSizePixel = 3
				button.BorderColor3 = Color3.fromRGB(255, 255, 255)
			else
				button.BackgroundColor3 = Color3.fromRGB(90, 100, 110)
				button.BorderSizePixel = 0
			end
		end
		
		-- Show/hide search box
		searchBox.Visible = (tabName == "Search")
		
		-- Update scroll position
		if tabName == "Search" then
			scrollFrame.Position = UDim2.new(0, 20, 0, 210)
			scrollFrame.Size = UDim2.new(1, -40, 1, -230)
		else
			scrollFrame.Position = UDim2.new(0, 20, 0, 155)
			scrollFrame.Size = UDim2.new(1, -40, 1, -175)
		end
		
		-- Populate list based on tab
		if tabName == "Server" then
			populateServerPlayers()
		elseif tabName == "Friends" then
			populateFriends()
		elseif tabName == "Search" then
			-- Clear on search tab
			for _, child in ipairs(scrollFrame:GetChildren()) do
				if child:IsA("Frame") then
					child:Destroy()
				end
			end
		end
	end)
end

-- Initialize first tab as selected
tabButtons["Server"].BackgroundColor3 = Color3.fromRGB(140, 150, 160)
tabButtons["Server"].BorderSizePixel = 3
tabButtons["Server"].BorderColor3 = Color3.fromRGB(255, 255, 255)

-- Search functionality
searchBox.FocusLost:Connect(function(enterPressed)
	if enterPressed and searchBox.Text ~= "" then
		-- Search for player
		local searchName = searchBox.Text
		local foundPlayer = Players:FindFirstChild(searchName)
		
		-- Clear existing cards
		for _, child in ipairs(scrollFrame:GetChildren()) do
			if child:IsA("Frame") then
				child:Destroy()
			end
		end
		
		if foundPlayer and foundPlayer ~= player then
			createPlayerCard(foundPlayer.Name, true, "🔍")
		else
			-- Show "not found" message
			local notFound = Instance.new("TextLabel")
			notFound.Size = UDim2.new(1, 0, 0, 100)
			notFound.BackgroundTransparency = 1
			notFound.Text = "Player not found in this server"
			notFound.TextColor3 = Color3.fromRGB(200, 200, 200)
			notFound.TextSize = 20
			notFound.Font = Enum.Font.Gotham
			notFound.Parent = scrollFrame
		end
		
		scrollFrame.CanvasSize = UDim2.new(0, 0, 0, 120)
	end
end)

-- Close Button Function
closeBtn.MouseButton1Click:Connect(function()
	mainFrame.Visible = false
end)

-- Open UI function
_G.OpenTradeMachineUI = function()
	mainFrame.Visible = true
	populateServerPlayers()
end

-- Listen for new players joining
Players.PlayerAdded:Connect(function()
	if selectedTab == "Server" and mainFrame.Visible then
		populateServerPlayers()
	end
end)

Players.PlayerRemoving:Connect(function()
	if selectedTab == "Server" and mainFrame.Visible then
		populateServerPlayers()
	end
end)

print("[Trade Machine UI] Loaded! Call _G.OpenTradeMachineUI() to open")
