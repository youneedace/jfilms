-- Navigation Bar UI
-- Put this LocalScript in StarterGui
-- Creates left-side 2x2 grid menu to open UIs

local player = game.Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")

-- Create ScreenGui
local screenGui = Instance.new("ScreenGui")
screenGui.Name = "NavigationBar"
screenGui.ResetOnSpawn = false
screenGui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
screenGui.Parent = playerGui

-- Main Container (left side, middle - 2x2 grid)
local navContainer = Instance.new("Frame")
navContainer.Name = "NavContainer"
navContainer.Size = UDim2.new(0, 360, 0, 360)
navContainer.Position = UDim2.new(0, 40, 0.5, -180)
navContainer.BackgroundTransparency = 1
navContainer.Parent = screenGui

local navLayout = Instance.new("UIGridLayout")
navLayout.CellSize = UDim2.new(0, 170, 0, 170)
navLayout.CellPadding = UDim2.new(0, 20, 0, 20)
navLayout.SortOrder = Enum.SortOrder.LayoutOrder
navLayout.FillDirection = Enum.FillDirection.Horizontal
navLayout.StartCorner = Enum.StartCorner.TopLeft
navLayout.Parent = navContainer

-- Button data (2x2 grid: Shop, Rebirth, Index, Duels)
local buttons = {
	{
		name = "Shop",
		icon = "🏪",
		color = Color3.fromRGB(140, 90, 180),
		borderColor = Color3.fromRGB(100, 70, 130),
		openFunc = "_G.OpenShopUI",
		order = 1
	},
	{
		name = "Rebirth",
		icon = "🔄",
		color = Color3.fromRGB(90, 110, 120),
		borderColor = Color3.fromRGB(70, 85, 95),
		openFunc = "_G.OpenRebirthUI",
		order = 2,
		hasNotification = true
	},
	{
		name = "Index",
		icon = "📖",
		color = Color3.fromRGB(85, 100, 110),
		borderColor = Color3.fromRGB(65, 80, 90),
		openFunc = "_G.OpenIndexUI",
		order = 3
	},
	{
		name = "Duels",
		icon = "⚔️",
		color = Color3.fromRGB(80, 95, 105),
		borderColor = Color3.fromRGB(60, 75, 85),
		openFunc = nil,
		order = 4
	}
}

-- Create buttons
for _, btnData in ipairs(buttons) do
	-- Button Frame
	local btnFrame = Instance.new("ImageButton")
	btnFrame.Name = btnData.name .. "Button"
	btnFrame.BackgroundColor3 = btnData.color
	btnFrame.BorderSizePixel = 4
	btnFrame.BorderColor3 = btnData.borderColor
	btnFrame.BorderMode = Enum.BorderMode.Inset
	btnFrame.LayoutOrder = btnData.order
	btnFrame.Parent = navContainer
	
	local btnCorner = Instance.new("UICorner")
	btnCorner.CornerRadius = UDim.new(0.08, 0)
	btnCorner.Parent = btnFrame
	
	-- Icon (larger, centered at top)
	local iconLabel = Instance.new("TextLabel")
	iconLabel.Size = UDim2.new(0.8, 0, 0.55, 0)
	iconLabel.Position = UDim2.new(0.1, 0, 0.1, 0)
	iconLabel.BackgroundTransparency = 1
	iconLabel.Text = btnData.icon
	iconLabel.TextSize = 90
	iconLabel.Parent = btnFrame
	
	-- Label (bottom, with black stroke)
	local nameLabel = Instance.new("TextLabel")
	nameLabel.Size = UDim2.new(0.9, 0, 0.25, 0)
	nameLabel.Position = UDim2.new(0.05, 0, 0.7, 0)
	nameLabel.BackgroundTransparency = 1
	nameLabel.Text = btnData.name
	nameLabel.TextColor3 = Color3.fromRGB(255, 255, 255)
	nameLabel.TextSize = 32
	nameLabel.Font = Enum.Font.GothamBold
	nameLabel.TextStrokeTransparency = 0
	nameLabel.TextStrokeColor3 = Color3.fromRGB(0, 0, 0)
	nameLabel.Parent = btnFrame
	
	-- Notification Badge (for Rebirth - red circle with !)
	if btnData.hasNotification then
		local badge = Instance.new("Frame")
		badge.Size = UDim2.new(0, 50, 0, 50)
		badge.Position = UDim2.new(1, -15, 0, -15)
		badge.AnchorPoint = Vector2.new(1, 0)
		badge.BackgroundColor3 = Color3.fromRGB(230, 30, 30)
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
		badgeText.TextSize = 32
		badgeText.Font = Enum.Font.GothamBold
		badgeText.Parent = badge
	end
	
	-- Click handler
	btnFrame.MouseButton1Click:Connect(function()
		if btnData.openFunc then
			local success, err = pcall(function()
				local func = loadstring("return " .. btnData.openFunc)()
				if func then
					func()
				end
			end)
			if not success then
				warn("[Navigation] Failed to open " .. btnData.name .. ": " .. tostring(err))
			end
		else
			print("[Navigation] " .. btnData.name .. " UI not implemented yet!")
		end
	end)
end

print("[Navigation Bar] Loaded! 2x2 grid with 4 buttons (Shop, Rebirth, Index, Duels)")
