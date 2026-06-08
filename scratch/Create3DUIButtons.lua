-- PASTE THIS IN STUDIO COMMAND BAR
-- Creates 3D UI buttons in the world like the reference images

local Workspace = game:GetService("Workspace")

-- Create folder for UI buttons
local uiFolder = Instance.new("Folder")
uiFolder.Name = "UIButtons"
uiFolder.Parent = Workspace

-- Starting position (adjust these to place where you want)
local startPos = Vector3.new(0, 5, 0)
local spacing = 6

-- Button 1: Trade (Top - Green)
local tradePart = Instance.new("Part")
tradePart.Name = "TradeButton"
tradePart.Size = Vector3.new(5, 5, 0.5)
tradePart.Position = startPos
tradePart.Anchored = true
tradePart.CanCollide = false
tradePart.Color = Color3.fromRGB(95, 125, 90)
tradePart.Material = Enum.Material.SmoothPlastic
tradePart.Parent = uiFolder

local tradeGui = Instance.new("SurfaceGui")
tradeGui.Face = Enum.NormalId.Front
tradeGui.Parent = tradePart

local tradeFrame = Instance.new("Frame")
tradeFrame.Size = UDim2.new(1, 0, 1, 0)
tradeFrame.BackgroundColor3 = Color3.fromRGB(95, 125, 90)
tradeFrame.BorderSizePixel = 0
tradeFrame.Parent = tradeGui

local tradeCorner = Instance.new("UICorner")
tradeCorner.CornerRadius = UDim.new(0.15, 0)
tradeCorner.Parent = tradeFrame

local tradeIcon = Instance.new("ImageLabel")
tradeIcon.Size = UDim2.new(0.35, 0, 0.35, 0)
tradeIcon.Position = UDim2.new(0.1, 0, 0.3, 0)
tradeIcon.BackgroundTransparency = 1
tradeIcon.Image = "rbxasset://textures/ui/GuiImagePlaceholder.png" -- Replace with handshake emoji texture
tradeIcon.Parent = tradeFrame

local tradeText = Instance.new("TextLabel")
tradeText.Size = UDim2.new(0.5, 0, 0.3, 0)
tradeText.Position = UDim2.new(0.45, 0, 0.35, 0)
tradeText.BackgroundTransparency = 1
tradeText.Text = "Trade"
tradeText.TextColor3 = Color3.fromRGB(255, 255, 255)
tradeText.TextScaled = true
tradeText.Font = Enum.Font.GothamBold
tradeText.TextStrokeTransparency = 0.5
tradeText.Parent = tradeFrame

local tradeClick = Instance.new("ClickDetector")
tradeClick.MaxActivationDistance = 20
tradeClick.Parent = tradePart

tradeClick.MouseClick:Connect(function(player)
	local remoteEvent = game.ReplicatedStorage:FindFirstChild("OpenTradeUI")
	if remoteEvent then
		remoteEvent:FireServer()
	end
end)

-- Button 2: Shop (Purple with notification badge)
local shopPart = Instance.new("Part")
shopPart.Name = "ShopButton"
shopPart.Size = Vector3.new(5, 5, 0.5)
shopPart.Position = startPos - Vector3.new(0, spacing, 0)
shopPart.Anchored = true
shopPart.CanCollide = false
shopPart.Color = Color3.fromRGB(120, 80, 150)
shopPart.Material = Enum.Material.SmoothPlastic
shopPart.Parent = uiFolder

local shopGui = Instance.new("SurfaceGui")
shopGui.Face = Enum.NormalId.Front
shopGui.Parent = shopPart

local shopFrame = Instance.new("Frame")
shopFrame.Size = UDim2.new(1, 0, 1, 0)
shopFrame.BackgroundColor3 = Color3.fromRGB(120, 80, 150)
shopFrame.BorderSizePixel = 0
shopFrame.Parent = shopGui

local shopCorner = Instance.new("UICorner")
shopCorner.CornerRadius = UDim.new(0.15, 0)
shopCorner.Parent = shopFrame

-- Shop icon (store building)
local shopIcon = Instance.new("ImageLabel")
shopIcon.Size = UDim2.new(0.5, 0, 0.35, 0)
shopIcon.Position = UDim2.new(0.25, 0, 0.2, 0)
shopIcon.BackgroundTransparency = 1
shopIcon.Image = "rbxasset://textures/ui/GuiImagePlaceholder.png"
shopIcon.Parent = shopFrame

-- Red notification badge with "24"
local shopBadge = Instance.new("Frame")
shopBadge.Size = UDim2.new(0.25, 0, 0.25, 0)
shopBadge.Position = UDim2.new(0.15, 0, 0.1, 0)
shopBadge.BackgroundColor3 = Color3.fromRGB(220, 40, 40)
shopBadge.BorderSizePixel = 0
shopBadge.ZIndex = 2
shopBadge.Parent = shopFrame

local badgeCorner = Instance.new("UICorner")
badgeCorner.CornerRadius = UDim.new(0.2, 0)
badgeCorner.Parent = shopBadge

local badgeNum = Instance.new("TextLabel")
badgeNum.Size = UDim2.new(1, 0, 1, 0)
badgeNum.BackgroundTransparency = 1
badgeNum.Text = "24"
badgeNum.TextColor3 = Color3.fromRGB(255, 255, 255)
badgeNum.TextScaled = true
badgeNum.Font = Enum.Font.GothamBold
badgeNum.Parent = shopBadge

local shopText = Instance.new("TextLabel")
shopText.Size = UDim2.new(0.8, 0, 0.25, 0)
shopText.Position = UDim2.new(0.1, 0, 0.7, 0)
shopText.BackgroundTransparency = 1
shopText.Text = "Shop"
shopText.TextColor3 = Color3.fromRGB(255, 255, 255)
shopText.TextScaled = true
shopText.Font = Enum.Font.GothamBold
shopText.TextStrokeTransparency = 0.5
shopText.Parent = shopFrame

local shopClick = Instance.new("ClickDetector")
shopClick.MaxActivationDistance = 20
shopClick.Parent = shopPart

shopClick.MouseClick:Connect(function(player)
	local remoteEvent = game.ReplicatedStorage:FindFirstChild("OpenShopUI")
	if remoteEvent then
		remoteEvent:FireServer()
	end
end)

-- Button 3: Rebirth (Dark gray/blue with red notification)
local rebirthPart = Instance.new("Part")
rebirthPart.Name = "RebirthButton"
rebirthPart.Size = Vector3.new(5, 5, 0.5)
rebirthPart.Position = startPos - Vector3.new(0, spacing * 2, 0)
rebirthPart.Anchored = true
rebirthPart.CanCollide = false
rebirthPart.Color = Color3.fromRGB(80, 95, 105)
rebirthPart.Material = Enum.Material.SmoothPlastic
rebirthPart.Parent = uiFolder

local rebirthGui = Instance.new("SurfaceGui")
rebirthGui.Face = Enum.NormalId.Front
rebirthGui.Parent = rebirthPart

local rebirthFrame = Instance.new("Frame")
rebirthFrame.Size = UDim2.new(1, 0, 1, 0)
rebirthFrame.BackgroundColor3 = Color3.fromRGB(80, 95, 105)
rebirthFrame.BorderSizePixel = 0
rebirthFrame.Parent = rebirthGui

local rebirthCorner = Instance.new("UICorner")
rebirthCorner.CornerRadius = UDim.new(0.15, 0)
rebirthCorner.Parent = rebirthFrame

-- Blue circle background for icon
local rebirthIconBg = Instance.new("Frame")
rebirthIconBg.Size = UDim2.new(0.55, 0, 0.55, 0)
rebirthIconBg.Position = UDim2.new(0.225, 0, 0.15, 0)
rebirthIconBg.BackgroundColor3 = Color3.fromRGB(70, 130, 180)
rebirthIconBg.BorderSizePixel = 0
rebirthIconBg.Parent = rebirthFrame

local iconBgCorner = Instance.new("UICorner")
iconBgCorner.CornerRadius = UDim.new(0.15, 0)
iconBgCorner.Parent = rebirthIconBg

-- Refresh arrows icon
local rebirthIcon = Instance.new("ImageLabel")
rebirthIcon.Size = UDim2.new(0.7, 0, 0.7, 0)
rebirthIcon.Position = UDim2.new(0.15, 0, 0.15, 0)
rebirthIcon.BackgroundTransparency = 1
rebirthIcon.Image = "rbxasset://textures/ui/GuiImagePlaceholder.png"
rebirthIcon.Parent = rebirthIconBg

-- Red notification dot
local rebirthBadge = Instance.new("Frame")
rebirthBadge.Size = UDim2.new(0.2, 0, 0.2, 0)
rebirthBadge.Position = UDim2.new(0.75, 0, 0.1, 0)
rebirthBadge.BackgroundColor3 = Color3.fromRGB(220, 40, 40)
rebirthBadge.BorderSizePixel = 0
rebirthBadge.ZIndex = 2
rebirthBadge.Parent = rebirthFrame

local rebirthBadgeCorner = Instance.new("UICorner")
rebirthBadgeCorner.CornerRadius = UDim.new(1, 0)
rebirthBadgeCorner.Parent = rebirthBadge

local rebirthText = Instance.new("TextLabel")
rebirthText.Size = UDim2.new(0.8, 0, 0.25, 0)
rebirthText.Position = UDim2.new(0.1, 0, 0.7, 0)
rebirthText.BackgroundTransparency = 1
rebirthText.Text = "Rebirth"
rebirthText.TextColor3 = Color3.fromRGB(255, 255, 255)
rebirthText.TextScaled = true
rebirthText.Font = Enum.Font.GothamBold
rebirthText.TextStrokeTransparency = 0.5
rebirthText.Parent = rebirthFrame

local rebirthClick = Instance.new("ClickDetector")
rebirthClick.MaxActivationDistance = 20
rebirthClick.Parent = rebirthPart

rebirthClick.MouseClick:Connect(function(player)
	local remoteEvent = game.ReplicatedStorage:FindFirstChild("OpenRebirthUI")
	if remoteEvent then
		remoteEvent:FireServer()
	end
end)

-- Button 4: Index (Dark gray)
local indexPart = Instance.new("Part")
indexPart.Name = "IndexButton"
indexPart.Size = Vector3.new(5, 5, 0.5)
indexPart.Position = startPos - Vector3.new(0, spacing * 3, 0)
indexPart.Anchored = true
indexPart.CanCollide = false
indexPart.Color = Color3.fromRGB(70, 80, 90)
indexPart.Material = Enum.Material.SmoothPlastic
indexPart.Parent = uiFolder

local indexGui = Instance.new("SurfaceGui")
indexGui.Face = Enum.NormalId.Front
indexGui.Parent = indexPart

local indexFrame = Instance.new("Frame")
indexFrame.Size = UDim2.new(1, 0, 1, 0)
indexFrame.BackgroundColor3 = Color3.fromRGB(70, 80, 90)
indexFrame.BorderSizePixel = 0
indexFrame.Parent = indexGui

local indexCorner = Instance.new("UICorner")
indexCorner.CornerRadius = UDim.new(0.15, 0)
indexCorner.Parent = indexFrame

local indexIcon = Instance.new("ImageLabel")
indexIcon.Size = UDim2.new(0.5, 0, 0.35, 0)
indexIcon.Position = UDim2.new(0.25, 0, 0.2, 0)
indexIcon.BackgroundTransparency = 1
indexIcon.Image = "rbxasset://textures/ui/GuiImagePlaceholder.png"
indexIcon.Parent = indexFrame

local indexText = Instance.new("TextLabel")
indexText.Size = UDim2.new(0.8, 0, 0.25, 0)
indexText.Position = UDim2.new(0.1, 0, 0.7, 0)
indexText.BackgroundTransparency = 1
indexText.Text = "Index"
indexText.TextColor3 = Color3.fromRGB(255, 255, 255)
indexText.TextScaled = true
indexText.Font = Enum.Font.GothamBold
indexText.TextStrokeTransparency = 0.5
indexText.Parent = indexFrame

local indexClick = Instance.new("ClickDetector")
indexClick.MaxActivationDistance = 20
indexClick.Parent = indexPart

indexClick.MouseClick:Connect(function(player)
	local remoteEvent = game.ReplicatedStorage:FindFirstChild("OpenIndexUI")
	if remoteEvent then
		remoteEvent:FireServer()
	end
end)

-- Button 5: Duels (Dark gray - partially visible in image)
local duelsPart = Instance.new("Part")
duelsPart.Name = "DuelsButton"
duelsPart.Size = Vector3.new(5, 5, 0.5)
duelsPart.Position = startPos - Vector3.new(0, spacing * 4, 0)
duelsPart.Anchored = true
duelsPart.CanCollide = false
duelsPart.Color = Color3.fromRGB(65, 75, 85)
duelsPart.Material = Enum.Material.SmoothPlastic
duelsPart.Parent = uiFolder

local duelsGui = Instance.new("SurfaceGui")
duelsGui.Face = Enum.NormalId.Front
duelsGui.Parent = duelsPart

local duelsFrame = Instance.new("Frame")
duelsFrame.Size = UDim2.new(1, 0, 1, 0)
duelsFrame.BackgroundColor3 = Color3.fromRGB(65, 75, 85)
duelsFrame.BorderSizePixel = 0
duelsFrame.Parent = duelsGui

local duelsCorner = Instance.new("UICorner")
duelsCorner.CornerRadius = UDim.new(0.15, 0)
duelsCorner.Parent = duelsFrame

local duelsText = Instance.new("TextLabel")
duelsText.Size = UDim2.new(0.8, 0, 0.25, 0)
duelsText.Position = UDim2.new(0.1, 0, 0.7, 0)
duelsText.BackgroundTransparency = 1
duelsText.Text = "Duels"
duelsText.TextColor3 = Color3.fromRGB(255, 255, 255)
duelsText.TextScaled = true
duelsText.Font = Enum.Font.GothamBold
duelsText.TextStrokeTransparency = 0.5
duelsText.Parent = duelsFrame

local duelsClick = Instance.new("ClickDetector")
duelsClick.MaxActivationDistance = 20
duelsClick.Parent = duelsPart

duelsClick.MouseClick:Connect(function(player)
	print("Duels not implemented yet!")
end)

print("✅ Created 5 3D UI buttons in Workspace!")
print("📍 Move the UIButtons folder to position them where you want")
