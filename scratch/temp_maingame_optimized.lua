local Debris = game:GetService("Debris")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
-- Create remote events if they don't exist
local dropRequest = ReplicatedStorage:FindFirstChild("EggDropRequest") or Instance.new("RemoteEvent")
dropRequest.Name = "EggDropRequest"
dropRequest.Parent = ReplicatedStorage
local hatchRequest = ReplicatedStorage:FindFirstChild("EggHatchRequest") or Instance.new("RemoteEvent")
hatchRequest.Name = "EggHatchRequest"
hatchRequest.Parent = ReplicatedStorage
local showNotification = ReplicatedStorage:FindFirstChild("ShowHatchNotification") or Instance.new("RemoteEvent")
showNotification.Name = "ShowHatchNotification"
showNotification.Parent = ReplicatedStorage
local startTimer = ReplicatedStorage:FindFirstChild("StartHatchTimer") or Instance.new("RemoteEvent")
startTimer.Name = "StartHatchTimer"
startTimer.Parent = ReplicatedStorage
local upgradeRequest = ReplicatedStorage:FindFirstChild("EggUpgradeRequest") or Instance.new("RemoteEvent")
upgradeRequest.Name = "EggUpgradeRequest"
upgradeRequest.Parent = ReplicatedStorage
local showRareSpawn = ReplicatedStorage:FindFirstChild("ShowRareSpawnNotification") or Instance.new("RemoteEvent")
showRareSpawn.Name = "ShowRareSpawnNotification"
showRareSpawn.Parent = ReplicatedStorage
local weatherChanged = ReplicatedStorage:FindFirstChild("WeatherEventChanged") or Instance.new("RemoteEvent")
weatherChanged.Name = "WeatherEventChanged"
weatherChanged.Parent = ReplicatedStorage
local rebirthRequest = ReplicatedStorage:FindFirstChild("RebirthRequest") or Instance.new("RemoteEvent")
rebirthRequest.Name = "RebirthRequest"
rebirthRequest.Parent = ReplicatedStorage
local unlockPlotRequest = ReplicatedStorage:FindFirstChild("UnlockPlotRequest") or Instance.new("RemoteEvent")
unlockPlotRequest.Name = "UnlockPlotRequest"
unlockPlotRequest.Parent = ReplicatedStorage
local claimGardenRequest = ReplicatedStorage:FindFirstChild("ClaimGardenRequest") or Instance.new("RemoteEvent")
claimGardenRequest.Name = "ClaimGardenRequest"
claimGardenRequest.Parent = ReplicatedStorage
local showOfflineEarnings = ReplicatedStorage:FindFirstChild("ShowOfflineEarnings") or Instance.new("RemoteEvent")
showOfflineEarnings.Name = "ShowOfflineEarnings"
showOfflineEarnings.Parent = ReplicatedStorage
local tradeInviteRequest = ReplicatedStorage:FindFirstChild("TradeInviteRequest") or Instance.new("RemoteEvent")
tradeInviteRequest.Name = "TradeInviteRequest"
tradeInviteRequest.Parent = ReplicatedStorage
local tradeAction = ReplicatedStorage:FindFirstChild("TradeAction") or Instance.new("RemoteEvent")
tradeAction.Name = "TradeAction"
tradeAction.Parent = ReplicatedStorage
local globalEventChanged = ReplicatedStorage:FindFirstChild("GlobalEventChanged") or Instance.new("RemoteEvent")
globalEventChanged.Name = "GlobalEventChanged"
globalEventChanged.Parent = ReplicatedStorage
local applyMutationVisuals
-- ============================================
-- ENFORCE R6 ONLY
-- ============================================
game.Players.PlayerAdded:Connect(function(player)
	player.CharacterAdded:Connect(function(char)
		if char:GetAttribute("ForcedR6") then return end
		task.wait(0.2)
		local isR15 = char:FindFirstChild("UpperTorso") ~= nil
		if isR15 then
			local success, r6Model = pcall(function()
				return game.Players:CreateHumanoidModelFromUserId(player.UserId, Enum.AvatarType.R6)
			end)
			if success and r6Model then
				r6Model.Name = player.Name
				r6Model:SetAttribute("ForcedR6", true)
				local spawnCF = char:GetPrimaryPartCFrame()
				r6Model:SetPrimaryPartCFrame(spawnCF)
				player.Character = r6Model
				r6Model.Parent = workspace
				char:Destroy()
			else
				warn("[Server] Failed to force R6 avatar for " .. player.Name)
			end
		end
	end)
end)
-- ============================================
-- GARDEN ENVIRONMENT BUILDER (1:1 Premium Garden)
-- ============================================
local function applyLegacyStuds(part)
	part.Material = Enum.Material.Plastic
	part.TopSurface = Enum.SurfaceType.Studs
	part.BottomSurface = Enum.SurfaceType.Studs
	part.LeftSurface = Enum.SurfaceType.Studs
	part.RightSurface = Enum.SurfaceType.Studs
	part.FrontSurface = Enum.SurfaceType.Studs
	part.BackSurface = Enum.SurfaceType.Studs
end
local function setupLighting()
	pcall(function()
		local Lighting = game:GetService("Lighting")
		
		pcall(function()
			Lighting.Technology = Enum.Technology.ShadowMap
		end)
		
		pcall(function() Lighting.Brightness = 1.8 end)
		pcall(function() Lighting.ClockTime = 14.5 end)
		pcall(function() Lighting.GeographicLatitude = 45 end)
		pcall(function() Lighting.ExposureCompensation = -0.08 end)
		pcall(function() Lighting.ShadowSoftness = 0.65 end)
		pcall(function() Lighting.EnvironmentDiffuseScale = 1.0 end)
		pcall(function() Lighting.EnvironmentSpecularScale = 0.25 end)
		pcall(function() Lighting.OutdoorAmbient = Color3.fromRGB(120, 130, 145) end)
		pcall(function() Lighting.Ambient = Color3.fromRGB(75, 75, 80) end)
		pcall(function() Lighting.ColorShift_Top = Color3.fromRGB(255, 246, 235) end)
		pcall(function() Lighting.ColorShift_Bottom = Color3.fromRGB(235, 242, 235) end)
		
		-- Clear all legacy post effects
		for _, child in ipairs(Lighting:GetChildren()) do
			local isEffect = false
			pcall(function()
				isEffect = child:IsA("PostEffect") or child:IsA("Sky") or child:IsA("Atmosphere")
			end)
			if isEffect then
				pcall(function() child:Destroy() end)
			end
		end
		
		-- Slight atmosphere for distance depth only (clean map visibility)
		pcall(function()
			local atmosphere = Instance.new("Atmosphere")
			atmosphere.Density = 0.05
			atmosphere.Offset = 0.25
			atmosphere.Haze = 0.1
			atmosphere.Color = Color3.fromRGB(220, 235, 255)
			atmosphere.Decay = Color3.fromRGB(200, 215, 240)
			atmosphere.Glare = 0.0
			atmosphere.HazeColor = Color3.fromRGB(225, 235, 245)
			atmosphere.Parent = Lighting
		end)
		
		-- Minimal bloom
		pcall(function()
			local bloom = Instance.new("BloomEffect")
			bloom.Intensity = 0.08
			bloom.Size = 4
			bloom.Threshold = 0.95
			bloom.Parent = Lighting
		end)
		
		-- Balanced color correction (cozy, warm, slightly saturated simulator style)
		pcall(function()
			local colorCorr = Instance.new("ColorCorrectionEffect")
			colorCorr.Contrast = 0.08
			colorCorr.Saturation = 0.20
			colorCorr.Brightness = 0.0
			colorCorr.TintColor = Color3.fromRGB(255, 254, 251)
			colorCorr.Parent = Lighting
		end)
		pcall(function()
			local sky = Instance.new("Sky")
			sky.SkyboxBk = "rbxassetid://8057279313"
			sky.SkyboxDn = "rbxassetid://8057279532"
			sky.SkyboxFt = "rbxassetid://8057279672"
			sky.SkyboxLf = "rbxassetid://8057279822"
			sky.SkyboxRt = "rbxassetid://8057280016"
			sky.SkyboxUp = "rbxassetid://8057280145"
			sky.SunSize = 12
			sky.SunTextureId = "rbxassetid://603415174"
			sky.MoonSize = 0
			sky.Parent = Lighting
		end)
	end)
end
local function buildGarden()
	-- Apply studs to the main game Baseplate if it exists in workspace
	local baseplate = workspace:FindFirstChild("Baseplate") or workspace:FindFirstChild("BasePlate")
	if baseplate and baseplate:IsA("BasePart") then
		pcall(function()
			baseplate.Color = Color3.fromRGB(82, 162, 82)
		end)
		pcall(function()
			applyLegacyStuds(baseplate)
		end)
		for _, child in ipairs(baseplate:GetChildren()) do
			if child:IsA("Texture") then
				pcall(function() child:Destroy() end)
			end
		end
	end
	-- Create a parent Model for the garden to keep hierarchy clean
	local gardenModel = workspace:FindFirstChild("PremiumGarden")
	if gardenModel then gardenModel:Destroy() end
	
	gardenModel = Instance.new("Model")
	gardenModel.Name = "PremiumGarden"
	-- 6 Garden centers (3 on Left, 3 on Right)
	local gardenOffsets = {
		-- Row 1: X = -65
		Vector3.new(-65, 0, -90),
		Vector3.new(-65, 0, 0),
		Vector3.new(-65, 0, 90),
		
		-- Row 2: X = 65
		Vector3.new(65, 0, -90),
		Vector3.new(65, 0, 0),
		Vector3.new(65, 0, 90)
	}
	local plotPositions = {}
	for gardenIndex, center in ipairs(gardenOffsets) do
		local localGarden = Instance.new("Model")
		localGarden.Name = "GardenPlot_" .. gardenIndex
		localGarden.Parent = gardenModel
		-- Garden is 50x50 studs. Left row has entrance on East (X=25), Right row has entrance on West (X=-25).
		local isLeftRow = (center.X < 0)
		-- Two Soil Beds: Top Bed (Z = 12) and Bottom Bed (Z = -12)
		local bedWidth = 16
		local bedLength = 40
		local bedHeight = 0.4
		
		-- Bed border (Wood)
		local borderThickness = 0.4
		local borderHeight = 0.8
		local borderColor = Color3.fromRGB(150, 100, 70)
		local bedZOffsets = { 12, -12 }
		for _, zOffset in ipairs(bedZOffsets) do
			local bedCenter = center + Vector3.new(0, 0, zOffset)
			-- Long sides (along X)
			local borderTop = Instance.new("Part")
			borderTop.Size = Vector3.new(bedLength + borderThickness * 2, borderHeight, borderThickness)
			borderTop.Position = bedCenter + Vector3.new(0, borderHeight/2 - bedHeight/2, bedWidth/2 + borderThickness/2)
			borderTop.Color = borderColor
			borderTop.Anchored = true
			applyLegacyStuds(borderTop)
			borderTop.Parent = localGarden
			
			local borderBottom = Instance.new("Part")
			borderBottom.Size = Vector3.new(bedLength + borderThickness * 2, borderHeight, borderThickness)
			borderBottom.Position = bedCenter + Vector3.new(0, borderHeight/2 - bedHeight/2, -bedWidth/2 - borderThickness/2)
			borderBottom.Color = borderColor
			borderBottom.Anchored = true
			applyLegacyStuds(borderBottom)
			borderBottom.Parent = localGarden
			-- Short sides (along Z)
			local borderLeft = Instance.new("Part")
			borderLeft.Size = Vector3.new(borderThickness, borderHeight, bedWidth)
			borderLeft.Position = bedCenter + Vector3.new(-bedLength/2 - borderThickness/2, borderHeight/2 - bedHeight/2, 0)
			borderLeft.Color = borderColor
			borderLeft.Anchored = true
			applyLegacyStuds(borderLeft)
			borderLeft.Parent = localGarden
			local borderRight = Instance.new("Part")
			borderRight.Size = Vector3.new(borderThickness, borderHeight, bedWidth)
			borderRight.Position = bedCenter + Vector3.new(bedLength/2 + borderThickness/2, borderHeight/2 - bedHeight/2, 0)
			borderRight.Color = borderColor
			borderRight.Anchored = true
			applyLegacyStuds(borderRight)
			borderRight.Parent = localGarden
			-- Plots (2 plots along the X axis)
			local numPlots = 2
			local plotLen = bedLength / numPlots
			
			for i = 1, numPlots do
				local offsetX = -bedLength/2 + (i - 0.5) * plotLen
				local plotPos = bedCenter + Vector3.new(offsetX, 0, 0)
				table.insert(plotPositions, plotPos)
				
				-- Bed divider (Wood) between the 2 plots
				if i < numPlots then
					local divider = Instance.new("Part")
					divider.Size = Vector3.new(borderThickness, borderHeight - 0.1, bedWidth)
					divider.Position = bedCenter + Vector3.new(-bedLength/2 + i * plotLen, (borderHeight - 0.1)/2 - bedHeight/2, 0)
					divider.Color = borderColor
					divider.Anchored = true
					applyLegacyStuds(divider)
					divider.Parent = localGarden
				end
			end
		end
		-- Enclosing Wooden Fence (Spaced every 10 studs along 50x50 fence)
		local fenceWidth = 50
		local fenceLength = 50
		local fenceHeight = 4.0
		local postSize = 0.8
		local fenceColor = Color3.fromRGB(160, 115, 80)
		
		local spawnedPosts = {}
		local function createFencePost(pos)
			local key = string.format("%.1f,%.1f", pos.X, pos.Z)
			if spawnedPosts[key] then return spawnedPosts[key] end
			
			local post = Instance.new("Part")
			post.Size = Vector3.new(postSize, fenceHeight, postSize)
			post.Position = pos + Vector3.new(0, fenceHeight/2 - 0.2, 0)
			post.Color = fenceColor
			post.Anchored = true
			applyLegacyStuds(post)
			post.Parent = localGarden
			spawnedPosts[key] = post
			return post
		end
		
		local function createFenceRails(pos1, pos2)
			local dist = (pos1 - pos2).Magnitude
			local centerPos = (pos1 + pos2) / 2
			
			local railHeights = { 1.2, 2.8 }
			for _, h in ipairs(railHeights) do
				local rail = Instance.new("Part")
				rail.Size = Vector3.new(0.4, 0.4, dist)
				rail.Position = centerPos + Vector3.new(0, h, 0)
				-- Correct lookAt by keeping target height identical to rail height!
				local lookTarget = pos2 + Vector3.new(0, h, 0)
				rail.CFrame = CFrame.new(rail.Position, lookTarget)
				rail.Color = fenceColor
				rail.Anchored = true
				applyLegacyStuds(rail)
				rail.Parent = localGarden
			end
		end
		
		local borderX = 25
		local borderZ = 25
		
		local leftPosts = {}
		local rightPosts = {}
		local frontPosts = {}
		local backPosts = {}
		
		-- Along Z axis (-25 to 25)
		for z = -borderZ, borderZ, 10 do
			if isLeftRow then
				table.insert(leftPosts, center + Vector3.new(-borderX, 0, z))
				if math.abs(z) > 4 then
					table.insert(rightPosts, center + Vector3.new(borderX, 0, z))
				end
			else
				if math.abs(z) > 4 then
					table.insert(leftPosts, center + Vector3.new(-borderX, 0, z))
				end
				table.insert(rightPosts, center + Vector3.new(borderX, 0, z))
			end
		end
		
		-- Along X axis (-25 to 25)
		for x = -borderX, borderX, 10 do
			table.insert(frontPosts, center + Vector3.new(x, 0, borderZ))
			table.insert(backPosts, center + Vector3.new(x, 0, -borderZ))
		end
		
		-- Spawn closed fences
		local function spawnFenceLine(posts)
			local prevPost = nil
			for _, p in ipairs(posts) do
				createFencePost(p)
				if prevPost then createFenceRails(prevPost, p) end
				prevPost = p
			end
		end
		-- Spawn left fence
		if isLeftRow then
			spawnFenceLine(leftPosts)
		else
			local topWing = {}
			local bottomWing = {}
			for _, p in ipairs(leftPosts) do
				if p.Z < center.Z then
					table.insert(topWing, p)
				else
					table.insert(bottomWing, p)
				end
			end
			table.sort(topWing, function(a,b) return a.Z > b.Z end)
			spawnFenceLine(topWing)
			table.sort(bottomWing, function(a,b) return a.Z < b.Z end)
			spawnFenceLine(bottomWing)
		end
		
		-- Spawn right fence
		if not isLeftRow then
			spawnFenceLine(rightPosts)
		else
			local topWing = {}
			local bottomWing = {}
			for _, p in ipairs(rightPosts) do
				if p.Z < center.Z then
					table.insert(topWing, p)
				else
					table.insert(bottomWing, p)
				end
			end
			table.sort(topWing, function(a,b) return a.Z > b.Z end)
			spawnFenceLine(topWing)
			table.sort(bottomWing, function(a,b) return a.Z < b.Z end)
			spawnFenceLine(bottomWing)
		end
		
		-- Spawn front and back fences
		spawnFenceLine(frontPosts)
		spawnFenceLine(backPosts)
		
		-- Wooden signpost next to entrance gap
		local signPostPos
		local signRotY
		if isLeftRow then
			signPostPos = center + Vector3.new(25.5, 0, -5.0)
			signRotY = math.rad(-90)
		else
			signPostPos = center + Vector3.new(-25.5, 0, -5.0)
			signRotY = math.rad(90)
		end
		
		local signPost = createFencePost(signPostPos)
		
		local signBoard = Instance.new("Part")
		signBoard.Size = Vector3.new(3.5, 1.5, 0.4)
		signBoard.Position = signPostPos + Vector3.new(0, 4.2, 0)
		signBoard.CFrame = CFrame.new(signBoard.Position) * CFrame.Angles(0, signRotY, 0)
		signBoard.Color = Color3.fromRGB(150, 100, 70)
		signBoard.Anchored = true
		applyLegacyStuds(signBoard)
		signBoard.Parent = localGarden
		
		local sgui = Instance.new("SurfaceGui")
		sgui.Face = Enum.NormalId.Front
		sgui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
		sgui.PixelsPerStud = 50
		sgui.Parent = signBoard
		
		local txt = Instance.new("TextLabel")
		txt.Size = UDim2.new(1, 0, 1, 0)
		txt.BackgroundTransparency = 1
		txt.Text = "GARDEN " .. gardenIndex
		txt.TextColor3 = Color3.fromRGB(240, 220, 180)
		txt.TextSize = 20
		txt.Font = Enum.Font.GothamBold
		txt.Parent = sgui
	end
	gardenModel.Parent = workspace
	return plotPositions
end
-- ============================================
-- EGG RARITY CONFIGURATION & VFX HELPERS
-- ============================================
local Rarities = {
	Common = {
		Name = "Common Egg",
		Color = Color3.fromRGB(120, 200, 80),
		Chance = 55,
		Multiplier = 1.0,
		EggColor = Color3.fromRGB(220, 240, 200),
		Material = Enum.Material.SmoothPlastic,
		VFXColor = Color3.fromRGB(120, 200, 80),
		ParticleTexture = "rbxassetid://244222079"
	},
	Rare = {
		Name = "Frost Egg",
		Color = Color3.fromRGB(0, 180, 255),
		Chance = 30,
		Multiplier = 1.8,
		EggColor = Color3.fromRGB(150, 220, 255),
		Material = Enum.Material.Glass,
		VFXColor = Color3.fromRGB(0, 240, 255),
		ParticleTexture = "rbxassetid://90656094"
	},
	Epic = {
		Name = "Magma Egg",
		Color = Color3.fromRGB(255, 60, 0),
		Chance = 12,
		Multiplier = 3.5,
		EggColor = Color3.fromRGB(255, 100, 50),
		Material = Enum.Material.Slate,
		VFXColor = Color3.fromRGB(255, 80, 0),
		ParticleTexture = "rbxassetid://241517445"
	},
	Legendary = {
		Name = "Golden Dragon Egg",
		Color = Color3.fromRGB(255, 215, 0),
		Chance = 3,
		Multiplier = 7.0,
		EggColor = Color3.fromRGB(255, 215, 0),
		Material = Enum.Material.Metal,
		VFXColor = Color3.fromRGB(255, 215, 0),
		ParticleTexture = "rbxassetid://244222079"
	},
	Meowl = {
		Name = "Meowl",
		Color = Color3.fromRGB(150, 100, 220),
		Chance = 1.8,
		Multiplier = 12.0,
		EggColor = Color3.fromRGB(150, 100, 220),
		Material = Enum.Material.SmoothPlastic,
		VFXColor = Color3.fromRGB(180, 140, 255),
		ParticleTexture = "rbxassetid://244222079"
	},
	StrawberryElephant = {
		Name = "Strawberry Elephant",
		Color = Color3.fromRGB(255, 120, 160),
		Chance = 1.0,
		Multiplier = 20.0,
		EggColor = Color3.fromRGB(255, 120, 160),
		Material = Enum.Material.SmoothPlastic,
		VFXColor = Color3.fromRGB(255, 150, 180),
		ParticleTexture = "rbxassetid://244222079"
	},
	OGToilet = {
		Name = "OG Toilet",
		Color = Color3.fromRGB(245, 245, 245),
		Chance = 0.2,
		Multiplier = 40.0,
		EggColor = Color3.fromRGB(245, 245, 245),
		Material = Enum.Material.SmoothPlastic,
		VFXColor = Color3.fromRGB(255, 255, 255),
		ParticleTexture = "rbxassetid://244222079"
	},
	Divine = {
		Name = "Divine Egg",
		Color = Color3.fromRGB(240, 240, 255),
		Chance = 0.5,
		Multiplier = 35.0,
		EggColor = Color3.fromRGB(255, 255, 224),
		Material = Enum.Material.Neon,
		VFXColor = Color3.fromRGB(255, 223, 0),
		ParticleTexture = "rbxassetid://244222079"
	}
}
local function selectRandomRarity()
	local randVal = math.random(1, 100)
	if randVal <= 3 then
		return "Legendary"
	elseif randVal <= 15 then
		return "Epic"
	elseif randVal <= 45 then
		return "Rare"
	else
		return "Common"
	end
end
local function applyEggRarityVisuals(eggPartOrModel, rarityName)
	local rarityData = Rarities[rarityName] or Rarities.Common
	
	-- Skip coloring for custom model templates (Meowl, Elephant, Toilet, Tiny Dragon)
	local isSpecialModel = false
	if eggPartOrModel:IsA("Model") then
		if eggPartOrModel.Name == "MeowlTemplate" or eggPartOrModel.Name == "StrawberryElephantTemplate" or eggPartOrModel.Name == "OGToiletTemplate" or eggPartOrModel.Name == "TinyDragonTemplate" then
			isSpecialModel = true
		end
	else
		local p = eggPartOrModel.Parent
		if p and p:IsA("Model") and (p.Name == "MeowlTemplate" or p.Name == "StrawberryElephantTemplate" or p.Name == "OGToiletTemplate" or p.Name == "TinyDragonTemplate") then
			isSpecialModel = true
		end
	end
	
	if not isSpecialModel then
		if eggPartOrModel:IsA("BasePart") then
			eggPartOrModel.Color = rarityData.EggColor
			eggPartOrModel.Material = rarityData.Material
		end
		
		-- Color all child parts (both Lego and Voxel parts!)
		for _, child in ipairs(eggPartOrModel:GetDescendants()) do
			if child:IsA("BasePart") and (child.Name == "LegoEggPart" or child.Name == "LegoStud" or child.Name == "VoxelEggPart" or child.Name == "Root") then
				child.Color = rarityData.EggColor
				child.Material = rarityData.Material
			end
		end
	end
	
	-- Highlight glow setup
	local highlight = eggPartOrModel:FindFirstChildWhichIsA("Highlight")
	if highlight then highlight:Destroy() end
	
	-- Clean up existing effects recursively
	for _, child in ipairs(eggPartOrModel:GetDescendants()) do
		if child:IsA("ParticleEmitter") or child:IsA("PointLight") or child:IsA("Sparkles") then
			child:Destroy()
		end
	end
	
	local effectParent = eggPartOrModel:IsA("Model") and (eggPartOrModel.PrimaryPart or eggPartOrModel:FindFirstChildWhichIsA("BasePart")) or eggPartOrModel
	if not effectParent then return end
	
	-- EFFECT 1: Core Aura Emitter (rising theme particles - subtle and elegant)
	local coreAura = Instance.new("ParticleEmitter")
	coreAura.Name = "RarityAura"
	coreAura.Texture = rarityData.ParticleTexture
	coreAura.Color = ColorSequence.new(rarityData.VFXColor)
	coreAura.Size = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 0.15),
		NumberSequenceKeypoint.new(0.5, 0.45),
		NumberSequenceKeypoint.new(1, 0)
	})
	coreAura.Lifetime = NumberRange.new(0.8, 1.4)
	coreAura.Speed = NumberRange.new(0.4, 1.5)
	coreAura.Acceleration = Vector3.new(0, 1.8, 0)
	coreAura.LightInfluence = 0
	coreAura.Enabled = true
	
	local baseRate = (rarityName == "Legendary" and 15) or (rarityName == "Epic" and 10) or (rarityName == "Rare" and 6) or 2
	coreAura.Rate = baseRate
	coreAura.SpreadAngle = Vector2.new(25, 25)
	coreAura.Parent = effectParent
	
	-- EFFECT 2: Twinkling Star Sparkles (subtle stars shooting outward)
	local sparkleTexture = "rbxassetid://244222079"
	local sparkles = Instance.new("ParticleEmitter")
	sparkles.Name = "RaritySparkles"
	sparkles.Texture = sparkleTexture
	sparkles.Color = ColorSequence.new({
		ColorSequenceKeypoint.new(0, Color3.fromRGB(255, 255, 255)),
		ColorSequenceKeypoint.new(0.2, rarityData.VFXColor),
		ColorSequenceKeypoint.new(1, rarityData.VFXColor)
	})
	sparkles.Size = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 0),
		NumberSequenceKeypoint.new(0.15, 0.35),
		NumberSequenceKeypoint.new(0.6, 0.3),
		NumberSequenceKeypoint.new(1, 0)
	})
	sparkles.Lifetime = NumberRange.new(0.5, 0.9)
	sparkles.Speed = NumberRange.new(1.2, 2.6)
	sparkles.Drag = 2.0
	sparkles.SpreadAngle = Vector2.new(120, 120)
	sparkles.LightInfluence = 0
	sparkles.Enabled = true
	
	local sparkleRate = (rarityName == "Legendary" and 8) or (rarityName == "Epic" and 5) or (rarityName == "Rare" and 3) or 1
	sparkles.Rate = sparkleRate
	sparkles.Parent = effectParent
	
	-- EFFECT 3: PointLight (dynamic light emission - slightly softer)
	local light = Instance.new("PointLight")
	light.Name = "EggGlowLight"
	light.Color = rarityData.Color
	light.Brightness = (rarityName == "Legendary" and 3.2) or (rarityName == "Epic" and 2.2) or (rarityName == "Rare" and 1.4) or 0.8
	light.Range = (rarityName == "Legendary" and 10) or (rarityName == "Epic" and 8) or (rarityName == "Rare" and 6) or 4.0
	light.Shadows = true
	light.Enabled = true
	light.Parent = effectParent
	
	-- Decals Tinting
	for _, child in ipairs(eggPartOrModel:GetDescendants()) do
		if child:IsA("Decal") then
			child.Color3 = rarityData.Color
		end
	end
end
-- Wait for the default egg model to use as a template
-- Clean up original EggModel in workspace if it exists
local eggModel = workspace:FindFirstChild("EggModel")
if eggModel then eggModel:Destroy() end
-- Helper function to programmatically construct the Voxel Egg template
local function createVoxelEggTemplate()
	local model = Instance.new("Model")
	model.Name = "DragonEggTemplate"
	local root = Instance.new("Part")
	root.Name = "Root"
	root.Size = Vector3.new(1.5, 2.2, 1.5)
	root.Transparency = 1
	root.Anchored = true
	root.CanCollide = false
	root.Parent = model
	model.PrimaryPart = root
	
	-- Helper to create welded parts inside the voxel egg
	local function createEggPart(name, size, relativeCFrame, color, material)
		local part = Instance.new("Part")
		part.Name = name
		part.Size = size
		part.Color = color
		part.Material = material or Enum.Material.SmoothPlastic
		part.Anchored = false
		part.CanCollide = false
		part.Parent = model
		
		part.CFrame = root.CFrame * (relativeCFrame or CFrame.new())
		
		local weld = Instance.new("Weld")
		weld.Part0 = root
		weld.Part1 = part
		weld.C0 = relativeCFrame or CFrame.new()
		weld.Parent = part
		return part
	end
	
	-- Colors from reference image
	local cyan = Color3.fromRGB(0, 204, 255)
	local magenta = Color3.fromRGB(244, 60, 180)
	local yellow = Color3.fromRGB(255, 230, 0)
	local limeGreen = Color3.fromRGB(100, 230, 50)
	local white = Color3.fromRGB(255, 255, 255)
	local darkBlue = Color3.fromRGB(20, 24, 75)
	
	-- Stacked voxel layers
	-- Layer 1 (Bottom): size (1.0, 0.2, 1.0), Y = -0.7
	createEggPart("VoxelEggPart", Vector3.new(1.0, 0.2, 1.0), CFrame.new(0, -0.7, 0), cyan)
	
	-- Layer 2: size (1.2, 0.2, 1.2), Y = -0.5
	createEggPart("VoxelEggPart", Vector3.new(1.2, 0.2, 1.2), CFrame.new(0, -0.5, 0), cyan)
	
	-- Layers 3-6 (Main Body): size (1.4, 0.2, 1.4), Y = -0.3, -0.1, 0.1, 0.3
	createEggPart("VoxelEggPart", Vector3.new(1.4, 0.2, 1.4), CFrame.new(0, -0.3, 0), cyan)
	createEggPart("VoxelEggPart", Vector3.new(1.4, 0.2, 1.4), CFrame.new(0, -0.1, 0), cyan)
	createEggPart("VoxelEggPart", Vector3.new(1.4, 0.2, 1.4), CFrame.new(0, 0.1, 0), cyan)
	createEggPart("VoxelEggPart", Vector3.new(1.4, 0.2, 1.4), CFrame.new(0, 0.3, 0), cyan)
	
	-- Layer 7 (Yellow belt): size (1.2, 0.15, 1.2), Y = 0.475
	createEggPart("VoxelEggPart", Vector3.new(1.2, 0.15, 1.2), CFrame.new(0, 0.475, 0), yellow)
	
	-- Layer 8 (Green top): size (1.0, 0.2, 1.0), Y = 0.65
	createEggPart("VoxelEggPart", Vector3.new(1.0, 0.2, 1.0), CFrame.new(0, 0.65, 0), limeGreen)
	
	-- Layer 9 (Top cap): size (0.8, 0.1, 0.8), Y = 0.8
	createEggPart("VoxelEggPart", Vector3.new(0.8, 0.1, 0.8), CFrame.new(0, 0.8, 0), limeGreen)
	
	-- Corner Pink/Magenta Stripes (vertical bars on the 4 corners of the cyan block body)
	createEggPart("VoxelEggPart", Vector3.new(0.22, 0.8, 0.22), CFrame.new(0.6, 0.0, -0.6), magenta)
	createEggPart("VoxelEggPart", Vector3.new(0.22, 0.8, 0.22), CFrame.new(-0.6, 0.0, -0.6), magenta)
	createEggPart("VoxelEggPart", Vector3.new(0.22, 0.8, 0.22), CFrame.new(0.6, 0.0, 0.6), magenta)
	createEggPart("VoxelEggPart", Vector3.new(0.22, 0.8, 0.22), CFrame.new(-0.6, 0.0, 0.6), magenta)
	
	-- Horizontal Yellow accent lines on the sides (adds details)
	createEggPart("VoxelEggPart", Vector3.new(1.42, 0.08, 0.02), CFrame.new(0, -0.1, -0.7), yellow)
	createEggPart("VoxelEggPart", Vector3.new(0.02, 0.08, 1.42), CFrame.new(0.7, -0.1, 0), yellow)
	createEggPart("VoxelEggPart", Vector3.new(0.02, 0.08, 1.42), CFrame.new(-0.7, -0.1, 0), yellow)
	createEggPart("VoxelEggPart", Vector3.new(1.42, 0.08, 0.02), CFrame.new(0, -0.1, 0.7), yellow)
	
	-- White and Green studs on top of Layer 8 & 9 (adds high-fidelity detail)
	createEggPart("VoxelEggPart", Vector3.new(0.15, 0.06, 0.15), CFrame.new(0.32, 0.76, 0.32), white)
	createEggPart("VoxelEggPart", Vector3.new(0.15, 0.06, 0.15), CFrame.new(-0.32, 0.76, -0.32), white)
	createEggPart("VoxelEggPart", Vector3.new(0.15, 0.06, 0.15), CFrame.new(0.32, 0.76, -0.32), white)
	createEggPart("VoxelEggPart", Vector3.new(0.15, 0.06, 0.15), CFrame.new(-0.32, 0.76, 0.32), white)
	
	createEggPart("VoxelEggPart", Vector3.new(0.15, 0.06, 0.15), CFrame.new(0, 0.86, 0.25), limeGreen)
	createEggPart("VoxelEggPart", Vector3.new(0.15, 0.06, 0.15), CFrame.new(0.25, 0.86, 0), limeGreen)
	createEggPart("VoxelEggPart", Vector3.new(0.15, 0.06, 0.15), CFrame.new(-0.25, 0.86, 0), limeGreen)
	createEggPart("VoxelEggPart", Vector3.new(0.15, 0.06, 0.15), CFrame.new(0, 0.86, -0.25), limeGreen)
	
	-- Face: Snout (Green area)
	createEggPart("VoxelEggPart", Vector3.new(0.7, 0.35, 0.06), CFrame.new(0, -0.35, -0.71), limeGreen)
	
	-- Face: White Mouth (Stepped 'w' shape)
	createEggPart("VoxelEggPart", Vector3.new(0.08, 0.18, 0.02), CFrame.new(0.18, -0.3, -0.75), white)
	createEggPart("VoxelEggPart", Vector3.new(0.08, 0.18, 0.02), CFrame.new(-0.18, -0.3, -0.75), white)
	createEggPart("VoxelEggPart", Vector3.new(0.08, 0.12, 0.02), CFrame.new(0, -0.33, -0.75), white)
	createEggPart("VoxelEggPart", Vector3.new(0.15, 0.06, 0.02), CFrame.new(0.09, -0.37, -0.75), white)
	createEggPart("VoxelEggPart", Vector3.new(0.15, 0.06, 0.02), CFrame.new(-0.09, -0.37, -0.75), white)
	
	-- Face: Left & Right Eye backgrounds
	local eyeL = createEggPart("VoxelEggPart", Vector3.new(0.35, 0.35, 0.06), CFrame.new(0.26, 0.02, -0.71), darkBlue)
	local eyeR = createEggPart("VoxelEggPart", Vector3.new(0.35, 0.35, 0.06), CFrame.new(-0.26, 0.02, -0.71), darkBlue)
	
	-- Add pixelated white question marks inside eyes using SurfaceGuis
	local function addEyeText(eyePart)
		local sgui = Instance.new("SurfaceGui")
		sgui.Face = Enum.NormalId.Front
		sgui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
		sgui.PixelsPerStud = 120
		sgui.Parent = eyePart
		
		local label = Instance.new("TextLabel")
		label.Size = UDim2.new(1, 0, 1, 0)
		label.BackgroundTransparency = 1
		label.Text = "?"
		label.TextColor3 = white
		label.TextSize = 32
		label.Font = Enum.Font.Arcade
		label.Parent = sgui
	end
	addEyeText(eyeL)
	addEyeText(eyeR)
	
	model.Parent = ReplicatedStorage
	return model
end
-- Helper function to programmatically construct the Meowl template
local function createMeowlTemplate()
	local model = Instance.new("Model")
	model.Name = "MeowlTemplate"
	
	-- Torso (PrimaryPart) - Lavender body
	local torso = Instance.new("Part")
	torso.Name = "Torso"
	torso.Size = Vector3.new(1.0, 1.2, 1.0)
	torso.Color = Color3.fromRGB(150, 100, 220)
	torso.Material = Enum.Material.SmoothPlastic
	torso.Anchored = false
	torso.CanCollide = false
	torso.Parent = model
	model.PrimaryPart = torso
	
	-- Helper to create welded parts
	local function createPart(name, size, relativeCFrame, color)
		local part = Instance.new("Part")
		part.Name = name
		part.Size = size
		part.Color = color or torso.Color
		part.Material = Enum.Material.SmoothPlastic
		part.Anchored = false
		part.CanCollide = false
		part.Parent = model
		
		part.CFrame = torso.CFrame * (relativeCFrame or CFrame.new())
		
		local weld = Instance.new("Weld")
		weld.Part0 = torso
		weld.Part1 = part
		weld.C0 = relativeCFrame or CFrame.new()
		weld.Parent = part
		return part
	end
	
	-- Ears (Cat ears)
	createPart("LeftEar", Vector3.new(0.3, 0.3, 0.3), CFrame.new(0.35, 0.65, 0) * CFrame.Angles(0, 0, math.rad(-15)), Color3.fromRGB(120, 80, 190))
	createPart("RightEar", Vector3.new(0.3, 0.3, 0.3), CFrame.new(-0.35, 0.65, 0) * CFrame.Angles(0, 0, math.rad(15)), Color3.fromRGB(120, 80, 190))
	
	-- Eyes (Owl eyes - big yellow circles with black pupils)
	local eyeL = createPart("EyeL", Vector3.new(0.3, 0.3, 0.05), CFrame.new(0.22, 0.2, -0.52), Color3.fromRGB(255, 220, 50))
	createPart("PupilL", Vector3.new(0.12, 0.12, 0.06), CFrame.new(0.22, 0.2, -0.54), Color3.fromRGB(10, 10, 10))
	
	local eyeR = createPart("EyeR", Vector3.new(0.3, 0.3, 0.05), CFrame.new(-0.22, 0.2, -0.52), Color3.fromRGB(255, 220, 50))
	createPart("PupilR", Vector3.new(0.12, 0.12, 0.06), CFrame.new(-0.22, 0.2, -0.54), Color3.fromRGB(10, 10, 10))
	
	-- Beak (Owl beak)
	createPart("Beak", Vector3.new(0.15, 0.2, 0.15), CFrame.new(0, 0.02, -0.54) * CFrame.Angles(math.rad(15), 0, 0), Color3.fromRGB(255, 140, 0))
	
	-- Whiskers (Cat whiskers)
	createPart("WhiskerL1", Vector3.new(0.3, 0.05, 0.05), CFrame.new(0.45, -0.1, -0.52) * CFrame.Angles(0, 0, math.rad(-10)), Color3.fromRGB(255, 255, 255))
	createPart("WhiskerL2", Vector3.new(0.3, 0.05, 0.05), CFrame.new(0.45, -0.18, -0.52) * CFrame.Angles(0, 0, math.rad(10)), Color3.fromRGB(255, 255, 255))
	
	createPart("WhiskerR1", Vector3.new(0.3, 0.05, 0.05), CFrame.new(-0.45, -0.1, -0.52) * CFrame.Angles(0, 0, math.rad(10)), Color3.fromRGB(255, 255, 255))
	createPart("WhiskerR2", Vector3.new(0.3, 0.05, 0.05), CFrame.new(-0.45, -0.18, -0.52) * CFrame.Angles(0, 0, math.rad(-10)), Color3.fromRGB(255, 255, 255))
	
	-- Wings (Owl wings - short flat plates)
	createPart("LeftWing", Vector3.new(0.1, 0.7, 0.6), CFrame.new(0.55, 0, 0) * CFrame.Angles(math.rotg and math.rad(10) or math.rad(10), 0, math.rad(-15)), Color3.fromRGB(180, 140, 240))
	createPart("RightWing", Vector3.new(0.1, 0.7, 0.6), CFrame.new(-0.55, 0, 0) * CFrame.Angles(math.rad(10), 0, math.rad(15)), Color3.fromRGB(180, 140, 240))
	
	model.Parent = ReplicatedStorage
	return model
end
-- Helper function to programmatically construct the Strawberry Elephant template
local function createStrawberryElephantTemplate()
	local model = Instance.new("Model")
	model.Name = "StrawberryElephantTemplate"
	
	-- Helper to create welded parts
	local function createPart(name, size, parent, relativeCFrame, color, material, transparency)
		local part = Instance.new("Part")
		part.Name = name
		part.Size = size
		part.Color = color or Color3.fromRGB(235, 90, 90)
		part.Material = material or Enum.Material.SmoothPlastic
		part.Transparency = transparency or 0
		part.Anchored = false
		part.CanCollide = false
		part.Parent = parent
		
		if parent:IsA("BasePart") then
			part.CFrame = parent.CFrame * (relativeCFrame or CFrame.new())
			
			local weld = Instance.new("Weld")
			weld.Part0 = parent
			weld.Part1 = part
			weld.C0 = relativeCFrame or CFrame.new()
			weld.Parent = part
		end
		return part
	end
	
	-- Strawberry red/pink color for main body
	local strawberryRed = Color3.fromRGB(235, 90, 90)
	local spotColor = Color3.fromRGB(255, 255, 255)
	local greenLeaf = Color3.fromRGB(160, 200, 80)
	local whiteColor = Color3.fromRGB(255, 255, 255)
	local blackColor = Color3.fromRGB(20, 20, 20)
	
	-- Main Torso (PrimaryPart) - Blocky elephant body
	local torso = Instance.new("Part")
	torso.Name = "Torso"
	torso.Size = Vector3.new(1.2, 0.8, 1.6)
	torso.Color = strawberryRed
	torso.Material = Enum.Material.SmoothPlastic
	torso.Anchored = true
	torso.CanCollide = false
	torso.Parent = model
	model.PrimaryPart = torso
	
	-- Head (blocky elephant head)
	local head = createPart("Head", Vector3.new(1.0, 0.9, 1.0), torso, CFrame.new(0, 0.5, -0.8), strawberryRed)
	
	-- Long Trunk (3 segments for elephant trunk)
	local trunk1 = createPart("Trunk1", Vector3.new(0.3, 0.3, 0.5), head, CFrame.new(0, -0.2, -0.6) * CFrame.Angles(math.rad(-20), 0, 0), strawberryRed)
	local trunk2 = createPart("Trunk2", Vector3.new(0.28, 0.28, 0.5), trunk1, CFrame.new(0, -0.15, -0.4) * CFrame.Angles(math.rad(-30), 0, 0), strawberryRed)
	local trunk3 = createPart("Trunk3", Vector3.new(0.25, 0.25, 0.4), trunk2, CFrame.new(0, -0.2, -0.35) * CFrame.Angles(math.rad(10), 0, 0), strawberryRed)
	
	-- Large Elephant Ears (flat blocky panels on sides)
	local leftEar = createPart("LeftEar", Vector3.new(0.12, 0.9, 0.8), head, CFrame.new(0.56, 0.15, -0.1) * CFrame.Angles(0, math.rad(30), math.rad(10)), strawberryRed)
	local rightEar = createPart("RightEar", Vector3.new(0.12, 0.9, 0.8), head, CFrame.new(-0.56, 0.15, -0.1) * CFrame.Angles(0, math.rad(-30), math.rad(-10)), strawberryRed)
	
	-- White Tusks (pointing down and forward)
	createPart("TuskLeft", Vector3.new(0.12, 0.5, 0.12), head, CFrame.new(0.25, -0.4, -0.5) * CFrame.Angles(math.rad(-35), 0, math.rad(15)), whiteColor)
	createPart("TuskRight", Vector3.new(0.12, 0.5, 0.12), head, CFrame.new(-0.25, -0.4, -0.5) * CFrame.Angles(math.rad(-35), 0, math.rad(-15)), whiteColor)
	
	-- Black Eyes (simple blocky eyes)
	createPart("EyeLeft", Vector3.new(0.15, 0.2, 0.15), head, CFrame.new(0.35, 0.25, -0.48), blackColor)
	createPart("EyeRight", Vector3.new(0.15, 0.2, 0.15), head, CFrame.new(-0.35, 0.25, -0.48), blackColor)
	
	-- White pupil highlights (small white dots in eyes)
	createPart("EyeHighlightL", Vector3.new(0.08, 0.08, 0.16), head, CFrame.new(0.35, 0.28, -0.52), whiteColor)
	createPart("EyeHighlightR", Vector3.new(0.08, 0.08, 0.16), head, CFrame.new(-0.35, 0.28, -0.52), whiteColor)
	
	-- Green Leaf Crown on top of head (strawberry leaves)
	local leafCrown = createPart("LeafCrown", Vector3.new(0.8, 0.15, 0.6), head, CFrame.new(0, 0.52, 0), greenLeaf)
	-- Leaf spikes/extensions
	createPart("LeafSpike1", Vector3.new(0.25, 0.12, 0.2), leafCrown, CFrame.new(0.35, 0.1, 0) * CFrame.Angles(0, 0, math.rad(20)), greenLeaf)
	createPart("LeafSpike2", Vector3.new(0.25, 0.12, 0.2), leafCrown, CFrame.new(-0.35, 0.1, 0) * CFrame.Angles(0, 0, math.rad(-20)), greenLeaf)
	createPart("LeafSpike3", Vector3.new(0.2, 0.12, 0.25), leafCrown, CFrame.new(0, 0.1, 0.25) * CFrame.Angles(math.rad(20), 0, 0), greenLeaf)
	createPart("LeafSpike4", Vector3.new(0.2, 0.12, 0.25), leafCrown, CFrame.new(0, 0.1, -0.25) * CFrame.Angles(math.rad(-20), 0, 0), greenLeaf)
	
	-- White Spots on body (strawberry seeds look) - distributed across body
	createPart("Spot1", Vector3.new(0.08, 0.08, 0.08), torso, CFrame.new(0.5, 0.25, 0.3), spotColor)
	createPart("Spot2", Vector3.new(0.08, 0.08, 0.08), torso, CFrame.new(-0.4, 0.15, -0.2), spotColor)
	createPart("Spot3", Vector3.new(0.08, 0.08, 0.08), torso, CFrame.new(0.3, -0.25, 0.5), spotColor)
	createPart("Spot4", Vector3.new(0.08, 0.08, 0.08), torso, CFrame.new(-0.5, -0.15, 0.2), spotColor)
	createPart("Spot5", Vector3.new(0.08, 0.08, 0.08), torso, CFrame.new(0.45, 0.05, -0.4), spotColor)
	createPart("Spot6", Vector3.new(0.08, 0.08, 0.08), torso, CFrame.new(-0.3, 0.3, 0.6), spotColor)
	createPart("Spot7", Vector3.new(0.08, 0.08, 0.08), head, CFrame.new(0.4, 0.1, 0.3), spotColor)
	createPart("Spot8", Vector3.new(0.08, 0.08, 0.08), head, CFrame.new(-0.35, -0.15, 0.2), spotColor)
	createPart("Spot9", Vector3.new(0.08, 0.08, 0.08), leftEar, CFrame.new(0, 0.25, 0.15), spotColor)
	createPart("Spot10", Vector3.new(0.08, 0.08, 0.08), rightEar, CFrame.new(0, -0.2, -0.1), spotColor)
	
	-- Small Tail
	local tail = createPart("Tail", Vector3.new(0.2, 0.2, 0.4), torso, CFrame.new(0, 0, 0.9) * CFrame.Angles(math.rad(-20), 0, 0), strawberryRed)
	createPart("TailTuft", Vector3.new(0.15, 0.15, 0.15), tail, CFrame.new(0, 0, 0.25), spotColor)
	
	-- 4 Legs (elephant legs - thick and blocky)
	-- Front Left Leg
	local legFL = createPart("LegFL", Vector3.new(0.35, 0.7, 0.35), torso, CFrame.new(0.4, -0.5, -0.5), strawberryRed)
	local footFL = createPart("FootFL", Vector3.new(0.4, 0.2, 0.45), legFL, CFrame.new(0, -0.4, 0), whiteColor)
	-- White toenails
	createPart("ToenailFL1", Vector3.new(0.1, 0.05, 0.1), footFL, CFrame.new(0.12, -0.08, -0.18), whiteColor)
	createPart("ToenailFL2", Vector3.new(0.1, 0.05, 0.1), footFL, CFrame.new(-0.12, -0.08, -0.18), whiteColor)
	
	-- Front Right Leg
	local legFR = createPart("LegFR", Vector3.new(0.35, 0.7, 0.35), torso, CFrame.new(-0.4, -0.5, -0.5), strawberryRed)
	local footFR = createPart("FootFR", Vector3.new(0.4, 0.2, 0.45), legFR, CFrame.new(0, -0.4, 0), whiteColor)
	createPart("ToenailFR1", Vector3.new(0.1, 0.05, 0.1), footFR, CFrame.new(0.12, -0.08, -0.18), whiteColor)
	createPart("ToenailFR2", Vector3.new(0.1, 0.05, 0.1), footFR, CFrame.new(-0.12, -0.08, -0.18), whiteColor)
	
	-- Back Left Leg
	local legBL = createPart("LegBL", Vector3.new(0.4, 0.7, 0.4), torso, CFrame.new(0.4, -0.5, 0.6), strawberryRed)
	local footBL = createPart("FootBL", Vector3.new(0.45, 0.2, 0.5), legBL, CFrame.new(0, -0.4, 0), whiteColor)
	createPart("ToenailBL1", Vector3.new(0.1, 0.05, 0.1), footBL, CFrame.new(0.14, -0.08, -0.2), whiteColor)
	createPart("ToenailBL2", Vector3.new(0.1, 0.05, 0.1), footBL, CFrame.new(-0.14, -0.08, -0.2), whiteColor)
	
	-- Back Right Leg
	local legBR = createPart("LegBR", Vector3.new(0.4, 0.7, 0.4), torso, CFrame.new(-0.4, -0.5, 0.6), strawberryRed)
	local footBR = createPart("FootBR", Vector3.new(0.45, 0.2, 0.5), legBR, CFrame.new(0, -0.4, 0), whiteColor)
	createPart("ToenailBR1", Vector3.new(0.1, 0.05, 0.1), footBR, CFrame.new(0.14, -0.08, -0.2), whiteColor)
	createPart("ToenailBR2", Vector3.new(0.1, 0.05, 0.1), footBR, CFrame.new(-0.14, -0.08, -0.2), whiteColor)
	
	model.Parent = ReplicatedStorage
	return model
end
-- Helper function to programmatically construct the OG Toilet template
local function createOGToiletTemplate()
	local model = Instance.new("Model")
	model.Name = "OGToiletTemplate"
	
	-- Torso (PrimaryPart) - Toilet Bowl
	local torso = Instance.new("Part")
	torso.Name = "Torso"
	torso.Size = Vector3.new(1.0, 0.8, 1.2)
	torso.Color = Color3.fromRGB(245, 245, 245)
	torso.Material = Enum.Material.SmoothPlastic
	torso.Anchored = false
	torso.CanCollide = false
	torso.Parent = model
	model.PrimaryPart = torso
	
	-- Helper to create welded parts
	local function createPart(name, size, relativeCFrame, color)
		local part = Instance.new("Part")
		part.Name = name
		part.Size = size
		part.Color = color or torso.Color
		part.Material = Enum.Material.SmoothPlastic
		part.Anchored = false
		part.CanCollide = false
		part.Parent = model
		
		part.CFrame = torso.CFrame * (relativeCFrame or CFrame.new())
		
		local weld = Instance.new("Weld")
		weld.Part0 = torso
		weld.Part1 = part
		weld.C0 = relativeCFrame or CFrame.new()
		weld.Parent = part
		return part
	end
	
	-- Toilet Tank behind bowl
	createPart("Tank", Vector3.new(1.0, 1.1, 0.4), CFrame.new(0, 0.55, 0.5))
	-- Tank lid
	createPart("TankLid", Vector3.new(1.06, 0.1, 0.46), CFrame.new(0, 1.15, 0.5))
	-- Flush button
	createPart("FlushBtn", Vector3.new(0.15, 0.15, 0.1), CFrame.new(0.35, 0.9, 0.72), Color3.fromRGB(180, 180, 185))
	
	-- Toilet Seat/Rim
	createPart("Seat", Vector3.new(0.9, 0.08, 0.9), CFrame.new(0, 0.42, -0.15), Color3.fromRGB(150, 150, 155))
	
	-- Base column of toilet bowl
	createPart("BaseColumn", Vector3.new(0.6, 0.4, 0.8), CFrame.new(0, -0.4, 0))
	
	-- The Head sticking out of the toilet! (Yellow Roblox Head mesh!)
	local head = createPart("Head", Vector3.new(0.55, 0.55, 0.55), CFrame.new(0, 0.4, -0.15), Color3.fromRGB(255, 204, 0))
	local headMesh = Instance.new("SpecialMesh")
	headMesh.MeshType = Enum.MeshType.Head
	headMesh.Scale = Vector3.new(1.15, 1.15, 1.15)
	headMesh.Parent = head
	
	local faceDecal = Instance.new("Decal")
	faceDecal.Name = "Face"
	faceDecal.Texture = "rbxassetid://7068595"
	faceDecal.Face = Enum.NormalId.Front
	faceDecal.Parent = head
	
	model.Parent = ReplicatedStorage
	return model
end
-- Wipe existing templates if they exist, and create our templates
local oldTemplate = ReplicatedStorage:FindFirstChild("DragonEggTemplate")
if oldTemplate then oldTemplate:Destroy() end
createVoxelEggTemplate()
local oldMeowl = ReplicatedStorage:FindFirstChild("MeowlTemplate")
if oldMeowl then oldMeowl:Destroy() end
createMeowlTemplate()
local oldElephant = ReplicatedStorage:FindFirstChild("StrawberryElephantTemplate")
if oldElephant then oldElephant:Destroy() end
createStrawberryElephantTemplate()
local oldToilet = ReplicatedStorage:FindFirstChild("OGToiletTemplate")
if oldToilet then oldToilet:Destroy() end
createOGToiletTemplate()
-- Helper function to add a 4-line styled billboard tag over the dragon's head
local function addSecretTag(dragonModel)
	local head = dragonModel:FindFirstChild("Head") or dragonModel.PrimaryPart
	if not head then return end
	
	-- Clean up existing tag if any
	local existing = head:FindFirstChild("SecretDragonTag")
	if existing then existing:Destroy() end
	
	local billboard = Instance.new("BillboardGui")
	billboard.Name = "SecretDragonTag"
	billboard.Size = UDim2.new(0, 300, 0, 130)
	billboard.StudsOffset = Vector3.new(0, 6.5, 0)
	billboard.Adornee = head
	billboard.AlwaysOnTop = true
	billboard.MaxDistance = 25
	
	local container = Instance.new("Frame")
	container.Size = UDim2.new(1, 0, 1, 0)
	container.BackgroundTransparency = 1
	container.Parent = billboard
	
	local layout = Instance.new("UIListLayout")
	layout.HorizontalAlignment = Enum.HorizontalAlignment.Center
	layout.VerticalAlignment = Enum.VerticalAlignment.Center
	layout.SortOrder = Enum.SortOrder.LayoutOrder
	layout.Padding = UDim.new(0, -1)
	layout.Parent = container
	
	local function createLabel(text, size, color, order, isItalic)
		local label = Instance.new("TextLabel")
		label.Size = UDim2.new(1, 0, 0, size + 5)
		label.BackgroundTransparency = 1
		label.Text = text
		label.TextColor3 = color
		label.TextSize = size
		label.Font = isItalic and Enum.Font.FredokaOne or Enum.Font.GothamBold
		label.LayoutOrder = order
		
		local stroke = Instance.new("UIStroke")
		stroke.Thickness = 2.5
		stroke.Color = Color3.fromRGB(0, 0, 0)
		stroke.Parent = label
		
		label.Parent = container
		return label
	end
	
	createLabel("Tiny Dragon", 22, Color3.fromRGB(255, 255, 255), 1)
	createLabel("Secret", 16, Color3.fromRGB(255, 255, 255), 2, true)
	createLabel("+350M/s", 18, Color3.fromRGB(255, 230, 0), 3)
	createLabel("$350B", 18, Color3.fromRGB(80, 220, 80), 4)
	
	billboard.Parent = head
end
-- Helper function to programmatically construct the 1:1 Tiny Dragon model
local function createTinyDragonTemplate()
	local dragon = Instance.new("Model")
	dragon.Name = "TinyDragonTemplate"
	
	-- Helper to create welded parts
	local function createPart(name, size, parent, relativeCFrame, color, material, transparency)
		local part = Instance.new("Part")
		part.Name = name
		part.Size = size
		part.Color = color or Color3.fromRGB(235, 175, 55)
		part.Material = material or Enum.Material.SmoothPlastic
		part.Transparency = transparency or 0
		part.Anchored = false
		part.CanCollide = false
		part.Parent = parent
		
		if parent:IsA("BasePart") then
			part.CFrame = parent.CFrame * (relativeCFrame or CFrame.new())
			
			local weld = Instance.new("Weld")
			weld.Part0 = parent
			weld.Part1 = part
			weld.C0 = relativeCFrame or CFrame.new()
			weld.Parent = part
		end
		return part
	end
	
	-- Main Torso (PrimaryPart of the dragon model)
	local torso = Instance.new("Part")
	torso.Name = "Torso"
	torso.Size = Vector3.new(1.2, 0.8, 1.6)
	torso.Color = Color3.fromRGB(235, 175, 55)
	torso.Material = Enum.Material.SmoothPlastic
	torso.Anchored = true
	torso.CanCollide = false
	torso.Parent = dragon
	dragon.PrimaryPart = torso
	
	-- Underbelly details / side patch (matching dark red/purple gem/marking in reference)
	-- Left chest patch
	createPart("ChestMarking", Vector3.new(0.1, 0.4, 0.5), torso, CFrame.new(0.56, -0.1, -0.2) * CFrame.Angles(0, 0, math.rad(5)), Color3.fromRGB(150, 20, 60))
	-- Right chest patch
	createPart("ChestMarkingRight", Vector3.new(0.1, 0.3, 0.3), torso, CFrame.new(-0.56, -0.1, -0.2) * CFrame.Angles(0, 0, math.rad(-5)), Color3.fromRGB(150, 20, 60))
	
	-- Segmented Neck
	local neck1 = createPart("Neck1", Vector3.new(0.7, 0.7, 0.7), torso, CFrame.new(0, 0.5, -0.5) * CFrame.Angles(math.rad(25), 0, 0))
	local neck2 = createPart("Neck2", Vector3.new(0.6, 0.6, 0.6), neck1, CFrame.new(0, 0.5, -0.2) * CFrame.Angles(math.rad(20), 0, 0))
	local neck3 = createPart("Neck3", Vector3.new(0.5, 0.5, 0.5), neck2, CFrame.new(0, 0.4, -0.1) * CFrame.Angles(math.rad(15), 0, 0))
	
	-- Head
	local head = createPart("Head", Vector3.new(0.9, 0.8, 1.0), neck3, CFrame.new(0, 0.4, -0.2) * CFrame.Angles(math.rad(-30), 0, 0))
	
	-- Snout and Jaw
	local snout = createPart("Snout", Vector3.new(0.8, 0.5, 0.7), head, CFrame.new(0, 0.15, -0.65))
	local jaw = createPart("Jaw", Vector3.new(0.8, 0.3, 0.6), head, CFrame.new(0, -0.25, -0.55))
	
	-- Inside Mouth & Tongue
	local mouth = createPart("MouthInside", Vector3.new(0.7, 0.1, 0.5), jaw, CFrame.new(0, 0.11, -0.05), Color3.fromRGB(160, 40, 40))
	
	-- White Teeth
	local teethColor = Color3.fromRGB(255, 255, 255)
	local toothSize = Vector3.new(0.08, 0.15, 0.08)
	-- Upper Teeth (4 teeth)
	createPart("ToothU1", toothSize, snout, CFrame.new(0.35, -0.25, -0.3), teethColor)
	createPart("ToothU2", toothSize, snout, CFrame.new(-0.35, -0.25, -0.3), teethColor)
	createPart("ToothU3", toothSize, snout, CFrame.new(0.2, -0.25, -0.32), teethColor)
	createPart("ToothU4", toothSize, snout, CFrame.new(-0.2, -0.25, -0.32), teethColor)
	
	-- Lower Teeth (4 teeth)
	createPart("ToothL1", toothSize, jaw, CFrame.new(0.35, 0.15, -0.25), teethColor)
	createPart("ToothL2", toothSize, jaw, CFrame.new(-0.35, 0.15, -0.25), teethColor)
	createPart("ToothL3", toothSize, jaw, CFrame.new(0.2, 0.15, -0.27), teethColor)
	createPart("ToothL4", toothSize, jaw, CFrame.new(-0.2, 0.15, -0.27), teethColor)
	
	-- Nostrils
	createPart("NostrilL", Vector3.new(0.12, 0.12, 0.12), snout, CFrame.new(0.2, 0.2, -0.32), Color3.fromRGB(90, 50, 20))
	createPart("NostrilR", Vector3.new(0.12, 0.12, 0.12), snout, CFrame.new(-0.2, 0.2, -0.32), Color3.fromRGB(90, 50, 20))
	
	-- Eyes (white sclera, blue pupil, black center)
	local eyeWhiteSize = Vector3.new(0.12, 0.25, 0.25)
	local eyePupilSize = Vector3.new(0.13, 0.15, 0.15)
	
	-- Left Eye
	local eyeL = createPart("EyeL", eyeWhiteSize, head, CFrame.new(0.46, 0.2, -0.25), Color3.fromRGB(255, 255, 255))
	createPart("PupilL", eyePupilSize, eyeL, CFrame.new(0.01, 0, -0.05), Color3.fromRGB(40, 120, 200))
	createPart("PupilL_Center", Vector3.new(0.14, 0.08, 0.08), eyeL, CFrame.new(0.02, 0, -0.05), Color3.fromRGB(20, 20, 20))
	
	-- Right Eye
	local eyeR = createPart("EyeR", eyeWhiteSize, head, CFrame.new(-0.46, 0.2, -0.25), Color3.fromRGB(255, 255, 255))
	createPart("PupilR", eyePupilSize, eyeR, CFrame.new(-0.01, 0, -0.05), Color3.fromRGB(40, 120, 200))
	createPart("PupilR_Center", Vector3.new(0.14, 0.08, 0.08), eyeR, CFrame.new(-0.02, 0, -0.05), Color3.fromRGB(20, 20, 20))
	
	-- Horns & Spikes on Head
	local hornColor = Color3.fromRGB(90, 50, 20)
	-- Large top horns (curving back)
	createPart("HornL1", Vector3.new(0.18, 0.5, 0.18), head, CFrame.new(0.35, 0.45, 0.1) * CFrame.Angles(math.rad(-25), 0, math.rad(10)), hornColor)
	createPart("HornL2", Vector3.new(0.15, 0.4, 0.15), head, CFrame.new(0.35, 0.65, 0.2) * CFrame.Angles(math.rad(-45), 0, math.rad(10)), hornColor)
	createPart("HornR1", Vector3.new(0.18, 0.5, 0.18), head, CFrame.new(-0.35, 0.45, 0.1) * CFrame.Angles(math.rad(-25), 0, math.rad(-10)), hornColor)
	createPart("HornR2", Vector3.new(0.15, 0.4, 0.15), head, CFrame.new(-0.35, 0.65, 0.2) * CFrame.Angles(math.rad(-45), 0, math.rad(-10)), hornColor)
	-- Smaller cheek/back horns
	createPart("CheekSpikeL", Vector3.new(0.15, 0.2, 0.15), head, CFrame.new(0.46, -0.15, 0.2) * CFrame.Angles(0, 0, math.rad(45)), hornColor)
	createPart("CheekSpikeR", Vector3.new(0.15, 0.2, 0.15), head, CFrame.new(-0.46, -0.15, 0.2) * CFrame.Angles(0, 0, math.rad(-45)), hornColor)
	
	-- Spine Spikes (Brown spikes going down neck/torso back)
	createPart("SpineSpike1", Vector3.new(0.15, 0.25, 0.15), neck2, CFrame.new(0, 0.35, 0.2) * CFrame.Angles(math.rad(-25), 0, 0), hornColor)
	createPart("SpineSpike2", Vector3.new(0.15, 0.25, 0.15), neck3, CFrame.new(0, 0.3, 0.15) * CFrame.Angles(math.rad(-25), 0, 0), hornColor)
	createPart("SpineSpike3", Vector3.new(0.18, 0.3, 0.18), torso, CFrame.new(0, 0.5, -0.4) * CFrame.Angles(math.rad(-15), 0, 0), hornColor)
	createPart("SpineSpike4", Vector3.new(0.18, 0.3, 0.18), torso, CFrame.new(0, 0.5, 0.1) * CFrame.Angles(math.rad(-15), 0, 0), hornColor)
	createPart("SpineSpike5", Vector3.new(0.18, 0.3, 0.18), torso, CFrame.new(0, 0.5, 0.6) * CFrame.Angles(math.rad(-15), 0, 0), hornColor)
	
	-- Voxel grids / Bump details on torso & head (to get the exact relief blocky look)
	local function addBump(parent, size, offset, color)
		createPart("Bump", size, parent, offset, color or parent.Color)
	end
	addBump(torso, Vector3.new(0.2, 0.2, 0.05), CFrame.new(0.5, 0.2, -0.3))
	addBump(torso, Vector3.new(0.2, 0.2, 0.05), CFrame.new(0.5, -0.2, 0.2))
	addBump(torso, Vector3.new(0.2, 0.2, 0.05), CFrame.new(-0.5, 0.2, -0.3))
	addBump(torso, Vector3.new(0.2, 0.2, 0.05), CFrame.new(-0.5, -0.2, 0.2))
	
	addBump(head, Vector3.new(0.15, 0.15, 0.05), CFrame.new(0.4, 0.3, 0.3))
	addBump(head, Vector3.new(0.15, 0.15, 0.05), CFrame.new(-0.4, 0.3, 0.3))
	
	-- Segmented Tail
	local tail1 = createPart("Tail1", Vector3.new(0.6, 0.5, 0.6), torso, CFrame.new(0, -0.1, 0.9) * CFrame.Angles(math.rad(-15), 0, 0))
	local tail2 = createPart("Tail2", Vector3.new(0.45, 0.4, 0.5), tail1, CFrame.new(0, -0.1, 0.5) * CFrame.Angles(math.rad(-10), 0, 0))
	local tail3 = createPart("Tail3", Vector3.new(0.3, 0.3, 0.4), tail2, CFrame.new(0, -0.08, 0.4) * CFrame.Angles(math.rad(-5), 0, 0))
	-- Tail Spike
	createPart("TailSpike", Vector3.new(0.15, 0.2, 0.4), tail3, CFrame.new(0, 0, 0.3) * CFrame.Angles(math.rad(15), 0, 0), hornColor)
	
	-- Limbs: 4 legs
	local clawColor = Color3.fromRGB(45, 45, 45)
	
	-- Front Left Leg
	local legFL = createPart("LegFL", Vector3.new(0.35, 0.5, 0.35), torso, CFrame.new(0.45, -0.4, -0.5) * CFrame.Angles(math.rad(-10), 0, math.rad(5)))
	local footFL = createPart("FootFL", Vector3.new(0.4, 0.2, 0.4), legFL, CFrame.new(0, -0.3, -0.05))
	createPart("ClawFL1", Vector3.new(0.08, 0.08, 0.12), footFL, CFrame.new(0.12, -0.05, -0.2), clawColor)
	createPart("ClawFL2", Vector3.new(0.08, 0.08, 0.12), footFL, CFrame.new(0, -0.05, -0.22), clawColor)
	createPart("ClawFL3", Vector3.new(0.08, 0.08, 0.12), footFL, CFrame.new(-0.12, -0.05, -0.2), clawColor)
	
	-- Front Right Leg
	local legFR = createPart("LegFR", Vector3.new(0.35, 0.5, 0.35), torso, CFrame.new(-0.45, -0.4, -0.5) * CFrame.Angles(math.rad(-10), 0, math.rad(-5)))
	local footFR = createPart("FootFR", Vector3.new(0.4, 0.2, 0.4), legFR, CFrame.new(0, -0.3, -0.05))
	createPart("ClawFR1", Vector3.new(0.08, 0.08, 0.12), footFR, CFrame.new(0.12, -0.05, -0.2), clawColor)
	createPart("ClawFR2", Vector3.new(0.08, 0.08, 0.12), footFR, CFrame.new(0, -0.05, -0.22), clawColor)
	createPart("ClawFR3", Vector3.new(0.08, 0.08, 0.12), footFR, CFrame.new(-0.12, -0.05, -0.2), clawColor)
	
	-- Back Left Leg
	local legBL = createPart("LegBL", Vector3.new(0.4, 0.5, 0.4), torso, CFrame.new(0.45, -0.4, 0.5) * CFrame.Angles(math.rad(10), 0, math.rad(5)))
	local footBL = createPart("FootBL", Vector3.new(0.45, 0.2, 0.45), legBL, CFrame.new(0, -0.3, -0.05))
	createPart("ClawBL1", Vector3.new(0.08, 0.08, 0.12), footBL, CFrame.new(0.12, -0.05, -0.22), clawColor)
	createPart("ClawBL2", Vector3.new(0.08, 0.08, 0.12), footBL, CFrame.new(0, -0.05, -0.24), clawColor)
	createPart("ClawBL3", Vector3.new(0.08, 0.08, 0.12), footBL, CFrame.new(-0.12, -0.05, -0.22), clawColor)
	
	-- Back Right Leg
	local legBR = createPart("LegBR", Vector3.new(0.4, 0.5, 0.4), torso, CFrame.new(-0.45, -0.4, 0.5) * CFrame.Angles(math.rad(10), 0, math.rad(-5)))
	local footBR = createPart("FootBR", Vector3.new(0.45, 0.2, 0.45), legBR, CFrame.new(0, -0.3, -0.05))
	createPart("ClawBR1", Vector3.new(0.08, 0.08, 0.12), footBR, CFrame.new(0.12, -0.05, -0.22), clawColor)
	createPart("ClawBR2", Vector3.new(0.08, 0.08, 0.12), footBR, CFrame.new(0, -0.05, -0.24), clawColor)
	createPart("ClawBR3", Vector3.new(0.08, 0.08, 0.12), footBR, CFrame.new(-0.12, -0.05, -0.22), clawColor)
	
	-- === WINGS ASSEMBLY ===
	local membraneColor = Color3.fromRGB(225, 90, 35)
	
	-- Left Wing Joint & Base
	local leftWingJoint = Instance.new("Part")
	leftWingJoint.Name = "LeftWingJoint"
	leftWingJoint.Size = Vector3.new(0.1, 0.1, 0.1)
	leftWingJoint.Transparency = 1
	leftWingJoint.CanCollide = false
	leftWingJoint.Parent = dragon
	
	local leftWingWeld = Instance.new("Weld")
	leftWingWeld.Name = "LeftWingWeld"
	leftWingWeld.Part0 = torso
	leftWingWeld.Part1 = leftWingJoint
	leftWingWeld.C0 = CFrame.new(0.5, 0.3, -0.1) * CFrame.Angles(math.rad(15), 0, math.rad(-30))
	leftWingWeld.Parent = leftWingJoint
	
	-- Left Wing Bones (Gold/Yellow)
	local lBone1 = createPart("LBone1", Vector3.new(0.15, 0.9, 0.15), leftWingJoint, CFrame.new(0, 0.4, 0) * CFrame.Angles(0, 0, math.rad(-45)))
	local lBone2 = createPart("LBone2", Vector3.new(0.12, 0.8, 0.12), lBone1, CFrame.new(0, 0.4, 0) * CFrame.Angles(0, 0, math.rad(90)))
	local lBone3 = createPart("LBone3", Vector3.new(0.1, 0.8, 0.1), lBone2, CFrame.new(0, 0.4, 0) * CFrame.Angles(0, 0, math.rad(45)))
	
	-- Left Wing Ribs (Fingers/spokes extending back-downwards)
	local lRib1 = createPart("LRib1", Vector3.new(0.08, 1.1, 0.08), lBone1, CFrame.new(0, 0.2, 0) * CFrame.Angles(math.rad(30), math.rad(-15), math.rad(-20)), torso.Color)
	local lRib2 = createPart("LRib2", Vector3.new(0.08, 1.0, 0.08), lBone2, CFrame.new(0, 0.1, 0) * CFrame.Angles(math.rad(50), math.rad(-10), math.rad(-40)), torso.Color)
	local lRib3 = createPart("LRib3", Vector3.new(0.08, 0.8, 0.08), lBone3, CFrame.new(0, 0.1, 0) * CFrame.Angles(math.rad(70), math.rad(-5), math.rad(-60)), torso.Color)
	
	-- Left Wing Membranes (Webbed semi-transparent glass/smoothplastic orange-red)
	createPart("LMembrane1", Vector3.new(0.04, 0.8, 0.6), lBone1, CFrame.new(0, 0.1, 0.35) * CFrame.Angles(math.rad(15), math.rad(-10), math.rad(-10)), membraneColor, Enum.Material.Glass, 0.2)
	createPart("LMembrane2", Vector3.new(0.04, 0.7, 0.5), lBone2, CFrame.new(0, 0.1, 0.28) * CFrame.Angles(math.rad(30), math.rad(-5), math.rad(-20)), membraneColor, Enum.Material.Glass, 0.2)
	createPart("LMembrane3", Vector3.new(0.04, 0.5, 0.4), lBone3, CFrame.new(0, 0.1, 0.2) * CFrame.Angles(math.rad(45), 0, math.rad(-30)), membraneColor, Enum.Material.Glass, 0.2)
	
	-- Right Wing Joint & Base
	local rightWingJoint = Instance.new("Part")
	rightWingJoint.Name = "RightWingJoint"
	rightWingJoint.Size = Vector3.new(0.1, 0.1, 0.1)
	rightWingJoint.Transparency = 1
	rightWingJoint.CanCollide = false
	rightWingJoint.Parent = dragon
	
	local rightWingWeld = Instance.new("Weld")
	rightWingWeld.Name = "RightWingWeld"
	rightWingWeld.Part0 = torso
	rightWingWeld.Part1 = rightWingJoint
	rightWingWeld.C0 = CFrame.new(-0.5, 0.3, -0.1) * CFrame.Angles(math.rad(15), 0, math.rad(30))
	rightWingWeld.Parent = rightWingJoint
	
	-- Right Wing Bones (Gold/Yellow)
	local rBone1 = createPart("RBone1", Vector3.new(0.15, 0.9, 0.15), rightWingJoint, CFrame.new(0, 0.4, 0) * CFrame.Angles(0, 0, math.rad(45)))
	local rBone2 = createPart("RBone2", Vector3.new(0.12, 0.8, 0.12), rBone1, CFrame.new(0, 0.4, 0) * CFrame.Angles(0, 0, math.rad(-90)))
	local rBone3 = createPart("RBone3", Vector3.new(0.1, 0.8, 0.1), rBone2, CFrame.new(0, 0.4, 0) * CFrame.Angles(0, 0, math.rad(-45)))
	
	-- Right Wing Ribs (Fingers/spokes extending back-downwards)
	local rRib1 = createPart("RRib1", Vector3.new(0.08, 1.1, 0.08), rBone1, CFrame.new(0, 0.2, 0) * CFrame.Angles(math.rad(30), math.rad(15), math.rad(20)), torso.Color)
	local rRib2 = createPart("RRib2", Vector3.new(0.08, 1.0, 0.08), rBone2, CFrame.new(0, 0.1, 0) * CFrame.Angles(math.rad(50), math.rad(10), math.rad(40)), torso.Color)
	local rRib3 = createPart("RRib3", Vector3.new(0.08, 0.8, 0.08), rBone3, CFrame.new(0, 0.1, 0) * CFrame.Angles(math.rad(70), math.rad(5), math.rad(60)), torso.Color)
	
	-- Right Wing Membranes (Webbed semi-transparent glass/smoothplastic orange-red)
	createPart("RMembrane1", Vector3.new(0.04, 0.8, 0.6), rBone1, CFrame.new(0, 0.1, 0.35) * CFrame.Angles(math.rad(15), math.rad(15), math.rad(10)), membraneColor, Enum.Material.Glass, 0.2)
	createPart("RMembrane2", Vector3.new(0.04, 0.7, 0.5), rBone2, CFrame.new(0, 0.1, 0.28) * CFrame.Angles(math.rad(30), math.rad(5), math.rad(20)), membraneColor, Enum.Material.Glass, 0.2)
	createPart("RMembrane3", Vector3.new(0.04, 0.5, 0.4), rBone3, CFrame.new(0, 0.1, 0.2) * CFrame.Angles(math.rad(45), 0, math.rad(30)), membraneColor, Enum.Material.Glass, 0.2)
	
	dragon.Parent = ReplicatedStorage
	return dragon
end
local function animateTinyDragon(dragon)
	local leftWeld = dragon:FindFirstChild("LeftWingWeld", true)
	local rightWeld = dragon:FindFirstChild("RightWingWeld", true)
	if leftWeld and rightWeld then
		local elapsed = 0
		local speed = 8
		local angle = 0.4
		local leftBase = leftWeld.C0
		local rightBase = rightWeld.C0
		task.spawn(function()
			while dragon and dragon.Parent do
				elapsed = elapsed + 0.03
				local flap = math.sin(elapsed * speed) * angle
				leftWeld.C0 = leftBase * CFrame.Angles(0, 0, flap)
				rightWeld.C0 = rightBase * CFrame.Angles(0, 0, -flap)
				task.wait(0.03)
			end
		end)
	end
end
local function scaleModel(model, scale)
	for _, part in ipairs(model:GetDescendants()) do
		if part:IsA("BasePart") then
			part.Size = part.Size * scale
		elseif part:IsA("Weld") or part:IsA("Motor6D") then
			part.C0 = CFrame.new(part.C0.Position * scale) * part.C0.Rotation
			part.C1 = CFrame.new(part.C1.Position * scale) * part.C1.Rotation
		end
	end
end
-- Wipe existing template if it exists
local oldDragon = ReplicatedStorage:FindFirstChild("TinyDragonTemplate")
if oldDragon then oldDragon:Destroy() end
createTinyDragonTemplate()
		
		-- Helper function to add gold L-shaped corner brackets (matches screen reference 1:1)
		local function addGoldBracket(parent, anchorX, anchorY)
			local bracket = Instance.new("Frame")
			bracket.Name = "GoldBracket_" .. anchorX .. anchorY
			bracket.Size = UDim2.new(0, 12, 0, 12)
			
			local posX = (anchorX == "Left") and 0 or 1
			local posY = (anchorY == "Top") and 0 or 1
			local offsetX = (anchorX == "Left") and 2 or -14
			local offsetY = (anchorY == "Top") and 2 or -14
			bracket.Position = UDim2.new(posX, offsetX, posY, offsetY)
			bracket.BackgroundTransparency = 1
			bracket.Parent = parent
			local hLine = Instance.new("Frame")
			hLine.Size = UDim2.new(1, 0, 0, 3)
			hLine.Position = UDim2.new(0, 0, (anchorY == "Top") and 0 or 1, (anchorY == "Top") and 0 or -3)
			hLine.BackgroundColor3 = Color3.fromRGB(255, 215, 0)
			hLine.BorderSizePixel = 0
			hLine.Parent = bracket
			local vLine = Instance.new("Frame")
			vLine.Size = UDim2.new(0, 3, 1, 0)
			vLine.Position = UDim2.new((anchorX == "Left") and 0 or 1, (anchorX == "Left") and 0 or -3, 0, 0)
			vLine.BackgroundColor3 = Color3.fromRGB(255, 215, 0)
			vLine.BorderSizePixel = 0
			vLine.Parent = bracket
		end
		-- Helper function to generate premium Landscape Hatch GUI
		local function createHatchGui(player, rarityName)
			rarityName = rarityName or "Common"
			local rarityData = Rarities[rarityName] or Rarities.Common
			
			local screenGui = Instance.new("ScreenGui")
			screenGui.Name = "EggHatchGui"
			screenGui.ResetOnSpawn = false
			screenGui:SetAttribute("Rarity", rarityName)
			
			local frame = Instance.new("Frame")
			frame.Name = "MainFrame"
			frame.AnchorPoint = Vector2.new(0.5, 0.5)
			frame.Position = UDim2.new(0.5, 0, 0.5, 0)
			frame.Size = UDim2.new(0, 600, 0, 220)
			frame.BackgroundColor3 = Color3.fromRGB(20, 20, 24)
			frame.BorderSizePixel = 0
			frame.Parent = screenGui
			
			local corner = Instance.new("UICorner")
			corner.CornerRadius = UDim.new(0, 16)
			corner.Parent = frame
			
			-- Neon Cyan frame outline/stroke
			local mainStroke = Instance.new("UIStroke")
			mainStroke.Color = Color3.fromRGB(0, 180, 255)
			mainStroke.Thickness = 2.5
			mainStroke.Parent = frame
			
			-- Gold corner brackets snug to edges
			addGoldBracket(frame, "Left", "Top")
			addGoldBracket(frame, "Right", "Top")
			addGoldBracket(frame, "Left", "Bottom")
			addGoldBracket(frame, "Right", "Bottom")
			
			-- Title Banner (slanted look, gradient, gold border & brackets)
			local banner = Instance.new("Frame")
			banner.Name = "TitleBanner"
			banner.Size = UDim2.new(0, 200, 0, 46)
			banner.Position = UDim2.new(0, 15, 0, -23)
			banner.BackgroundColor3 = Color3.fromRGB(0, 120, 255)
			banner.BorderSizePixel = 0
			banner.Parent = frame
			
			local bannerCorner = Instance.new("UICorner")
			bannerCorner.CornerRadius = UDim.new(0, 8)
			bannerCorner.Parent = banner
			
			local bannerGradient = Instance.new("UIGradient")
			bannerGradient.Color = ColorSequence.new({
				ColorSequenceKeypoint.new(0, Color3.fromRGB(0, 200, 255)),
				ColorSequenceKeypoint.new(1, Color3.fromRGB(0, 100, 220))
			})
			bannerGradient.Parent = banner
			
			local bannerStroke = Instance.new("UIStroke")
			bannerStroke.Color = Color3.fromRGB(255, 215, 0)
			bannerStroke.Thickness = 2
			bannerStroke.Parent = banner
			
			addGoldBracket(banner, "Left", "Top")
			addGoldBracket(banner, "Right", "Top")
			addGoldBracket(banner, "Left", "Bottom")
			addGoldBracket(banner, "Right", "Bottom")
			
			local bannerText = Instance.new("TextLabel")
			bannerText.Name = "TitleText"
			bannerText.Size = UDim2.new(1, 0, 1, 0)
			bannerText.BackgroundTransparency = 1
			bannerText.Text = "GROW SEED"
			bannerText.TextColor3 = Color3.fromRGB(255, 255, 255)
			bannerText.TextSize = 18
			bannerText.Font = Enum.Font.GothamBold
			bannerText.Parent = banner
			
			local bannerTextStroke = Instance.new("UIStroke")
			bannerTextStroke.Color = Color3.fromRGB(0, 0, 0)
			bannerTextStroke.Thickness = 2
			bannerTextStroke.Parent = bannerText
			
			-- Close Button (circular red X)
			local closeBtn = Instance.new("TextButton")
			closeBtn.Name = "CloseButton"
			closeBtn.Size = UDim2.new(0, 36, 0, 36)
			closeBtn.Position = UDim2.new(1, -18, 0, -18)
			closeBtn.BackgroundColor3 = Color3.fromRGB(220, 50, 50)
			closeBtn.BorderSizePixel = 0
			closeBtn.Text = "X"
			closeBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
			closeBtn.TextSize = 18
			closeBtn.Font = Enum.Font.GothamBold
			closeBtn.Parent = frame
			
			local closeCorner = Instance.new("UICorner")
			closeCorner.CornerRadius = UDim.new(0, 18)
			closeCorner.Parent = closeBtn
			
			local closeStroke = Instance.new("UIStroke")
			closeStroke.Color = Color3.fromRGB(255, 255, 255)
			closeStroke.Thickness = 2
			closeStroke.Parent = closeBtn
			
			-- Inner Card Container (purple border)
			local innerCard = Instance.new("Frame")
			innerCard.Name = "InnerCard"
			innerCard.Size = UDim2.new(1, -30, 1, -45)
			innerCard.Position = UDim2.new(0, 15, 0, 30)
			innerCard.BackgroundColor3 = Color3.fromRGB(16, 16, 20)
			innerCard.BackgroundTransparency = 0.3
			innerCard.BorderSizePixel = 0
			innerCard.Parent = frame
			
			local cardCorner = Instance.new("UICorner")
			cardCorner.CornerRadius = UDim.new(0, 12)
			cardCorner.Parent = innerCard
			
			local cardStroke = Instance.new("UIStroke")
			cardStroke.Color = Color3.fromRGB(220, 0, 220)
			cardStroke.Thickness = 1.5
			cardStroke.Parent = innerCard
			
			-- Title inside Inner Card
			local packTitle = Instance.new("TextLabel")
			packTitle.Name = "PackTitle"
			packTitle.Size = UDim2.new(1, -40, 0, 22)
			packTitle.Position = UDim2.new(0, 15, 0, 12)
			packTitle.BackgroundTransparency = 1
			packTitle.Text = rarityData.Name .. " Seed"
			packTitle.TextColor3 = rarityData.Color
			packTitle.TextSize = 20
			packTitle.Font = Enum.Font.GothamBold
			packTitle.TextXAlignment = Enum.TextXAlignment.Left
			packTitle.Parent = innerCard
			
			-- Subtitle
			local packSub = Instance.new("TextLabel")
			packSub.Name = "PackSubtitle"
			packSub.Size = UDim2.new(1, -40, 0, 16)
			packSub.Position = UDim2.new(0, 15, 0, 36)
			packSub.BackgroundTransparency = 1
			
			local hasSpeed = player and player:GetAttribute("GrowthSpeedUpgrade") or false
			packSub.Text = hasSpeed and "🌱 Speed Upgrade Active: Takes 5s of focused energy to grow." or "🌱 Takes 10s of focused energy to grow on the soil plot."
			
			packSub.TextColor3 = Color3.fromRGB(200, 200, 200)
			packSub.TextSize = 11
			packSub.Font = Enum.Font.GothamMedium
			packSub.TextXAlignment = Enum.TextXAlignment.Left
			packSub.Parent = innerCard
			
			-- Slot 1: Viewport for Dragon Egg
			local slot1 = Instance.new("Frame")
			slot1.Name = "Slot1"
			slot1.Size = UDim2.new(0, 84, 0, 84)
			slot1.Position = UDim2.new(0, 15, 0, 64)
			slot1.BackgroundColor3 = Color3.fromRGB(12, 12, 15)
			slot1.Parent = innerCard
			
			local s1Corner = Instance.new("UICorner")
			s1Corner.CornerRadius = UDim.new(0, 8)
			s1Corner.Parent = slot1
			
			local s1Stroke = Instance.new("UIStroke")
			s1Stroke.Color = rarityData.Color
			s1Stroke.Thickness = 1.5
			s1Stroke.Parent = slot1
			
			local viewport = Instance.new("ViewportFrame")
			viewport.Name = "EggViewport"
			viewport.Size = UDim2.new(1, 0, 1, 0)
			viewport.BackgroundTransparency = 1
			viewport.Parent = slot1
			
			local cam = Instance.new("Camera")
			cam.FieldOfView = 45
			viewport.CurrentCamera = cam
			cam.Parent = viewport
			cam.CFrame = CFrame.new(Vector3.new(0, 0, 3.2), Vector3.new(0, 0, 0))
			
			local label1 = Instance.new("TextLabel")
			label1.Name = "Slot1Label"
			label1.Size = UDim2.new(1, 0, 0, 15)
			label1.Position = UDim2.new(0, 0, 1, 2)
			label1.BackgroundTransparency = 1
			label1.Text = rarityData.Name
			label1.TextColor3 = rarityData.Color
			label1.TextSize = 10
			label1.Font = Enum.Font.GothamBold
			label1.Parent = slot1
			
			-- Slot 2: Brainrot Reward Part
			local slot2 = Instance.new("Frame")
			slot2.Name = "Slot2"
			slot2.Size = UDim2.new(0, 84, 0, 84)
			slot2.Position = UDim2.new(0, 114, 0, 64)
			slot2.BackgroundColor3 = Color3.fromRGB(12, 12, 15)
			slot2.Parent = innerCard
			
			local s2Corner = Instance.new("UICorner")
			s2Corner.CornerRadius = UDim.new(0, 8)
			s2Corner.Parent = slot2
			
			local s2Stroke = Instance.new("UIStroke")
			s2Stroke.Color = Color3.fromRGB(220, 0, 220)
			s2Stroke.Thickness = 1.5
			s2Stroke.Parent = slot2
			
			local rewardViewport = Instance.new("ViewportFrame")
			rewardViewport.Name = "RewardViewport"
			rewardViewport.Size = UDim2.new(1, 0, 1, 0)
			rewardViewport.BackgroundTransparency = 1
			rewardViewport.Parent = slot2
			
			local rewardCam = Instance.new("Camera")
			rewardCam.FieldOfView = 45
			rewardViewport.CurrentCamera = rewardCam
			rewardCam.Parent = rewardViewport
			rewardCam.CFrame = CFrame.new(Vector3.new(1.1, 1.1, 1.4), Vector3.new(0, 0, 0))
			
			local label2 = Instance.new("TextLabel")
			label2.Name = "Slot2Label"
			label2.Size = UDim2.new(1, 0, 0, 15)
			label2.Position = UDim2.new(0, 0, 1, 2)
			label2.BackgroundTransparency = 1
			
			local hasDouble = player and player:GetAttribute("DoubleRewardsUpgrade") or false
			local baseReward = 50 * rarityData.Multiplier
			local totalReward = hasDouble and (baseReward * 2) or baseReward
			label2.Text = "+" .. totalReward .. " Brainrot"
			
			label2.TextColor3 = Color3.fromRGB(220, 50, 255)
			label2.TextSize = 10
			label2.Font = Enum.Font.GothamBold
			label2.Parent = slot2
			
			-- Slot 3: Growth Info Icon (3D neon sprout leaf!)
			local slot3 = Instance.new("Frame")
			slot3.Name = "Slot3"
			slot3.Size = UDim2.new(0, 84, 0, 84)
			slot3.Position = UDim2.new(0, 213, 0, 64)
			slot3.BackgroundColor3 = Color3.fromRGB(12, 12, 15)
			slot3.Parent = innerCard
			
			local s3Corner = Instance.new("UICorner")
			s3Corner.CornerRadius = UDim.new(0, 8)
			s3Corner.Parent = slot3
			
			local s3Stroke = Instance.new("UIStroke")
			s3Stroke.Color = Color3.fromRGB(0, 180, 255)
			s3Stroke.Thickness = 1.5
			s3Stroke.Parent = slot3
			
			local timerViewport = Instance.new("ViewportFrame")
			timerViewport.Name = "TimerViewport"
			timerViewport.Size = UDim2.new(1, 0, 1, 0)
			timerViewport.BackgroundTransparency = 1
			timerViewport.Parent = slot3
			
			local timerCam = Instance.new("Camera")
			timerCam.FieldOfView = 45
			timerViewport.CurrentCamera = timerCam
			timerCam.Parent = timerViewport
			timerCam.CFrame = CFrame.new(Vector3.new(0, 0.2, 1.5), Vector3.new(0, 0, 0))
			
			local label3 = Instance.new("TextLabel")
			label3.Name = "Slot3Label"
			label3.Size = UDim2.new(1, 0, 0, 15)
			label3.Position = UDim2.new(0, 0, 1, 2)
			label3.BackgroundTransparency = 1
			label3.Text = hasSpeed and "5s Timer" or "10s Timer"
			label3.TextColor3 = Color3.fromRGB(0, 180, 255)
			label3.TextSize = 10
			label3.Font = Enum.Font.GothamBold
			label3.Parent = slot3
			
			-- Grow Button
			local hatchBtn = Instance.new("TextButton")
			hatchBtn.Name = "HatchButton"
			hatchBtn.Size = UDim2.new(0, 180, 0, 56)
			hatchBtn.Position = UDim2.new(1, -195, 0, 78)
			hatchBtn.BackgroundColor3 = Color3.fromRGB(60, 190, 40)
			hatchBtn.BorderSizePixel = 0
			hatchBtn.Text = hasSpeed and "GROW (5s)" or "GROW (10s)"
			hatchBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
			hatchBtn.TextSize = 20
			hatchBtn.Font = Enum.Font.GothamBold
			hatchBtn.Parent = innerCard
			
			local btnCorner = Instance.new("UICorner")
			btnCorner.CornerRadius = UDim.new(0, 12)
			btnCorner.Parent = hatchBtn
			
			local btnStroke = Instance.new("UIStroke")
			btnStroke.Color = Color3.fromRGB(0, 255, 0)
			btnStroke.Thickness = 2.5
			btnStroke.Parent = hatchBtn
			
			local btnTextStroke = Instance.new("UIStroke")
			btnTextStroke.Color = Color3.fromRGB(0, 100, 0)
			btnTextStroke.Thickness = 1.5
			btnTextStroke.Parent = hatchBtn
			
			return screenGui
		end
		
		-- ==============================================================
		-- CLEAN CHARACTER WELDS AND IK
		-- ============================================
		local function cleanupCharacterWeldsAndIK(character)
			local humanoid = character:FindFirstChildWhichIsA("Humanoid")
			if humanoid then
				for _, child in ipairs(humanoid:GetChildren()) do
					if child:IsA("IKControl") and (child.Name:find("EggIK") or child.Name:find("DragonIK")) then
						child:Destroy()
					end
				end
			end
			for _, partName in ipairs({"Torso", "UpperTorso", "HumanoidRootPart"}) do
				local torsoPart = character:FindFirstChild(partName)
				if torsoPart then
					for _, child in ipairs(torsoPart:GetChildren()) do
						if child:IsA("Attachment") and (child.Name:find("EggIKTarget") or child.Name:find("DragonIKTarget")) then
							child:Destroy()
						end
					end
				end
			end
		end
		-- ============================================
		-- TOOL PICKUP
		-- ============================================
		local function pickUpEgg(player, rarityName)
			rarityName = rarityName or "Common"
			local character = player.Character
			if not character then return end
			local humanoid = character:FindFirstChildWhichIsA("Humanoid")
			if not humanoid then return end
			
			-- Build Tool
			local tool = Instance.new("Tool")
			tool.Name = "DragonEgg"
			tool.CanBeDropped = false
			tool.RequiresHandle = true
			tool:SetAttribute("Rarity", rarityName)
			
			-- Clone appropriate template as Handle
			local templateName = "DragonEggTemplate"
			if rarityName == "Meowl" then
				templateName = "MeowlTemplate"
			elseif rarityName == "StrawberryElephant" then
				templateName = "StrawberryElephantTemplate"
			elseif rarityName == "OGToilet" then
				templateName = "OGToiletTemplate"
			end
			
			local handleModel = ReplicatedStorage:WaitForChild(templateName):Clone()
			
			-- The Handle MUST be a Part, so if it's a Model, we need to make its PrimaryPart the Handle
			local handle = nil
			if handleModel:IsA("Model") then
				handle = handleModel.PrimaryPart
				handle.Name = "Handle"
				handle.Parent = tool
				handleModel.Parent = tool
				
				-- Ensure everything inside the model is unanchored
				for _, part in ipairs(handleModel:GetDescendants()) do
					if part:IsA("BasePart") then
						part.Anchored = false
						part.CanCollide = false
					end
				end
			else
				handle = handleModel
				handle.Name = "Handle"
				handle.Parent = tool
				handle.Size = Vector3.new(1, 1.5, 1)
			end
			
			handle.Anchored = false
			handle.CanCollide = false
			handle.Massless = true
			applyEggRarityVisuals(handle, rarityName)
			
			local torsoWeld = nil
			
			local function onEquipped()
				local char = tool.Parent
				if not char then return end
				local hum = char:FindFirstChildWhichIsA("Humanoid")
				if not hum then return end
				local isR15Char = char:FindFirstChild("UpperTorso") ~= nil
				
				-- Destroy default RightGrip weld to decouple egg from right hand rotation
				local rightArm = char:FindFirstChild("Right Arm") or char:FindFirstChild("RightHand")
				if rightArm then
					local rightGrip = rightArm:WaitForChild("RightGrip", 2)
					if rightGrip then rightGrip:Destroy() end
				end
				
				-- Weld Egg Handle directly to Torso to keep it perfectly vertical and centered
				local torsoPart = char:FindFirstChild("Torso") or char:FindFirstChild("UpperTorso")
				if torsoPart and handle then
					torsoWeld = Instance.new("Weld")
					torsoWeld.Name = "EggTorsoWeld"
					torsoWeld.Part0 = torsoPart
					torsoWeld.Part1 = handle
					if isR15Char then
						torsoWeld.C0 = CFrame.new(0, 0.2, -1.0)
					else
						torsoWeld.C0 = CFrame.new(0, 0.4, -1.0)
					end
					torsoWeld.C1 = CFrame.new(0, 0, 0)
					torsoWeld.Parent = handle
				end
				
				-- Setup IK Controls on server for dual-arm hold pose
				if isR15Char then
					local upperTorso = char:FindFirstChild("UpperTorso")
					local leftUpperArm = char:FindFirstChild("LeftUpperArm")
					local leftHand = char:FindFirstChild("LeftHand")
					local rightUpperArm = char:FindFirstChild("RightUpperArm")
					local rightHand = char:FindFirstChild("RightHand")
					
					if upperTorso and leftUpperArm and leftHand and rightUpperArm and rightHand then
						local leftTarget = Instance.new("Attachment")
						leftTarget.Name = "EggIKTargetLeft"
						leftTarget.CFrame = CFrame.new(-0.45, 0.2, -1.0)
						leftTarget.Parent = upperTorso
						
						local ikLeft = Instance.new("IKControl")
						ikLeft.Name = "EggIKLeft"
						ikLeft.Type = Enum.IKControlType.Position
						ikLeft.EndEffector = leftHand
						ikLeft.ChainRoot = leftUpperArm
						ikLeft.Target = leftTarget
						ikLeft.Weight = 1
						ikLeft.SmoothTime = 0.1
						ikLeft.Parent = hum
						
						local rightTarget = Instance.new("Attachment")
						rightTarget.Name = "EggIKTargetRight"
						rightTarget.CFrame = CFrame.new(0.45, 0.2, -1.0)
						rightTarget.Parent = upperTorso
						
						local ikRight = Instance.new("IKControl")
						ikRight.Name = "EggIKRight"
						ikRight.Type = Enum.IKControlType.Position
						ikRight.EndEffector = rightHand
						ikRight.ChainRoot = rightUpperArm
						ikRight.Target = rightTarget
						ikRight.Weight = 1
						ikRight.SmoothTime = 0.1
						ikRight.Parent = hum
					end
				else
					local r6Torso = char:FindFirstChild("Torso")
					local leftArm = char:FindFirstChild("Left Arm")
					local rightArm = char:FindFirstChild("Right Arm")
					
					if r6Torso and leftArm and rightArm then
						local leftTarget = Instance.new("Attachment")
						leftTarget.Name = "EggIKTargetLeft"
						leftTarget.CFrame = CFrame.new(-0.45, 0.4, -1.0)
						leftTarget.Parent = r6Torso
						
						local ikLeft = Instance.new("IKControl")
						ikLeft.Name = "EggIKLeft"
						ikLeft.Type = Enum.IKControlType.Position
						ikLeft.EndEffector = leftArm
						ikLeft.ChainRoot = r6Torso
						ikLeft.Target = leftTarget
						ikLeft.Weight = 1
						ikLeft.SmoothTime = 0.1
						ikLeft.Parent = hum
						
						local rightTarget = Instance.new("Attachment")
						rightTarget.Name = "EggIKTargetRight"
						rightTarget.CFrame = CFrame.new(0.45, 0.4, -1.0)
						rightTarget.Parent = r6Torso
						
						local ikRight = Instance.new("IKControl")
						ikRight.Name = "EggIKRight"
						ikRight.Type = Enum.IKControlType.Position
						ikRight.EndEffector = rightArm
						ikRight.ChainRoot = r6Torso
						ikRight.Target = rightTarget
						ikRight.Weight = 1
						ikRight.SmoothTime = 0.1
						ikRight.Parent = hum
					end
				end
			end
			
			local function onUnequipped()
				if torsoWeld then
					torsoWeld:Destroy()
					torsoWeld = nil
				end
				local char = player.Character
				if char then
					local hum = char:FindFirstChildWhichIsA("Humanoid")
					if hum then
						for _, child in ipairs(hum:GetChildren()) do
							if child:IsA("IKControl") and child.Name:find("EggIK") then
								child:Destroy()
							end
						end
					end
					for _, partName in ipairs({"Torso", "UpperTorso", "HumanoidRootPart"}) do
						local torsoPart = char:FindFirstChild(partName)
						if torsoPart then
							for _, child in ipairs(torsoPart:GetChildren()) do
								if child:IsA("Attachment") and child.Name:find("EggIKTarget") then
									child:Destroy()
								end
							end
						end
					end
				end
			end
			
			tool.Equipped:Connect(onEquipped)
			tool.Unequipped:Connect(onUnequipped)
			
			-- Equip the tool
			tool.Parent = player.Backpack
			humanoid:EquipTool(tool)
			
			local s = Instance.new("Sound")
			s.SoundId = "rbxassetid://9120619176"
			s.Volume = 0.5
			s.Parent = handle
			s:Play()
			Debris:AddItem(s, 2)
		end
		
		-- Helper function to format large numbers
		local function formatNumber(num)
			if num >= 1000000000000 then
				return string.format("%.1fT", num / 1000000000000)
			elseif num >= 1000000000 then
				return string.format("%.1fB", num / 1000000000)
			elseif num >= 1000000 then
				return string.format("%.1fM", num / 1000000)
			elseif num >= 1000 then
				return string.format("%.1fK", num / 1000)
			else
				return tostring(math.floor(num))
			end
		end
		
		-- Function to add pet name billboard above pet's head
		local function addPetNameBillboard(petBlock, petType, rarityName)
			local head = petBlock:FindFirstChild("Head") or petBlock.PrimaryPart
			if not head then return end
			
			-- Clean up existing billboard if any
			local existing = head:FindFirstChild("PetNameBillboard")
			if existing then existing:Destroy() end
			
			-- Get rarity data for color
			local rarityData = Rarities[rarityName] or Rarities.Common
			
			-- Determine rarity display name and color
			local rarityDisplayName = rarityName
			local useGradient = false
			local gradientColor0, gradientColor1
			
			-- Special rarity names for certain pet types
			if petType == "Tiny Dragon" then
				rarityDisplayName = "Secret"
				useGradient = true
				gradientColor0 = Color3.fromRGB(0, 0, 0)
				gradientColor1 = Color3.fromRGB(255, 255, 255)
			elseif petType == "Strawberry Elephant" then
				rarityDisplayName = "OG"
				useGradient = true
				gradientColor0 = Color3.fromRGB(255, 215, 0)
				gradientColor1 = Color3.fromRGB(0, 0, 0)
			end
			
			local billboard = Instance.new("BillboardGui")
			billboard.Name = "PetNameBillboard"
			billboard.Size = UDim2.new(0, 150, 0, 65)
			billboard.StudsOffset = Vector3.new(0, 2, 0)
			billboard.Adornee = head
			billboard.AlwaysOnTop = true
			billboard.MaxDistance = 40
			
			local container = Instance.new("Frame")
			container.Size = UDim2.new(1, 0, 1, 0)
			container.BackgroundTransparency = 1
			container.Parent = billboard
			
			local layout = Instance.new("UIListLayout")
			layout.HorizontalAlignment = Enum.HorizontalAlignment.Center
			layout.VerticalAlignment = Enum.VerticalAlignment.Center
			layout.SortOrder = Enum.SortOrder.LayoutOrder
			layout.Padding = UDim.new(0, 0)
			layout.Parent = container
			
			-- Pet name label
			local nameLabel = Instance.new("TextLabel")
			nameLabel.Size = UDim2.new(1, 0, 0, 22)
			nameLabel.BackgroundTransparency = 1
			nameLabel.Text = petType
			nameLabel.TextColor3 = Color3.fromRGB(255, 255, 255)
			nameLabel.TextSize = 18
			nameLabel.Font = Enum.Font.GothamBold
			nameLabel.LayoutOrder = 1
			
			local nameStroke = Instance.new("UIStroke")
			nameStroke.Thickness = 2
			nameStroke.Color = Color3.fromRGB(0, 0, 0)
			nameStroke.Parent = nameLabel
			nameLabel.Parent = container
			
			-- Rarity label with gradient
			local rarityLabel = Instance.new("TextLabel")
			rarityLabel.Size = UDim2.new(1, 0, 0, 16)
			rarityLabel.BackgroundTransparency = 1
			rarityLabel.Text = rarityDisplayName
			rarityLabel.TextColor3 = Color3.fromRGB(255, 255, 255)
			rarityLabel.TextSize = 14
			rarityLabel.Font = Enum.Font.GothamBold
			rarityLabel.LayoutOrder = 2
			
			if useGradient then
				local gradient = Instance.new("UIGradient")
				gradient.Color = ColorSequence.new({
					ColorSequenceKeypoint.new(0, gradientColor0),
					ColorSequenceKeypoint.new(1, gradientColor1)
				})
				gradient.Rotation = 0
				gradient.Parent = rarityLabel
			else
				rarityLabel.TextColor3 = rarityData.Color
			end
			
			local rarityStroke = Instance.new("UIStroke")
			rarityStroke.Thickness = 2
			rarityStroke.Color = Color3.fromRGB(0, 0, 0)
			rarityStroke.Parent = rarityLabel
			rarityLabel.Parent = container
			
			-- BPS label
			local bpsLabel = Instance.new("TextLabel")
			bpsLabel.Size = UDim2.new(1, 0, 0, 14)
			bpsLabel.BackgroundTransparency = 1
			bpsLabel.Text = "$0/s"
			bpsLabel.TextColor3 = Color3.fromRGB(255, 220, 0)
			bpsLabel.TextSize = 12
			bpsLabel.Font = Enum.Font.GothamBold
			bpsLabel.LayoutOrder = 3
			
			local bpsStroke = Instance.new("UIStroke")
			bpsStroke.Thickness = 1.5
			bpsStroke.Color = Color3.fromRGB(0, 0, 0)
			bpsStroke.Parent = bpsLabel
			bpsLabel.Parent = container
			
			-- Value label
			local valueLabel = Instance.new("TextLabel")
			valueLabel.Size = UDim2.new(1, 0, 0, 14)
			valueLabel.BackgroundTransparency = 1
			valueLabel.Text = "$0"
			valueLabel.TextColor3 = Color3.fromRGB(80, 220, 80)
			valueLabel.TextSize = 12
			valueLabel.Font = Enum.Font.GothamBold
			valueLabel.LayoutOrder = 4
			
			local valueStroke = Instance.new("UIStroke")
			valueStroke.Thickness = 1.5
			valueStroke.Color = Color3.fromRGB(0, 0, 0)
			valueStroke.Parent = valueLabel
			valueLabel.Parent = container
			
			billboard.Parent = head
			
			-- Update stats and position dynamically
			task.spawn(function()
				while billboard and billboard.Parent and petBlock and petBlock.Parent do
					-- Get current attributes
					local stage = petBlock:GetAttribute("Stage") or 2
					local mutation = petBlock:GetAttribute("Mutation") or "None"
					local ownerName = petBlock:GetAttribute("Owner")
					local currentScale = petBlock:GetAttribute("CurrentScale") or 0.5
					
					-- Adjust billboard position based on pet scale (always above head)
					local scaleMultiplier = currentScale / 0.5
					local yOffset = 2.5 + (scaleMultiplier * 1.2)
					billboard.StudsOffset = Vector3.new(0, yOffset, 0)
					
					-- Calculate BPS using exact same formula as growth loop
					local baseBPS = {[2]=1,[3]=5,[4]=15,[5]=35,[6]=80,[7]=250}
					local petBPS = baseBPS[stage] or 1
					
					-- Mutation multipliers
					local mutMultiplier = 1
					if mutation == "Golden" then mutMultiplier = 2.0
					elseif mutation == "Rainbow" then mutMultiplier = 3.5
					elseif mutation == "Galaxy" then mutMultiplier = 6.0
					elseif mutation == "Corrupted" then mutMultiplier = 10.0
					elseif mutation == "Toxic" then mutMultiplier = 15.0
					elseif mutation == "Divine" then mutMultiplier = 30.0
					elseif mutation == "Brain-Melted" then mutMultiplier = 100.0
					end
					
					-- Apply rarity multiplier
					local currentRarityData = Rarities[rarityName] or Rarities.Common
					local finalBPS = petBPS * currentRarityData.Multiplier * mutMultiplier
					
					-- Apply owner multipliers
					if ownerName then
						local owner = game.Players:FindFirstChild(ownerName)
						if owner then
							local rebirthVal = owner.leaderstats and owner.leaderstats:FindFirstChild("Rebirths")
							if rebirthVal then
								local rebirthMultiplier = 1 + (rebirthVal.Value * 0.5)
								finalBPS = finalBPS * rebirthMultiplier
							end
							
							if owner:GetAttribute("DoubleRewardsUpgrade") then
								finalBPS = finalBPS * 2
							end
						end
					end
					
					-- Apply event multipliers
					local activeEvent = workspace:GetAttribute("ActiveEvent") or "Clear Skies"
					if activeEvent == "Double Money Boost" then
						finalBPS = finalBPS * 2
					end
					
					finalBPS = math.floor(finalBPS)
					
					-- Calculate pet value based on stage
					local stageValues = {[2]=100,[3]=500,[4]=2500,[5]=15000,[6]=80000,[7]=500000}
					local baseValue = stageValues[stage] or 100
					local value = math.floor(baseValue * currentRarityData.Multiplier * mutMultiplier)
					
					-- Update text labels
					bpsLabel.Text = "$" .. formatNumber(finalBPS) .. "/s"
					valueLabel.Text = "$" .. formatNumber(value)
					
					task.wait(0.3)
				end
			end)
		end
		
		-- Define applyMutationVisuals BEFORE giveTinyDragonTool so it can be called
		local function applyMutationVisuals(pet, mutation)
			for _, part in ipairs(pet:GetDescendants()) do
				if part:IsA("BasePart") and part.Name ~= "LeftWingJoint" and part.Name ~= "RightWingJoint" then
					if mutation == "Golden" then
						part.Color = Color3.fromRGB(255, 215, 0)
						part.Material = Enum.Material.Glass
					elseif mutation == "Galaxy" then
						part.Color = Color3.fromRGB(30, 10, 60)
						part.Material = Enum.Material.Neon
					elseif mutation == "Corrupted" then
						part.Color = Color3.fromRGB(15, 15, 15)
						part.Material = Enum.Material.SmoothPlastic
					elseif mutation == "Toxic" then
						part.Color = Color3.fromRGB(50, 255, 50)
						part.Material = Enum.Material.Neon
					elseif mutation == "Divine" then
						part.Color = Color3.fromRGB(230, 245, 255)
						part.Material = Enum.Material.Neon
					elseif mutation == "Brain-Melted" then
						part.Color = Color3.fromRGB(255, 20, 147)
						part.Material = Enum.Material.Neon
					end
				end
			end
			
			local torso = pet:FindFirstChild("Torso") or pet.PrimaryPart
			if not torso then return end
			
			if mutation == "Golden" then
				local p = Instance.new("Sparkles")
				p.SparkleColor = Color3.fromRGB(255, 215, 0)
				p.Parent = torso
			elseif mutation == "Rainbow" then
				task.spawn(function()
					local hue = 0
					while pet and pet.Parent do
						hue = (hue + 0.02) % 1.0
						local col = Color3.fromHSV(hue, 0.8, 1)
						for _, part in ipairs(pet:GetDescendants()) do
							if part:IsA("BasePart") and part.Name ~= "LeftWingJoint" and part.Name ~= "RightWingJoint" then
								part.Color = col
							end
						end
						task.wait(0.1)
					end
				end)
				local p = Instance.new("Sparkles")
				p.SparkleColor = Color3.fromRGB(255, 100, 255)
				p.Parent = torso
			elseif mutation == "Galaxy" then
				local p = Instance.new("ParticleEmitter")
				p.Texture = "rbxassetid://244222079"
				p.Color = ColorSequence.new(Color3.fromRGB(150, 50, 250))
				p.Size = NumberSequence.new(0.2, 0.8)
				p.Rate = 25
				p.Lifetime = NumberRange.new(0.8, 1.5)
				p.Speed = NumberRange.new(1, 3)
				p.Parent = torso
			elseif mutation == "Corrupted" then
				local f = Instance.new("Fire")
				f.Color = Color3.fromRGB(255, 0, 0)
				f.SecondaryColor = Color3.fromRGB(0, 0, 0)
				f.Size = 4
				f.Parent = torso
			elseif mutation == "Toxic" then
				local p = Instance.new("ParticleEmitter")
				p.Texture = "rbxassetid://244222079"
				p.Color = ColorSequence.new(Color3.fromRGB(50, 255, 50))
				p.Size = NumberSequence.new(0.3, 0.9)
				p.Rate = 20
				p.Speed = NumberRange.new(2, 4)
				p.Parent = torso
			elseif mutation == "Divine" then
				local p = Instance.new("Sparkles")
				p.SparkleColor = Color3.fromRGB(255, 255, 255)
				p.Parent = torso
				local light = Instance.new("PointLight")
				light.Color = Color3.fromRGB(255, 255, 230)
				light.Range = 15
				light.Brightness = 3
				light.Parent = torso
			elseif mutation == "Brain-Melted" then
				local f = Instance.new("Fire")
				f.Color = Color3.fromRGB(255, 20, 147)
				f.SecondaryColor = Color3.fromRGB(255, 255, 255)
				f.Size = 3
				f.Parent = torso
			end
		end
		
		local function giveTinyDragonTool(player, rarityName, stage, growth, mutation, savedScale, petType)
			rarityName = rarityName or "Common"
			stage = stage or 2
			growth = growth or 0
			mutation = mutation or "None"
			petType = petType or "Tiny Dragon"
			
			-- Calculate proper scale
			local scales = {0.5, 0.8, 1.1, 1.4, 1.7, 2.1}
			local baseScale = scales[stage - 1] or 0.5
			local actualScale = savedScale or baseScale
			
			local character = player.Character
			if not character then return end
			local humanoid = character:FindFirstChildWhichIsA("Humanoid")
			if not humanoid then return end
			
			-- Build Tool
			local tool = Instance.new("Tool")
			tool.Name = "TinyDragon"
			tool.CanBeDropped = false
			tool.RequiresHandle = true
			tool:SetAttribute("Rarity", rarityName)
			tool:SetAttribute("Stage", stage)
			tool:SetAttribute("Growth", growth)
			tool:SetAttribute("Mutation", mutation)
			tool:SetAttribute("SavedScale", actualScale)
			tool:SetAttribute("PetType", petType)
			
			-- Create invisible Handle
			local handle = Instance.new("Part")
			handle.Name = "Handle"
			handle.Size = Vector3.new(0.5, 0.5, 0.5)
			handle.Transparency = 1
			handle.CanCollide = false
			handle.Massless = true
			handle.Parent = tool
			
			-- Clone appropriate pet template based on pet type
			local templateName = "TinyDragonTemplate"
			if petType == "Strawberry Elephant" then
				templateName = "StrawberryElephantTemplate"
			elseif petType == "Meowl" or rarityName == "Meowl" then
				templateName = "MeowlTemplate"
			elseif petType == "OG Toilet" or rarityName == "OGToilet" then
				templateName = "OGToiletTemplate"
			elseif rarityName == "StrawberryElephant" then
				templateName = "StrawberryElephantTemplate"
			end
			
			local dragonModel = ReplicatedStorage:FindFirstChild(templateName):Clone()
			dragonModel.Name = "DragonModel"
			
			-- Scale held dragon model to match the actual pet scale (held version is 50% of placed size for dragons, 45% for elephants)
			local heldScaleMultiplier = (petType == "Strawberry Elephant") and 0.45 or 0.5
			local heldScale = heldScaleMultiplier * (actualScale / 0.5)
			scaleModel(dragonModel, heldScale)
			
			-- Set all parts unanchored, non-colliding, and massless for character physics attachment
			for _, part in ipairs(dragonModel:GetDescendants()) do
				if part:IsA("BasePart") then
					part.Anchored = false
					part.CanCollide = false
					part.Massless = true
				end
			end
			dragonModel.Parent = tool
			
			-- Apply mutation visuals AFTER parenting (important for Rainbow animation loop)
			if mutation and mutation ~= "None" and mutation ~= "" then
				applyMutationVisuals(dragonModel, mutation)
			end
			
			-- Weld torso of dragon model to the tool's Handle
			local torso = dragonModel:FindFirstChild("Torso")
			if torso then
				local handleWeld = Instance.new("Weld")
				handleWeld.Name = "HandleDragonWeld"
				handleWeld.Part0 = handle
				handleWeld.Part1 = torso
				handleWeld.C0 = CFrame.new(0, 0, 0)
				handleWeld.C1 = CFrame.new(0, 0, 0)
				handleWeld.Parent = handle
			end
			
			-- Setup Rarity Visual VFX on the tool's dragon
			local rarityData = Rarities[rarityName] or Rarities.Common
			
			local mouthFire = Instance.new("Fire")
			mouthFire.Name = "MouthFire"
			mouthFire.Color = rarityData.Color
			mouthFire.SecondaryColor = Color3.fromRGB(255, 255, 255)
			mouthFire.Size = 1.8
			mouthFire.Heat = 3
			mouthFire.Parent = dragonModel:FindFirstChild("Snout") or torso
			
			local tailFire = Instance.new("Fire")
			tailFire.Name = "TailFire"
			tailFire.Color = rarityData.Color
			tailFire.SecondaryColor = Color3.fromRGB(255, 255, 255)
			tailFire.Size = 1.4
			tailFire.Heat = 2
			tailFire.Parent = dragonModel:FindFirstChild("TailSpike") or torso
			
			if templateName == "TinyDragonTemplate" then
				local wingFXParts = {
					{name = "LBone1", fireSize = 1.5},
					{name = "LBone2", fireSize = 1.2},
					{name = "LBone3", fireSize = 1.0},
					{name = "RBone1", fireSize = 1.5},
					{name = "RBone2", fireSize = 1.2},
					{name = "RBone3", fireSize = 1.0}
				}
				for _, vfxInfo in ipairs(wingFXParts) do
					local bonePart = dragonModel:FindFirstChild(vfxInfo.name, true)
				if bonePart then
					local wFire = Instance.new("Fire")
					wFire.Name = vfxInfo.name .. "_Fire"
					wFire.Color = rarityData.Color
					wFire.SecondaryColor = Color3.fromRGB(255, 255, 255)
					wFire.Size = vfxInfo.fireSize
					wFire.Heat = 2
					wFire.Parent = bonePart
					
					local wSparkles = Instance.new("ParticleEmitter")
					wSparkles.Name = vfxInfo.name .. "_Sparkles"
					wSparkles.Texture = "rbxassetid://244222079"
					wSparkles.Color = ColorSequence.new({
						ColorSequenceKeypoint.new(0, Color3.fromRGB(255, 255, 255)),
						ColorSequenceKeypoint.new(0.4, rarityData.Color),
						ColorSequenceKeypoint.new(1, Color3.fromRGB(200, 50, 0))
					})
					wSparkles.Size = NumberSequence.new({
						NumberSequenceKeypoint.new(0, 0),
						NumberSequenceKeypoint.new(0.15, 0.3),
						NumberSequenceKeypoint.new(0.7, 0.15),
						NumberSequenceKeypoint.new(1, 0)
					})
					wSparkles.Lifetime = NumberRange.new(0.4, 0.7)
					wSparkles.Speed = NumberRange.new(1, 2.5)
					wSparkles.Drag = 0.8
					wSparkles.Rate = 8
					wSparkles.LightInfluence = 0
					wSparkles.SpreadAngle = Vector2.new(90, 90)
					wSparkles.Parent = bonePart
				end
			end
			end
			
			local sparkles = Instance.new("ParticleEmitter")
			sparkles.Name = "DragonSparkles"
			sparkles.Texture = "rbxassetid://244222079"
			sparkles.Color = ColorSequence.new({
				ColorSequenceKeypoint.new(0, Color3.fromRGB(255, 255, 255)),
				ColorSequenceKeypoint.new(0.5, rarityData.Color),
				ColorSequenceKeypoint.new(1, rarityData.Color)
			})
			sparkles.Size = NumberSequence.new({
				NumberSequenceKeypoint.new(0, 0),
				NumberSequenceKeypoint.new(0.15, 0.35),
				NumberSequenceKeypoint.new(0.6, 0.2),
				NumberSequenceKeypoint.new(1, 0)
			})
			sparkles.Lifetime = NumberRange.new(0.6, 1.0)
			sparkles.Speed = NumberRange.new(1.5, 3)
			sparkles.Drag = 1.0
			sparkles.SpreadAngle = Vector2.new(180, 180)
			sparkles.Rate = 8
			sparkles.LightInfluence = 0
			sparkles.Parent = torso
			
			local torsoWeld = nil
			
			local function onEquipped()
				local char = tool.Parent
				if not char then return end
				local hum = char:FindFirstChildWhichIsA("Humanoid")
				if not hum then return end
				local isR15Char = char:FindFirstChild("UpperTorso") ~= nil
				
				-- Destroy default RightGrip weld
				local rightArm = char:FindFirstChild("Right Arm") or char:FindFirstChild("RightHand")
				if rightArm then
					local rightGrip = rightArm:WaitForChild("RightGrip", 2)
					if rightGrip then rightGrip:Destroy() end
				end
				
				-- Calculate position based on dragon size (larger = higher above head)
				local dragonScale = actualScale / 0.5
				local yOffset, zOffset
				
				if dragonScale >= 3.0 then
					-- Giant dragons: Hold above head with hands touching bottom
					yOffset = 2.2 + (dragonScale * 0.2)
					zOffset = -0.5
				elseif dragonScale >= 2.0 then
					-- Large dragons: Hold at head level with hands touching
					yOffset = 1.5 + (dragonScale * 0.15)
					zOffset = -0.8
				elseif dragonScale >= 1.5 then
					-- Medium dragons: Hold at shoulder level
					yOffset = 1.0
					zOffset = -1.0
				else
					-- Small dragons: Hold in front of chest
					yOffset = 0.4
					zOffset = -1.2
				end
				
				-- Weld Handle to Torso at calculated position
				local torsoPart = char:FindFirstChild("Torso") or char:FindFirstChild("UpperTorso")
				if torsoPart and handle then
					torsoWeld = Instance.new("Weld")
					torsoWeld.Name = "DragonTorsoWeld"
					torsoWeld.Part0 = torsoPart
					torsoWeld.Part1 = handle
					if isR15Char then
						torsoWeld.C0 = CFrame.new(0, yOffset, zOffset)
					else
						torsoWeld.C0 = CFrame.new(0, yOffset + 0.2, zOffset)
					end
					torsoWeld.C1 = CFrame.new(0, 0, 0)
					torsoWeld.Parent = handle
				end
				
				-- Setup dual-arm IK targets (adjust for size)
				if isR15Char then
					local upperTorso = char:FindFirstChild("UpperTorso")
					local leftUpperArm = char:FindFirstChild("LeftUpperArm")
					local leftHand = char:FindFirstChild("LeftHand")
					local rightUpperArm = char:FindFirstChild("RightUpperArm")
					local rightHand = char:FindFirstChild("RightHand")
					
					if upperTorso and leftUpperArm and leftHand and rightUpperArm and rightHand then
						local leftTarget = Instance.new("Attachment")
						leftTarget.Name = "DragonIKTargetLeft"
						leftTarget.CFrame = CFrame.new(-0.45, yOffset, zOffset)
						leftTarget.Parent = upperTorso
						
						local ikLeft = Instance.new("IKControl")
						ikLeft.Name = "DragonIKLeft"
						ikLeft.Type = Enum.IKControlType.Position
						ikLeft.EndEffector = leftHand
						ikLeft.ChainRoot = leftUpperArm
						ikLeft.Target = leftTarget
						ikLeft.Weight = 1
						ikLeft.SmoothTime = 0.1
						ikLeft.Parent = hum
						
						local rightTarget = Instance.new("Attachment")
						rightTarget.Name = "DragonIKTargetRight"
						rightTarget.CFrame = CFrame.new(0.45, yOffset, zOffset)
						rightTarget.Parent = upperTorso
						
						local ikRight = Instance.new("IKControl")
						ikRight.Name = "DragonIKRight"
						ikRight.Type = Enum.IKControlType.Position
						ikRight.EndEffector = rightHand
						ikRight.ChainRoot = rightUpperArm
						ikRight.Target = rightTarget
						ikRight.Weight = 1
						ikRight.SmoothTime = 0.1
						ikRight.Parent = hum
					end
				else
					local r6Torso = char:FindFirstChild("Torso")
					local leftArm = char:FindFirstChild("Left Arm")
					local rightArm = char:FindFirstChild("Right Arm")
					
					if r6Torso and leftArm and rightArm then
						local leftTarget = Instance.new("Attachment")
						leftTarget.Name = "DragonIKTargetLeft"
						leftTarget.CFrame = CFrame.new(-0.45, yOffset + 0.2, zOffset)
						leftTarget.Parent = r6Torso
						
						local ikLeft = Instance.new("IKControl")
						ikLeft.Name = "DragonIKLeft"
						ikLeft.Type = Enum.IKControlType.Position
						ikLeft.EndEffector = leftArm
						ikLeft.ChainRoot = r6Torso
						ikLeft.Target = leftTarget
						ikLeft.Weight = 1
						ikLeft.SmoothTime = 0.1
						ikLeft.Parent = hum
						
						local rightTarget = Instance.new("Attachment")
						rightTarget.Name = "DragonIKTargetRight"
						rightTarget.CFrame = CFrame.new(0.45, yOffset + 0.2, zOffset)
						rightTarget.Parent = r6Torso
						
						local ikRight = Instance.new("IKControl")
						ikRight.Name = "DragonIKRight"
						ikRight.Type = Enum.IKControlType.Position
						ikRight.EndEffector = rightArm
						ikRight.ChainRoot = r6Torso
						ikRight.Target = rightTarget
						ikRight.Weight = 1
						ikRight.SmoothTime = 0.1
						ikRight.Parent = hum
					end
				end
			end
			
			local function onUnequipped()
				if torsoWeld then
					torsoWeld:Destroy()
					torsoWeld = nil
				end
				local char = player.Character
				if char then
					local hum = char:FindFirstChildWhichIsA("Humanoid")
					if hum then
						for _, child in ipairs(hum:GetChildren()) do
							if child:IsA("IKControl") and child.Name:find("DragonIK") then
								child:Destroy()
							end
						end
					end
					for _, partName in ipairs({"Torso", "UpperTorso", "HumanoidRootPart"}) do
						local torsoPart = char:FindFirstChild(partName)
						if torsoPart then
							for _, child in ipairs(torsoPart:GetChildren()) do
								if child:IsA("Attachment") and child.Name:find("DragonIKTarget") then
									child:Destroy()
								end
							end
						end
					end
				end
			end
			
			tool.Equipped:Connect(onEquipped)
			tool.Unequipped:Connect(onUnequipped)
			
			-- Start local flapping loop
			animateTinyDragon(dragonModel)
			
			-- Give to player backpack and equip
			tool.Parent = player.Backpack
			humanoid:EquipTool(tool)
			
			-- Play collect sound
			local s = Instance.new("Sound")
			s.SoundId = "rbxassetid://9120619176"
			s.Volume = 0.5
			s.Parent = handle
			s:Play()
			Debris:AddItem(s, 2)
		end
		-- ============================================
		-- BRAINROT PARADE STREET (CENTER HIGHWAY)
		-- ============================================
		local paradeStreet = Instance.new("Part")
		paradeStreet.Name = "BrainrotParadeStreet"
		paradeStreet.Size = Vector3.new(14, 0.4, 280)
		paradeStreet.Position = Vector3.new(0, 0.2, 0)
		paradeStreet.Color = Color3.fromRGB(35, 35, 38)
		paradeStreet.Material = Enum.Material.Concrete
		paradeStreet.Anchored = true
		paradeStreet.CanCollide = true
		paradeStreet.Parent = workspace
		
		-- Center dashed line (Yellow)
		local centerLine = Instance.new("Part")
		centerLine.Name = "StreetCenterLine"
		centerLine.Size = Vector3.new(0.4, 0.05, 280)
		centerLine.Position = Vector3.new(0, 0.425, 0)
		centerLine.Color = Color3.fromRGB(255, 220, 50)
		centerLine.Material = Enum.Material.SmoothPlastic
		centerLine.Anchored = true
		centerLine.CanCollide = false
		centerLine.Parent = workspace
		
		-- Neon borders (Green)
		local borderL = Instance.new("Part")
		borderL.Name = "StreetBorderL"
		borderL.Size = Vector3.new(0.4, 0.4, 280)
		borderL.Position = Vector3.new(-7.2, 0.4, 0)
		borderL.Color = Color3.fromRGB(50, 220, 50)
		borderL.Material = Enum.Material.Neon
		borderL.Anchored = true
		borderL.CanCollide = true
		borderL.Parent = workspace
		
		local borderR = Instance.new("Part")
		borderR.Name = "StreetBorderR"
		borderR.Size = Vector3.new(0.4, 0.4, 280)
		borderR.Position = Vector3.new(7.2, 0.4, 0)
		borderR.Color = Color3.fromRGB(50, 220, 50)
		borderR.Material = Enum.Material.Neon
		borderR.Anchored = true
		borderR.CanCollide = true
		borderR.Parent = workspace
		-- ============================================
		-- CONVEYOR SPAWNER & ACTIVE EGGS
		-- ============================================
		local activeEggsFolder = workspace:FindFirstChild("ActiveEggs") or Instance.new("Folder")
		activeEggsFolder.Name = "ActiveEggs"
		activeEggsFolder.Parent = workspace
		activeEggsFolder:ClearAllChildren()
		
		-- Rarity distribution including new super rare events
		local function selectRandomRarityWithEvents()
			local randVal = math.random(1, 1000)
			if randVal <= 2 then
				return "OGToilet"
			elseif randVal <= 12 then
				return "StrawberryElephant"
			elseif randVal <= 30 then
				return "Meowl"
			elseif randVal <= 60 then
				return "Legendary"
			elseif randVal <= 180 then
				return "Epic"
			elseif randVal <= 480 then
				return "Rare"
			else
				return "Common"
			end
		end
		-- Spawner thread
		task.spawn(function()
			local spawnZ = 140
			local targetZ = -140
			local walkSpeed = 10.0
			
			-- Define different egg visual designs based on rarity
			local function createCustomEgg(rarityName)
				local template = ReplicatedStorage:WaitForChild("DragonEggTemplate"):Clone()
				
				-- Different designs for each rarity
				if rarityName == "Common" then
					-- Default voxel egg - cyan and yellow
					return template
				elseif rarityName == "Rare" then
					-- Rare: Add more studs/details
					local extraStud = Instance.new("Part")
					extraStud.Name = "VoxelEggPart"
					extraStud.Size = Vector3.new(0.3, 0.3, 0.3)
					extraStud.Color = Color3.fromRGB(0, 204, 255)
					extraStud.Material = Enum.Material.Neon
					extraStud.Anchored = false
					extraStud.CanCollide = false
					extraStud.Shape = Enum.PartType.Ball
					extraStud.Parent = template
					local weld = Instance.new("Weld")
					weld.Part0 = template.PrimaryPart or template:FindFirstChildWhichIsA("BasePart")
					weld.Part1 = extraStud
					weld.C0 = CFrame.new(0.8, 0.6, 0)
					weld.Parent = extraStud
					return template
				elseif rarityName == "Epic" then
					-- Epic: Bigger head with spikes
					for _, part in ipairs(template:GetDescendants()) do
						if part:IsA("BasePart") and part.Name == "VoxelEggPart" then
							part.Size = part.Size * 1.15
						end
					end
					return template
				elseif rarityName == "Legendary" then
					-- Legendary: Crown on top
					local crown = Instance.new("Part")
					crown.Name = "Crown"
					crown.Size = Vector3.new(0.8, 0.4, 0.8)
					crown.Color = Color3.fromRGB(255, 215, 0)
					crown.Material = Enum.Material.Neon
					crown.Anchored = false
					crown.CanCollide = false
					crown.Parent = template
					local weld = Instance.new("Weld")
					weld.Part0 = template.PrimaryPart or template:FindFirstChildWhichIsA("BasePart")
					weld.Part1 = crown
					weld.C0 = CFrame.new(0, 1.2, 0)
					weld.Parent = crown
					return template
				elseif rarityName == "Meowl" then
					-- Use Meowl model
					return ReplicatedStorage:WaitForChild("MeowlTemplate"):Clone()
				elseif rarityName == "StrawberryElephant" then
					-- Use Elephant model
					return ReplicatedStorage:WaitForChild("StrawberryElephantTemplate"):Clone()
				elseif rarityName == "OGToilet" then
					-- Use Toilet model
					return ReplicatedStorage:WaitForChild("OGToiletTemplate"):Clone()
				elseif rarityName == "Divine" then
					-- Divine: Larger with halo
					scaleModel(template, 1.6)
					local halo = Instance.new("Part")
					halo.Name = "Halo"
					halo.Size = Vector3.new(2, 0.2, 2)
					halo.Color = Color3.fromRGB(255, 255, 224)
					halo.Material = Enum.Material.Neon
					halo.Anchored = false
					halo.CanCollide = false
					halo.Shape = Enum.PartType.Cylinder
					halo.Parent = template
					local weld = Instance.new("Weld")
					weld.Part0 = template.PrimaryPart or template:FindFirstChildWhichIsA("BasePart")
					weld.Part1 = halo
					weld.C0 = CFrame.new(0, 1.8, 0) * CFrame.Angles(0, 0, math.rad(90))
					weld.Parent = halo
					return template
				end
				
				return template
			end
			
			while true do
				task.wait(3.0)
				
				local rarityName = selectRandomRarityWithEvents()
				local walkingNPC = createCustomEgg(rarityName)
				walkingNPC.Name = "WalkingEgg"
				
				local startCFrame = CFrame.new(0, 4.5, spawnZ)
				if walkingNPC:IsA("Model") then
					scaleModel(walkingNPC, 1.4)
					for _, part in ipairs(walkingNPC:GetDescendants()) do
						if part:IsA("BasePart") then
							part.Anchored = true
							part.CanCollide = false
						end
					end
					walkingNPC:PivotTo(startCFrame)
				else
					walkingNPC.Position = Vector3.new(0, 4.5, spawnZ)
					walkingNPC.Anchored = true
					walkingNPC.CanCollide = false
				end
				
				walkingNPC.Parent = activeEggsFolder
				
				walkingNPC:SetAttribute("Rarity", rarityName)
				applyEggRarityVisuals(walkingNPC, rarityName)
				
				-- Alert all clients of a super rare event spawning
				if rarityName == "Meowl" or rarityName == "StrawberryElephant" or rarityName == "OGToilet" then
					local showRareSpawnObj = ReplicatedStorage:FindFirstChild("ShowRareSpawnNotification")
					if showRareSpawnObj then
						showRareSpawnObj:FireAllClients(rarityName)
					end
				end
				
				-- Custom E prompt to steal the waddling egg
				local prompt = Instance.new("ProximityPrompt")
				prompt.Name = "EggPickupPrompt"
				if rarityName == "Meowl" or rarityName == "StrawberryElephant" or rarityName == "OGToilet" then
					prompt.ActionText = "STEAL " .. string.upper(rarityName) .. "!"
				else
					prompt.ActionText = "Steal " .. rarityName .. " Seed"
				end
				prompt.ObjectText = "Parade Lane"
				prompt.KeyboardKeyCode = Enum.KeyCode.E
				prompt.HoldDuration = 0.4
				prompt.MaxActivationDistance = 12
				prompt.RequiresLineOfSight = false
				prompt.Style = Enum.ProximityPromptStyle.Custom
				prompt.Parent = walkingNPC:IsA("Model") and walkingNPC.PrimaryPart or walkingNPC
				
				-- Steal prompt callback
				prompt.Triggered:Connect(function(player)
					local char = player.Character
					if not char then return end
					
					walkingNPC:Destroy()
					pickUpEgg(player, rarityName)
				end)
				
				-- Waddle/glide down the path Z-axis
				task.spawn(function()
					local currentZ = spawnZ
					local elapsed = 0
					local speed = walkSpeed
					local zigZagAmp = 1.0
					local zigZagFreq = 3.5
					
					while walkingNPC and walkingNPC.Parent do
						task.wait(0.03)
						elapsed = elapsed + 0.03
						currentZ = spawnZ - (speed * elapsed)
						
						if currentZ <= targetZ then
							walkingNPC:Destroy()
							break
						end
						
						-- Side-to-side zig-zag
						local offsetX = math.sin(elapsed * zigZagFreq) * zigZagAmp
						
						-- Bobbing & waddling
						local bobY = math.abs(math.sin(elapsed * 7)) * 0.15
						local wobbleRoll = math.sin(elapsed * 8) * 8
						local finalCFrame = CFrame.new(offsetX, 4.5 + bobY, currentZ) * CFrame.Angles(0, 0, math.rad(wobbleRoll))
						
						if walkingNPC:IsA("Model") then
							walkingNPC:PivotTo(finalCFrame)
						else
							walkingNPC.CFrame = finalCFrame
						end
					end
				end)
			end
		end)
		-- ============================================
		-- GARDEN AREA & SOIL PLOTS
		-- ============================================
		local gardenArea = workspace:FindFirstChild("GardenArea") or Instance.new("Folder")
		gardenArea.Name = "GardenArea"
		gardenArea.Parent = workspace
		gardenArea:ClearAllChildren()
		
		setupLighting()
		local plotPositions = buildGarden()
				
		-- Clean up old EggTestBlock pedestal from previous step
		local oldPedestal = workspace:FindFirstChild("EggTestBlock")
		if oldPedestal then oldPedestal:Destroy() end
		
		-- ============================================
		-- PHYSICAL EGG SHOP SETUP
		-- ============================================
		local eggShopModel = workspace:FindFirstChild("EggShop")
		if eggShopModel then eggShopModel:Destroy() end
		eggShopModel = Instance.new("Model")
		eggShopModel.Name = "EggShop"
		eggShopModel.Parent = workspace
		local function createPedestal(name, pos, rarityName, cost, reqRebirth)
			local pedestal = Instance.new("Part")
			pedestal.Name = name .. "Pedestal"
			pedestal.Size = Vector3.new(4, 2.5, 4)
			pedestal.Position = pos
			pedestal.Anchored = true
			pedestal.Material = Enum.Material.SmoothPlastic
			pedestal.Color = Color3.fromRGB(30, 30, 35)
			pedestal.Parent = eggShopModel
			-- Neon glow ring on top
			local glow = Instance.new("Part")
			glow.Name = "Glow"
			glow.Size = Vector3.new(4.1, 0.4, 4.1)
			glow.Position = pos + Vector3.new(0, 1.0, 0)
			glow.Anchored = true
			glow.Material = Enum.Material.Neon
			local rarityData = Rarities[rarityName] or Rarities.Common
			glow.Color = rarityData.Color
			glow.Parent = eggShopModel
			-- Selection Box highlighting
			local sb = Instance.new("SelectionBox")
			sb.Color3 = rarityData.Color
			sb.LineThickness = 0.03
			sb.Adornee = pedestal
			sb.Parent = pedestal
			-- Float a physical egg model on top
			local eggModel = ReplicatedStorage:WaitForChild("DragonEggTemplate"):Clone()
			eggModel.Name = "FloatingEgg"
			scaleModel(eggModel, 0.8)
			for _, part in ipairs(eggModel:GetDescendants()) do
				if part:IsA("BasePart") then
					part.Anchored = true
					part.CanCollide = false
				end
			end
			eggModel.Parent = eggShopModel
			applyEggRarityVisuals(eggModel, rarityName)
			-- Animate the egg (rotate and bob up and down)
			task.spawn(function()
				local angle = 0
				while true do
					angle = angle + 1
					if eggModel and eggModel.Parent then
						eggModel:PivotTo(CFrame.new(pos + Vector3.new(0, 2.5 + math.sin(math.rad(angle * 2)) * 0.25, 0)) * CFrame.Angles(0, math.rad(angle), 0))
					else
						break
					end
					task.wait(0.03)
				end
			end)
			-- Interaction Prompt
			local prompt = Instance.new("ProximityPrompt")
			prompt.Name = "BuyPrompt"
			prompt.KeyboardKeyCode = Enum.KeyCode.E
			prompt.HoldDuration = 0.8
			prompt.MaxActivationDistance = 12
			prompt.RequiresLineOfSight = false
			prompt.Style = Enum.ProximityPromptStyle.Custom
			prompt.Parent = pedestal
			if cost == 0 then
				prompt.ActionText = "Get Free"
				prompt.ObjectText = "Common Egg"
			else
				local rebirthStr = reqRebirth > 0 and " (Req Rebirth " .. reqRebirth .. ")" or ""
				prompt.ActionText = "Buy for " .. cost .. " 🧠" .. rebirthStr
				prompt.ObjectText = rarityData.Name
			end
			prompt.Triggered:Connect(function(player)
				local leaderstats = player:FindFirstChild("leaderstats")
				if not leaderstats then return end
				local brainrot = leaderstats:FindFirstChild("Brainrot")
				local rebirths = leaderstats:FindFirstChild("Rebirths")
				if not brainrot then return end
				if reqRebirth > 0 and (not rebirths or rebirths.Value < reqRebirth) then
					local s = Instance.new("Sound")
					s.SoundId = "rbxassetid://9114225338"
					s.Volume = 0.8
					s.Parent = player.Character or workspace
					s:Play()
					Debris:AddItem(s, 2)
					return
				end
				if brainrot.Value >= cost then
					if cost > 0 then
						brainrot.Value = brainrot.Value - cost
					end
					local s = Instance.new("Sound")
					s.SoundId = "rbxassetid://9120619176"
					s.Volume = 0.8
					s.Parent = player.Character or workspace
					s:Play()
					Debris:AddItem(s, 2)
					pickUpEgg(player, rarityName)
				else
					local s = Instance.new("Sound")
					s.SoundId = "rbxassetid://9114225338"
					s.Volume = 0.8
					s.Parent = player.Character or workspace
					s:Play()
					Debris:AddItem(s, 2)
				end
			end)
		end
		createPedestal("Common", Vector3.new(-15, 1.25, -50), "Common", 0, 0)
		createPedestal("Rare", Vector3.new(-15, 1.25, -40), "Rare", 2000, 0)
		createPedestal("Divine", Vector3.new(-15, 1.25, -30), "Divine", 15000, 1)
		
		--
		-- HELPER FUNCTIONS FOR GROWING, MUTATIONS & PLOTS
		--
		local function spawnFloatingMoney(parentPart, amount)
			local bb = Instance.new("BillboardGui")
			bb.Size = UDim2.new(0, 100, 0, 30)
			bb.AlwaysOnTop = true
			bb.StudsOffset = Vector3.new(0, 3, 0)
			bb.Parent = parentPart
			
			local label = Instance.new("TextLabel")
			label.Size = UDim2.new(1, 0, 1, 0)
			label.BackgroundTransparency = 1
			label.Text = "+ " .. amount .. " 🧠"
			label.TextColor3 = Color3.fromRGB(124, 252, 0)
			label.Font = Enum.Font.GothamBold
			label.TextSize = 14
			label.Parent = bb
			
			task.spawn(function()
				local duration = 1.0
				local elapsed = 0
				while elapsed < duration do
					task.wait(0.05)
					elapsed = elapsed + 0.05
					local t = elapsed / duration
					bb.StudsOffset = Vector3.new(0, 3 + (t * 2.5), 0)
					label.TextTransparency = t
				end
				bb:Destroy()
			end)
		end
		
		
		local function triggerMutation(pet, owner)
			local activeWeather = workspace:GetAttribute("ActiveWeather") or "Sunny"
			
			local weights = {
				Golden = 350,
				Rainbow = 250,
				Galaxy = 180,
				Corrupted = 120,
				Toxic = 70,
				Divine = 28,
				BrainMelted = 2
			}
			
			
			if activeWeather == "MeteorShower" then
				weights.Divine = weights.Divine * 3
				weights.BrainMelted = weights.BrainMelted * 4
			elseif activeWeather == "BloodMoon" then
				weights.Corrupted = weights.Corrupted * 3
				weights.Toxic = weights.Toxic * 3
			elseif activeWeather == "RainbowRain" then
				weights.Rainbow = weights.Rainbow * 2.5
				weights.Golden = weights.Golden * 2.5
			elseif activeWeather == "CosmicEvent" then
				weights.Galaxy = weights.Galaxy * 3
			end
			local activeEvent = workspace:GetAttribute("ActiveEvent") or "Clear Skies"
			if activeEvent == "Lucky Mutation Boost" then
				weights.Galaxy = weights.Galaxy * 2
				weights.Corrupted = weights.Corrupted * 2
				weights.Toxic = weights.Toxic * 2
				weights.Divine = weights.Divine * 2.5
				weights.BrainMelted = weights.BrainMelted * 3
			end
			local totalWeight = 0
			for _, w in pairs(weights) do
				totalWeight = totalWeight + w
			end
			
			local rand = math.random(1, totalWeight)
			local cumulative = 0
			local mutationSelected = "Golden"
			
			for mut, w in pairs(weights) do
				cumulative = cumulative + w
				if rand <= cumulative then
					mutationSelected = mut
					break
				end
			end
			
			if mutationSelected == "BrainMelted" then
				mutationSelected = "Brain-Melted"
			end
			
			pet:SetAttribute("Mutation", mutationSelected)
			applyMutationVisuals(pet, mutationSelected)
			
			local torso = pet:FindFirstChild("Torso") or pet.PrimaryPart
			if torso then
				local burst = Instance.new("ParticleEmitter")
				burst.Texture = "rbxassetid://244222079"
				burst.Size = NumberSequence.new(0.5, 3.5)
				burst.Rate = 500
				burst.Lifetime = NumberRange.new(0.5, 1.2)
				burst.Speed = NumberRange.new(5, 15)
				burst.SpreadAngle = Vector2.new(0, 360)
				burst.Parent = torso
				burst:Emit(150)
				Debris:AddItem(burst, 2)
			end
			
			pcall(function()
				ReplicatedStorage.ShowHatchNotification:FireAllClients(owner.Name .. " evolved their pet into a MUTATED [" .. string.upper(mutationSelected) .. "] brainrot!")
			end)
		end
		
		local function restorePetToPlot(plot, player, rarityName, stage, growth, mutation)
			local templateName = "TinyDragonTemplate"
			if rarityName == "Meowl" then
				templateName = "MeowlTemplate"
			elseif rarityName == "StrawberryElephant" then
				templateName = "StrawberryElephantTemplate"
			elseif rarityName == "OGToilet" then
				templateName = "OGToiletTemplate"
			end
			
			local petBlock = ReplicatedStorage:FindFirstChild(templateName)
			if not petBlock then return end
			petBlock = petBlock:Clone()
			petBlock.Name = "HatchedPetBlock"
			
			local torso = petBlock.PrimaryPart or petBlock:FindFirstChild("Torso")
			if not torso then return end
			torso.Anchored = true
			torso.CanCollide = false
			
			local rarityData = Rarities[rarityName] or Rarities.Common
			local fire = Instance.new("Fire")
			fire.Color = rarityData.Color
			fire.SecondaryColor = Color3.fromRGB(255, 255, 255)
			fire.Size = 2.0
			fire.Heat = 5
			fire.Parent = torso
			
			petBlock.Parent = plot
			
			-- Scale based on stage
			local scales = {0.5, 0.8, 1.1, 1.4, 1.7, 2.1}
			local targetScale = scales[stage - 1] or 0.5
			scaleModel(petBlock, targetScale)
			
			petBlock:SetAttribute("IsBrainrotPet", true)
			petBlock:SetAttribute("Owner", player.Name)
			petBlock:SetAttribute("Rarity", rarityName)
			petBlock:SetAttribute("Stage", stage)
			petBlock:SetAttribute("Growth", growth)
			petBlock:SetAttribute("Mutation", mutation)
			petBlock:SetAttribute("CurrentScale", targetScale)
			
			-- Determine petType from template
			local petType = "Tiny Dragon"
			if templateName == "StrawberryElephantTemplate" then
				petType = "Strawberry Elephant"
			elseif templateName == "MeowlTemplate" then
				petType = "Meowl"
			elseif templateName == "OGToiletTemplate" then
				petType = "OG Toilet"
			end
			petBlock:SetAttribute("PetType", petType)
			
			local plantPos = plot.Position + Vector3.new(0, 2.0, 0)
			petBlock:PivotTo(CFrame.new(plantPos))
			
			animateTinyDragon(petBlock)
			
			-- Add pet name billboard above head
			addPetNameBillboard(petBlock, petType, rarityName)
			
			-- Apply mutation visuals if max stage
			if mutation ~= "None" then
				applyMutationVisuals(petBlock, mutation)
			end
			
			-- Float & Spin loop
			task.spawn(function()
				local elapsed = 0
				local spinSpeed = 45
				local hoverHeight = 0.4
				local hoverSpeed = 1.5
				local baseSpawnPos = plantPos
				
				while petBlock and petBlock.Parent and torso do
					elapsed = elapsed + 0.03
					local rotation = CFrame.Angles(0, math.rad(elapsed * spinSpeed), 0)
					local hoverOffset = math.sin(elapsed * hoverSpeed * 2) * hoverHeight
					petBlock:PivotTo(CFrame.new(baseSpawnPos + Vector3.new(0, hoverOffset, 0)) * rotation)
					task.wait(0.03)
				end
			end)
			
			-- Feed Prompt
			local feedPrompt = Instance.new("ProximityPrompt")
			feedPrompt.Name = "FeedPrompt"
			local feedCost = math.floor(15 * stage * rarityData.Multiplier)
			
			local stageNames = {
				[2] = "Baby Brainrot",
				[3] = "Small Brainrot",
				[4] = "Teen Brainrot",
				[5] = "Adult Brainrot",
				[6] = "Giant Brainrot",
				[7] = "Mutated Brainrot"
			}
			local stageName = stageNames[stage] or "Brainrot"
			
			if stage < 7 then
				feedPrompt.ObjectText = stageName .. " (" .. math.floor(growth) .. "% grew)"
				feedPrompt.ActionText = "Feed (" .. feedCost .. " 🧠)"
				feedPrompt.Enabled = true
			else
				feedPrompt.ObjectText = stageName .. " (" .. mutation .. ")"
				feedPrompt.ActionText = "Max Stage"
				feedPrompt.Enabled = false
			end
			
			feedPrompt.KeyboardKeyCode = Enum.KeyCode.E
			feedPrompt.HoldDuration = 0.3
			feedPrompt.MaxActivationDistance = 10
			feedPrompt.RequiresLineOfSight = false
			feedPrompt.Style = Enum.ProximityPromptStyle.Custom
			feedPrompt.Parent = torso
			
			feedPrompt.Triggered:Connect(function(feedingPlayer)
				if feedingPlayer.Name ~= player.Name then return end
				local curStage = petBlock:GetAttribute("Stage") or 2
				if curStage >= 7 then return end
				
				local cost = math.floor(15 * curStage * rarityData.Multiplier)
				local pStats = feedingPlayer:FindFirstChild("leaderstats")
				local pBrainrot = pStats and pStats:FindFirstChild("Brainrot")
				
				if pBrainrot and pBrainrot.Value >= cost then
					pBrainrot.Value = pBrainrot.Value - cost
					
					local g = petBlock:GetAttribute("Growth") or 0
					g = math.clamp(g + 20, 0, 100)
					petBlock:SetAttribute("Growth", g)
					
					local ms = Instance.new("Sound")
					ms.SoundId = "rbxassetid://9114223190"
					ms.Volume = 0.8
					ms.Parent = torso
					ms:Play()
					Debris:AddItem(ms, 2)
				end
			end)
			
			-- Collect/Store Prompt
			local collectPrompt = Instance.new("ProximityPrompt")
			collectPrompt.Name = "CollectDragonPrompt"
			collectPrompt.ActionText = "Store Pet"
			collectPrompt.ObjectText = rarityName .. " " .. petType
			collectPrompt.KeyboardKeyCode = Enum.KeyCode.F
			collectPrompt.HoldDuration = 1.0
			collectPrompt.MaxActivationDistance = 12
			collectPrompt.RequiresLineOfSight = false
			collectPrompt.Style = Enum.ProximityPromptStyle.Custom
			collectPrompt.Parent = torso
			
			collectPrompt.Triggered:Connect(function(collectPlayer)
				if collectPlayer.Name ~= player.Name then return end
				local curStage = petBlock:GetAttribute("Stage") or stage
				local curGrowth = petBlock:GetAttribute("Growth") or growth
				local curMutation = petBlock:GetAttribute("Mutation") or mutation
				local curScale = petBlock:GetAttribute("CurrentScale") or (scales[stage - 1] or 0.5)
				local curPetType = petBlock:GetAttribute("PetType") or "Tiny Dragon"
				
				giveTinyDragonTool(collectPlayer, rarityName, curStage, curGrowth, curMutation, curScale, curPetType)
				if petBlock and petBlock.Parent then
					petBlock:Destroy()
				end
				plot:SetAttribute("Planted", false)
				refreshPlotState(plot, collectPlayer)
			end)
			
			plot:SetAttribute("Planted", true)
			plot:SetAttribute("Growing", false)
			plot:SetAttribute("Grown", false)
		end
		
		local function refreshPlotState(plot, player)
			local plotIndex = tonumber(plot.Name:match("SoilPlot_(%d+)"))
			local g = math.floor((plotIndex - 1) / 4) + 1
			local p = ((plotIndex - 1) % 4) + 1
			local gardenModel = workspace:FindFirstChild("PremiumGarden") and workspace.PremiumGarden:FindFirstChild("GardenPlot_" .. g)
			
			local selectBox = plot:FindFirstChildWhichIsA("SelectionBox")
			local placePrompt = plot:FindFirstChild("EggPlacePrompt")
			
			local ownerName = gardenModel and gardenModel:GetAttribute("Owner")
			if not ownerName then
				-- No owner yet: still enable prompt so player can plant & auto-claim
				if placePrompt then placePrompt.Enabled = true end
				if selectBox then selectBox.Color3 = Color3.fromRGB(100, 100, 100) end
				return
			end
			
			-- All plots unlocked when garden is claimed - no unlock system
			if selectBox then selectBox.Color3 = Color3.fromRGB(255, 215, 0) end
			if placePrompt then placePrompt.Enabled = true end
		end
		-- REMOVED: Garden Claim Signs - no longer needed with auto-claim
		
		-- Setup plot parts
						for plotIndex, pos in ipairs(plotPositions) do
			local plot = Instance.new("Part")
			plot.Name = "SoilPlot_" .. plotIndex
			plot.Size = Vector3.new(19.2, 0.5, 14.8)
			plot.Position = pos + Vector3.new(0, 0.6, 0)
			plot.Anchored = true
			plot.Color = Color3.fromRGB(101, 68, 42)
			plot.Material = Enum.Material.SmoothPlastic
			plot.TopSurface = Enum.SurfaceType.Smooth
			plot.BottomSurface = Enum.SurfaceType.Smooth
			
			local selectBox = Instance.new("SelectionBox")
			selectBox.Color3 = Color3.fromRGB(100, 100, 100)
			selectBox.Adornee = plot
			selectBox.Parent = plot
			
			plot.Parent = gardenArea
			
			plot:SetAttribute("Planted", false)
			plot:SetAttribute("Growing", false)
			plot:SetAttribute("Grown", false)
			
			local placePrompt = Instance.new("ProximityPrompt")
			placePrompt.Name = "EggPlacePrompt"
			placePrompt.ActionText = "Plant Seed"
			placePrompt.ObjectText = "Soil Plot"
			placePrompt.KeyboardKeyCode = Enum.KeyCode.E
			placePrompt.HoldDuration = 0.5
			placePrompt.MaxActivationDistance = 15
			placePrompt.RequiresLineOfSight = false
			placePrompt.Enabled = true
			placePrompt.Style = Enum.ProximityPromptStyle.Custom
			placePrompt.Parent = plot
			
			placePrompt.Triggered:Connect(function(player)
				local character = player.Character
				if not character then 
					return 
				end
				
				-- REQUIRE: Player must be holding the egg/dragon in their hand to plant
				local eggTool = character:FindFirstChild("DragonEgg")
				local dragonTool = character:FindFirstChild("TinyDragon")
				
				if not eggTool and not dragonTool then
					-- Not holding anything - do nothing
					return
				end
				
				-- Auto-claim this garden for the player if they don't own one yet
				local ownsGarden = false
				for otherG = 1, 6 do
					local otherGarden = workspace:FindFirstChild("PremiumGarden") and workspace.PremiumGarden:FindFirstChild("GardenPlot_" .. otherG)
					if otherGarden and otherGarden:GetAttribute("Owner") == player.Name then
						ownsGarden = true
						break
					end
				end
				if not ownsGarden then
					-- Find which garden this plot belongs to and claim it
					local pIdx = tonumber(plot.Name:match("SoilPlot_(%d+)")) or 1
					local gIdx = math.floor((pIdx - 1) / 4) + 1
					local gardenModel = workspace:FindFirstChild("PremiumGarden") and workspace.PremiumGarden:FindFirstChild("GardenPlot_" .. gIdx)
					if gardenModel then
						gardenModel:SetAttribute("Owner", player.Name)
					end
				end
				
				-- Already checked above that we have eggTool or dragonTool
				eggTool = character:FindFirstChild("DragonEgg")
				dragonTool = character:FindFirstChild("TinyDragon")
				
				if eggTool then
					local rarityName = eggTool:GetAttribute("Rarity") or "Common"
					cleanupCharacterWeldsAndIK(character)
					eggTool:Destroy()
					
					local plantPos = plot.Position + Vector3.new(0, 0.2, 0)
					local rootPart = character:FindFirstChild("HumanoidRootPart")
					if rootPart then
						local playerPos = rootPart.Position
						local halfX = plot.Size.X / 2 - 0.75
						local halfZ = plot.Size.Z / 2 - 0.75
						local clampX = math.clamp(playerPos.X, plot.Position.X - halfX, plot.Position.X + halfX)
						local clampZ = math.clamp(playerPos.Z, plot.Position.Z - halfZ, plot.Position.Z + halfZ)
						plantPos = Vector3.new(clampX, plot.Position.Y + 0.2, clampZ)
					end
					
					local plantedEgg = ReplicatedStorage:WaitForChild("DragonEggTemplate"):Clone()
					plantedEgg.Name = "PlantedEgg"
					scaleModel(plantedEgg, 0.2)
					for _, part in ipairs(plantedEgg:GetDescendants()) do
						if part:IsA("BasePart") then
							part.Anchored = true
							part.CanCollide = false
						end
					end
					applyEggRarityVisuals(plantedEgg, rarityName)
					plantedEgg:PivotTo(CFrame.new(plantPos))
					plantedEgg.Parent = plot
					
					plantedEgg:SetAttribute("Planted", true)
					plantedEgg:SetAttribute("Growing", false)
					plantedEgg:SetAttribute("Grown", false)
					plantedEgg:SetAttribute("Rarity", rarityName)
					plantedEgg:SetAttribute("PlantedPos", plantPos)
					
					local hatchPrompt = Instance.new("ProximityPrompt")
					hatchPrompt.Name = "EggHatchPrompt"
					hatchPrompt.ActionText = "Grow Seed"
					hatchPrompt.ObjectText = "Soil Plot"
					hatchPrompt.KeyboardKeyCode = Enum.KeyCode.F
					hatchPrompt.HoldDuration = 0.5
					hatchPrompt.MaxActivationDistance = 10
					hatchPrompt.RequiresLineOfSight = false
					hatchPrompt.Enabled = true
					hatchPrompt.Style = Enum.ProximityPromptStyle.Custom
					hatchPrompt.Parent = plantedEgg
					
					hatchPrompt.Triggered:Connect(function(growPlayer)
						local playerGui = growPlayer:FindFirstChildWhichIsA("PlayerGui")
						if playerGui then
							local oldGui = playerGui:FindFirstChild("EggHatchGui")
							if oldGui then oldGui:Destroy() end
							
							local rName = plantedEgg:GetAttribute("Rarity") or "Common"
							local newGui = createHatchGui(growPlayer, rName)
							
							local refVal = Instance.new("ObjectValue")
							refVal.Name = "PlantedEggValue"
							refVal.Value = plantedEgg
							refVal.Parent = newGui
							
							newGui:SetAttribute("PlotName", plot.Name)
							newGui.Parent = playerGui
							plantedEgg:SetAttribute("CurrentGrower", growPlayer.Name)
						end
					end)
					
					local s = Instance.new("Sound")
					s.SoundId = "rbxassetid://9114223190"
					s.Volume = 0.4
					s.Parent = plantedEgg
					s:Play()
					Debris:AddItem(s, 2)
					
					-- REMOVED: plot:SetAttribute("Planted", true) - allows multiple planting
					refreshPlotState(plot, player)
					
				elseif dragonTool then
					local rarityName = dragonTool:GetAttribute("Rarity") or "Common"
					local stage = dragonTool:GetAttribute("Stage") or 2
					local growth = dragonTool:GetAttribute("Growth") or 0
					local mutation = dragonTool:GetAttribute("Mutation") or "None"
					local savedScale = dragonTool:GetAttribute("SavedScale")
					local petType = dragonTool:GetAttribute("PetType") or "Tiny Dragon"
					
					cleanupCharacterWeldsAndIK(character)
					dragonTool:Destroy()
					
					local plantPos = plot.Position + Vector3.new(0, 2.0, 0)
					local rootPart = character:FindFirstChild("HumanoidRootPart")
					if rootPart then
						local playerPos = rootPart.Position
						local halfX = plot.Size.X / 2 - 0.75
						local halfZ = plot.Size.Z / 2 - 0.75
						local clampX = math.clamp(playerPos.X, plot.Position.X - halfX, plot.Position.X + halfX)
						local clampZ = math.clamp(playerPos.Z, plot.Position.Z - halfZ, plot.Position.Z + halfZ)
						plantPos = Vector3.new(clampX, plot.Position.Y + 2.0, clampZ)
					end
					
					-- Choose template based on petType first, then rarity
					local templateName = "TinyDragonTemplate"
					if petType == "Strawberry Elephant" then
						templateName = "StrawberryElephantTemplate"
					elseif petType == "Meowl" or rarityName == "Meowl" then
						templateName = "MeowlTemplate"
					elseif petType == "OG Toilet" or rarityName == "OGToilet" then
						templateName = "OGToiletTemplate"
					elseif rarityName == "StrawberryElephant" then
						templateName = "StrawberryElephantTemplate"
					end
					
					local petBlock = ReplicatedStorage:FindFirstChild(templateName):Clone()
					petBlock.Name = "HatchedPetBlock"
					
					local torso = petBlock.PrimaryPart or petBlock:FindFirstChild("Torso")
					torso.Anchored = true
					torso.CanCollide = false
					
					petBlock.Parent = plot
					
					-- Scale based on saved scale or stage
					local targetScale
					if savedScale then
						targetScale = savedScale
					else
						local scales = {0.5, 0.8, 1.1, 1.4, 1.7, 2.1}
						targetScale = scales[stage - 1] or 0.5
					end
					scaleModel(petBlock, targetScale)
					
					petBlock:SetAttribute("IsBrainrotPet", true)
					petBlock:SetAttribute("Owner", player.Name)
					petBlock:SetAttribute("Rarity", rarityName)
					petBlock:SetAttribute("Stage", stage)
					petBlock:SetAttribute("Growth", growth)
					petBlock:SetAttribute("Mutation", mutation)
					petBlock:SetAttribute("CurrentScale", targetScale)
					petBlock:SetAttribute("PetType", petType)
					
					petBlock:PivotTo(CFrame.new(plantPos))
					
					local rarityData = Rarities[rarityName] or Rarities.Common
					local fire = Instance.new("Fire")
					fire.Color = rarityData.Color
					fire.SecondaryColor = Color3.fromRGB(255, 255, 255)
					fire.Size = 2.0
					fire.Heat = 5
					fire.Parent = torso
					
					animateTinyDragon(petBlock)
					
					-- Add pet name billboard above head
					addPetNameBillboard(petBlock, petType, rarityName)
					
					-- Apply mutation visuals if any
					if mutation ~= "None" and applyMutationVisuals then
						applyMutationVisuals(petBlock, mutation)
					end
					
					task.spawn(function()
						local elapsed = 0
						local spinSpeed = 45
						local hoverHeight = 0.4
						local hoverSpeed = 1.5
						
						while petBlock and petBlock.Parent and torso do
							elapsed = elapsed + 0.03
							local rotation = CFrame.Angles(0, math.rad(elapsed * spinSpeed), 0)
							local hoverOffset = math.sin(elapsed * hoverSpeed * 2) * hoverHeight
							petBlock:PivotTo(CFrame.new(baseSpawnPos or (plantPos + Vector3.new(0, hoverOffset, 0))) * rotation)
							task.wait(0.03)
						end
					end)
					
					local feedPrompt = Instance.new("ProximityPrompt")
					feedPrompt.Name = "FeedPrompt"
					local feedCost = math.floor(15 * stage * rarityData.Multiplier)
					
					local stageNames = {
						[2] = "Baby Brainrot",
						[3] = "Small Brainrot",
						[4] = "Teen Brainrot",
						[5] = "Adult Brainrot",
						[6] = "Giant Brainrot",
						[7] = "Mutated Brainrot"
					}
					local stageName = stageNames[stage] or "Brainrot"
					
					if stage < 7 then
						feedPrompt.ObjectText = stageName .. " (" .. math.floor(growth) .. "% grew)"
						feedPrompt.ActionText = "Feed (" .. feedCost .. " 🧠)"
						feedPrompt.Enabled = true
					else
						feedPrompt.ObjectText = stageName .. " (" .. mutation .. ")"
						feedPrompt.ActionText = "Max Stage"
						feedPrompt.Enabled = false
					end
					
					feedPrompt.KeyboardKeyCode = Enum.KeyCode.E
					feedPrompt.HoldDuration = 0.3
					feedPrompt.MaxActivationDistance = 10
					feedPrompt.RequiresLineOfSight = false
					feedPrompt.Style = Enum.ProximityPromptStyle.Custom
					feedPrompt.Parent = torso
					
					feedPrompt.Triggered:Connect(function(feedingPlayer)
						if feedingPlayer.Name ~= player.Name then return end
						local curStage = petBlock:GetAttribute("Stage") or 2
						if curStage >= 7 then return end
						
						local cost = math.floor(15 * curStage * rarityData.Multiplier)
						local pStats = feedingPlayer:FindFirstChild("leaderstats")
						local pBrainrot = pStats and pStats:FindFirstChild("Brainrot")
						
						if pBrainrot and pBrainrot.Value >= cost then
							pBrainrot.Value = pBrainrot.Value - cost
							
							local g = petBlock:GetAttribute("Growth") or 0
							g = math.clamp(g + 20, 0, 100)
							petBlock:SetAttribute("Growth", g)
							
							local ms = Instance.new("Sound")
							ms.SoundId = "rbxassetid://9114223190"
							ms.Volume = 0.8
							ms.Parent = torso
							ms:Play()
							Debris:AddItem(ms, 2)
						end
					end)
					
					local collectPrompt = Instance.new("ProximityPrompt")
					collectPrompt.Name = "CollectDragonPrompt"
					collectPrompt.ActionText = "Store Pet"
					collectPrompt.ObjectText = rarityName .. " " .. petType
					collectPrompt.KeyboardKeyCode = Enum.KeyCode.F
					collectPrompt.HoldDuration = 1.0
					collectPrompt.MaxActivationDistance = 12
					collectPrompt.RequiresLineOfSight = false
					collectPrompt.Style = Enum.ProximityPromptStyle.Custom
					collectPrompt.Parent = torso
					
					collectPrompt.Triggered:Connect(function(collectPlayer)
						if collectPlayer.Name ~= player.Name then return end
						local curStage = petBlock:GetAttribute("Stage") or 2
						local curGrowth = petBlock:GetAttribute("Growth") or 0
						local curMutation = petBlock:GetAttribute("Mutation") or "None"
						local curScale = petBlock:GetAttribute("CurrentScale") or targetScale
						local curPetType = petBlock:GetAttribute("PetType") or "Tiny Dragon"
						
						giveTinyDragonTool(collectPlayer, rarityName, curStage, curGrowth, curMutation, curScale, curPetType)
						
						if petBlock and petBlock.Parent then
							petBlock:Destroy()
						end
						plot:SetAttribute("Planted", false)
						refreshPlotState(plot, collectPlayer)
					end)
					
					local s = Instance.new("Sound")
					s.SoundId = "rbxassetid://9120619176"
					s.Volume = 0.5
					s.Parent = torso
					s:Play()
					Debris:AddItem(s, 2)
					
					placePrompt.Enabled = true
				else
					placePrompt.Enabled = true
				end
			end)
		end
		
		-- ============================================
		-- UPGRADE REQUEST
		-- ============================================
		upgradeRequest.OnServerEvent:Connect(function(player, upgradeType)
			local leaderstats = player:FindFirstChild("leaderstats")
			if not leaderstats then return end
			local brainrot = leaderstats:FindFirstChild("Brainrot")
			if not brainrot then return end
			
			if upgradeType == "Speed" then
				if player:GetAttribute("GrowthSpeedUpgrade") then return end
				if brainrot.Value >= 100 then
					brainrot.Value = brainrot.Value - 100
					player:SetAttribute("GrowthSpeedUpgrade", true)
				end
			elseif upgradeType == "Rewards" then
				if player:GetAttribute("DoubleRewardsUpgrade") then return end
				if brainrot.Value >= 200 then
					brainrot.Value = brainrot.Value - 200
					player:SetAttribute("DoubleRewardsUpgrade", true)
				end
			end
		end)
		
		-- ============================================
		-- HATCH REQUEST (GROWING PROCESS)
		-- ============================================
		hatchRequest.OnServerEvent:Connect(function(player, targetEggOrPlotName)
			
			local plantedEgg = nil
			if typeof(targetEggOrPlotName) == "Instance" and targetEggOrPlotName:IsDescendantOf(gardenArea) then
				plantedEgg = targetEggOrPlotName
			elseif typeof(targetEggOrPlotName) == "string" then
				local plot = gardenArea:FindFirstChild(targetEggOrPlotName)
				if plot then
					plantedEgg = plot:FindFirstChild("PlantedEgg")
				end
			end
			
			-- Fallback: find any planted egg that is not growing and belongs to this grower
			if not plantedEgg then
				for _, plot in ipairs(gardenArea:GetChildren()) do
					for _, child in ipairs(plot:GetChildren()) do
						if child.Name == "PlantedEgg" and child:GetAttribute("Planted") and not child:GetAttribute("Growing") and child:GetAttribute("CurrentGrower") == player.Name then
							plantedEgg = child
							break
						end
					end
					if plantedEgg then break end
				end
			end
			
			if not plantedEgg or not plantedEgg.Parent then
				warn("[Server] No valid egg found for grower: " .. tostring(player.Name))
				return
			end
			
			local plot = plantedEgg.Parent
			plantedEgg:SetAttribute("Growing", true)
			
			-- Disable interaction prompts on the specific plantedEgg
			local pickupPrompt = plantedEgg:FindFirstChild("EggPickupPrompt")
			if pickupPrompt then pickupPrompt.Enabled = false end
			local hatchPrompt = plantedEgg:FindFirstChild("EggHatchPrompt")
			if hatchPrompt then hatchPrompt.Enabled = false end
			
			-- Create 3D Billboard countdown timer above the growing seed
			local billboard = Instance.new("BillboardGui")
			billboard.Name = "HatchTimerBillboard"
			billboard.Size = UDim2.new(0, 150, 0, 50)
			billboard.StudsOffset = Vector3.new(0, (plantedEgg.PrimaryPart.Size.Y / 2) + 0.8, 0)
			billboard.Adornee = plantedEgg
			billboard.AlwaysOnTop = true
			
			local timerText = Instance.new("TextLabel")
			timerText.Size = UDim2.new(1, 0, 1, 0)
			timerText.BackgroundTransparency = 1
			timerText.Text = "🌱 10.0s"
			timerText.TextColor3 = Color3.fromRGB(124, 252, 0)
			timerText.TextSize = 22
			timerText.Font = Enum.Font.GothamBold
			timerText.Parent = billboard
			
			local uiStroke = Instance.new("UIStroke")
			uiStroke.Color = Color3.fromRGB(0, 0, 0)
			uiStroke.Thickness = 2
			uiStroke.Parent = timerText
			
			billboard.Parent = plantedEgg
			
			-- Growing timeline (dynamic speed based on speed upgrade)
			task.spawn(function()
				local plantedPos = plantedEgg:GetAttribute("PlantedPos") or (plot.Position + Vector3.new(0, 0.2, 0))
				local totalDuration = player:GetAttribute("GrowthSpeedUpgrade") and 5.0 or 10.0
				local timeLeft = totalDuration
				local tickCounter = 0
				
				local startScale = 0.2
				local targetScale = 1.0
				local startHeight = 0.2
				local targetHeight = 1.2
				
				local previousScale = 0.2
				
				while timeLeft > 0 do
					timerText.Text = string.format("🌱 %.1fs", timeLeft)
					task.wait(0.1)
					timeLeft = timeLeft - 0.1
					if timeLeft < 0 then timeLeft = 0 end
					
					-- Growth scaling logic
					local progress = (totalDuration - timeLeft) / totalDuration
					local currentScale = startScale + (targetScale - startScale) * progress
					local currentHeight = startHeight + (targetHeight - startHeight) * progress
					
					if plantedEgg and plantedEgg.Parent then
						local scaleRatio = currentScale / previousScale
						scaleModel(plantedEgg, scaleRatio)
						previousScale = currentScale
						
						plantedEgg:PivotTo(CFrame.new(plantedPos.X, plot.Position.Y + currentHeight, plantedPos.Z))
						
						-- Update billboard offset to remain exactly on top of the seed
						billboard.StudsOffset = Vector3.new(0, (plantedEgg.PrimaryPart.Size.Y / 2) + 0.8, 0)
					end
					
					-- Rustle/Growth sound every 1s
					tickCounter = tickCounter + 0.1
					if tickCounter >= 1.0 then
						tickCounter = 0
						if plantedEgg and plantedEgg.Parent then
							local rustleSound = Instance.new("Sound")
							rustleSound.SoundId = "rbxassetid://9114223190"
							rustleSound.Volume = 0.4
							rustleSound.Parent = plantedEgg
							rustleSound:Play()
							Debris:AddItem(rustleSound, 1)
						end
					end
				end
				
				billboard:Destroy()
				
				-- GROW COMPLETE: FLOATS ABOVE THE PLOT & WAITS FOR F TRIGGER
				if plantedEgg and plantedEgg.Parent then
					-- Move egg to float 2.2 studs above the plot
					local floatCFrame = CFrame.new(plantedPos.X, plot.Position.Y + 2.2, plantedPos.Z)
					local scaleRatio = 1.0 / previousScale
					scaleModel(plantedEgg, scaleRatio)
					previousScale = 1.0
					plantedEgg:PivotTo(floatCFrame)
					
					plantedEgg:SetAttribute("Growing", false)
					plantedEgg:SetAttribute("Grown", true)
					
					-- Destroy E pickup prompt on the egg when grown so only hatch F prompt shows
					local pPrompt = plantedEgg:FindFirstChild("EggPickupPrompt")
					if pPrompt then pPrompt:Destroy() end
					
					-- Create custom ProximityPrompt on the egg to HATCH it
					local hatchInteractPrompt = Instance.new("ProximityPrompt")
					hatchInteractPrompt.Name = "EggHatchInteractPrompt"
					hatchInteractPrompt.ActionText = "Hatch Egg"
					hatchInteractPrompt.ObjectText = "Dragon Egg"
					hatchInteractPrompt.KeyboardKeyCode = Enum.KeyCode.F
					hatchInteractPrompt.HoldDuration = 1.0
					hatchInteractPrompt.MaxActivationDistance = 10
					hatchInteractPrompt.RequiresLineOfSight = false
					hatchInteractPrompt.Style = Enum.ProximityPromptStyle.Custom
					hatchInteractPrompt.Parent = plantedEgg.PrimaryPart or plantedEgg
					
					-- Setup hatch behavior
					hatchInteractPrompt.Triggered:Connect(function(hatchPlayer)
						-- Disable prompts immediately to prevent double trigger
						hatchInteractPrompt.Enabled = false
						
						local rarityName = plantedEgg:GetAttribute("Rarity") or "Common"
						plantedEgg:SetAttribute("Grown", false)
								
								-- 1. Shake animation on the server & apply cracked texture
								local shakeTime = 1.5
								local elapsed = 0
								
								-- Visual Crack: Change all decals to cracked texture immediately when shaking starts
								for _, child in ipairs(plantedEgg:GetDescendants()) do
									if child:IsA("Decal") then
										child.Texture = "http://www.roblox.com/asset/?id=1698416198"
									end
								end
								
								-- Play crack sound on startup of shake
								local crackSound = Instance.new("Sound")
								crackSound.SoundId = "rbxassetid://9084196726"
								crackSound.Volume = 0.8
								crackSound.Parent = plantedEgg.PrimaryPart or plantedEgg
								crackSound:Play()
								
								while elapsed < shakeTime do
									local randX = (math.random() - 0.5) * 0.15
									local randY = (math.random() - 0.5) * 0.15
									local randZ = (math.random() - 0.5) * 0.15
									local randAngle = (math.random() - 0.5) * 10
									
									if plantedEgg and plantedEgg.Parent then
										plantedEgg:PivotTo(floatCFrame * CFrame.new(randX, randY, randZ) * CFrame.Angles(0, 0, math.rad(randAngle)))
									else
										break
									end
									task.wait(0.05)
									elapsed = elapsed + 0.05
								end
								
								-- 2. Egg Opens (Halves split apart) & Hatch!
								if plantedEgg and plantedEgg.Parent then
									local hatchPos = plantedEgg.PrimaryPart and plantedEgg.PrimaryPart.Position or plantedEgg:GetPivot().Position
									
									-- Clone two halves of the shell before destroying the original
									local leftHalf = plantedEgg:Clone()
									leftHalf.Name = "LeftShellHalf"
									for _, child in ipairs(leftHalf:GetDescendants()) do
										if child:IsA("ProximityPrompt") then child:Destroy() end
									end
									leftHalf.Parent = workspace
									
									local rightHalf = plantedEgg:Clone()
									rightHalf.Name = "RightShellHalf"
									for _, child in ipairs(rightHalf:GetDescendants()) do
										if child:IsA("ProximityPrompt") then child:Destroy() end
									end
									rightHalf.Parent = workspace
									
									-- Initial positions slightly offset
									local startLeftCFrame = floatCFrame * CFrame.new(-0.375, 0, 0)
									local startRightCFrame = floatCFrame * CFrame.new(0.375, 0, 0)
									leftHalf:PivotTo(startLeftCFrame)
									rightHalf:PivotTo(startRightCFrame)
									
									-- Destroy original egg
									plantedEgg:Destroy()
									
									-- Animate shell halves splitting open, falling, and fading away
									task.spawn(function()
										local animDuration = 1.0
										local elapsedAnim = 0
										while elapsedAnim < animDuration do
											local t = elapsedAnim / animDuration
											local leftOffset = Vector3.new(-1.5 * t, -1.0 * t, 0)
											local rightOffset = Vector3.new(1.5 * t, -1.0 * t, 0)
											local leftRot = CFrame.Angles(0, 0, math.rad(45 * t))
											local rightRot = CFrame.Angles(0, 0, math.rad(-45 * t))
											
											if leftHalf and leftHalf.Parent then
												leftHalf:PivotTo(startLeftCFrame * CFrame.new(leftOffset) * leftRot)
												for _, part in ipairs(leftHalf:GetDescendants()) do
													if part:IsA("BasePart") then
														part.Transparency = t
													elseif part:IsA("Decal") then
														part.Transparency = t
													end
												end
											end
											
											if rightHalf and rightHalf.Parent then
												rightHalf:PivotTo(startRightCFrame * CFrame.new(rightOffset) * rightRot)
												for _, part in ipairs(rightHalf:GetDescendants()) do
													if part:IsA("BasePart") then
														part.Transparency = t
													elseif part:IsA("Decal") then
														part.Transparency = t
													end
												end
											end
											
											task.wait(0.03)
											elapsedAnim = elapsedAnim + 0.03
										end
										if leftHalf then leftHalf:Destroy() end
										if rightHalf then rightHalf:Destroy() end
									end)
									
									-- Hatch sound
									local sound = Instance.new("Sound")
									sound.SoundId = "rbxassetid://9084196726"
									sound.Parent = plot
									sound:Play()
									Debris:AddItem(sound, 3)
									
									-- Hatch magic burst particles (leafy green/gold)
									local particlePart = Instance.new("Part")
									particlePart.Size = Vector3.new(1, 1, 1)
									particlePart.Position = hatchPos
									particlePart.Anchored = true
									particlePart.CanCollide = false
									particlePart.Transparency = 1
									particlePart.Parent = workspace
									
									local rarityData = Rarities[rarityName] or Rarities.Common
									
									local particles = Instance.new("ParticleEmitter")
									particles.Texture = rarityData.ParticleTexture
									particles.Color = ColorSequence.new({
										ColorSequenceKeypoint.new(0, rarityData.Color),
										ColorSequenceKeypoint.new(0.5, Color3.fromRGB(255, 255, 255)),
										ColorSequenceKeypoint.new(1, rarityData.Color)
									})
									particles.Size = NumberSequence.new(0.5, 3.0)
									particles.Speed = NumberRange.new(5, 15)
									particles.SpreadAngle = Vector2.new(0, 360)
									particles.Lifetime = NumberRange.new(0.5, 1.5)
									particles.Rate = 200
									particles.Parent = particlePart
									
									particles:Emit(150)
									Debris:AddItem(particlePart, 3)
									
									-- Award Brainrot to the player who did the hatching (scaled by rarity)
									local baseReward = 50 * rarityData.Multiplier
									local reward = hatchPlayer:GetAttribute("DoubleRewardsUpgrade") and (baseReward * 2) or baseReward
									
									local playerParent = hatchPlayer and hatchPlayer.Parent
									if playerParent then
										local stats = hatchPlayer:FindFirstChild("leaderstats")
										if stats then
											local brainrot = stats:FindFirstChild("Brainrot")
											if brainrot then
												brainrot.Value = brainrot.Value + reward
											end
										end
									end
									
									-- Spawn BRAINROT block emerging from center of the opening egg (colored by rarity)
									-- 50/50 chance between Tiny Dragon or Strawberry Elephant
									local hatchRoll = math.random(1, 2)
									local templateName = "TinyDragonTemplate"
									local petType = "Tiny Dragon"
									
									if hatchRoll == 1 then
										-- 50% Tiny Dragon
										templateName = "TinyDragonTemplate"
										petType = "Tiny Dragon"
									else
										-- 50% Strawberry Elephant
										templateName = "StrawberryElephantTemplate"
										petType = "Strawberry Elephant"
									end
									
									-- Override with special rare models if egg rarity matches
									if rarityName == "Meowl" then
										templateName = "MeowlTemplate"
										petType = "Meowl"
									elseif rarityName == "OGToilet" then
										templateName = "OGToiletTemplate"
										petType = "OG Toilet"
									end
									
									local petBlock = ReplicatedStorage:FindFirstChild(templateName):Clone()
									petBlock.Name = "HatchedPetBlock"
									
									local torso = petBlock.PrimaryPart or petBlock:FindFirstChild("Torso")
									torso.Anchored = true
									torso.CanCollide = false
									
									-- Set all parts transparent initially for fade-in
									for _, part in ipairs(petBlock:GetDescendants()) do
										if part:IsA("BasePart") and part.Name ~= "LeftWingJoint" and part.Name ~= "RightWingJoint" then
											part:SetAttribute("OrigTransparency", part.Transparency)
											part.Transparency = 1
										end
									end
									
									local fire = Instance.new("Fire")
									fire.Color = rarityData.Color
									fire.SecondaryColor = Color3.fromRGB(255, 255, 255)
									fire.Size = 0
									fire.Heat = 5
									fire.Parent = torso
									
									-- Parent to plot so the plot owns the pet
									petBlock.Parent = plot
									
									-- Scale down to 0.5 (Baby size)
									scaleModel(petBlock, 0.5)
									
									petBlock:SetAttribute("IsBrainrotPet", true)
									petBlock:SetAttribute("Owner", hatchPlayer.Name)
									petBlock:SetAttribute("Rarity", rarityName)
									petBlock:SetAttribute("Stage", 2)
									petBlock:SetAttribute("Growth", 0)
									petBlock:SetAttribute("Mutation", "None")
									petBlock:SetAttribute("CurrentScale", 0.5)
									petBlock:SetAttribute("PetType", petType)
									
									-- Set initial CFrame
									petBlock:PivotTo(CFrame.new(hatchPos))
									
									animateTinyDragon(petBlock)
									
									-- Add pet name billboard above head
									addPetNameBillboard(petBlock, petType, rarityName)
									
									-- Animate emerging over 1.0 second (to a higher float height)
									task.spawn(function()
										local emergeDuration = 1.0
										local elapsedEmerge = 0
										local baseSpawnPos = Vector3.new(hatchPos.X, plot.Position.Y + 2.0, hatchPos.Z)
										local startPos = hatchPos
										
										while elapsedEmerge < emergeDuration do
											local t = elapsedEmerge / emergeDuration
											if petBlock and petBlock.Parent and torso then
												petBlock:PivotTo(CFrame.new(startPos:Lerp(baseSpawnPos, t)))
												for _, part in ipairs(petBlock:GetDescendants()) do
													if part:IsA("BasePart") and part.Name ~= "LeftWingJoint" and part.Name ~= "RightWingJoint" then
														local origTrans = part:GetAttribute("OrigTransparency") or 0
														part.Transparency = 1 - (1 - origTrans) * t
													end
												end
												fire.Size = 2.0 * t
											end
											task.wait(0.03)
											elapsedEmerge = elapsedEmerge + 0.03
										end
										
										if petBlock and petBlock.Parent and torso then
											petBlock:PivotTo(CFrame.new(baseSpawnPos))
											for _, part in ipairs(petBlock:GetDescendants()) do
												if part:IsA("BasePart") and part.Name ~= "LeftWingJoint" and part.Name ~= "RightWingJoint" then
													local origTrans = part:GetAttribute("OrigTransparency") or 0
													part.Transparency = origTrans
												end
											end
											fire.Size = 2.0
										end
									end)
									
									-- Make Brainrot block float & spin forever
									task.spawn(function()
										local elapsed = 0
										local spinSpeed = 45
										local hoverHeight = 0.4
										local hoverSpeed = 1.5
										local baseSpawnPos = Vector3.new(hatchPos.X, plot.Position.Y + 2.0, hatchPos.Z)
										
										task.wait(1.0)
										
										while petBlock and petBlock.Parent and torso do
											elapsed = elapsed + 0.03
											local rotation = CFrame.Angles(0, math.rad(elapsed * spinSpeed), 0)
											local hoverOffset = math.sin(elapsed * hoverSpeed * 2) * hoverHeight
											petBlock:PivotTo(CFrame.new(baseSpawnPos + Vector3.new(0, hoverOffset, 0)) * rotation)
											task.wait(0.03)
										end
									end)
									
									-- Add ProximityPrompt to feed
									local feedPrompt = Instance.new("ProximityPrompt")
									feedPrompt.Name = "FeedPrompt"
									local feedCost = math.floor(15 * 2 * rarityData.Multiplier)
									feedPrompt.ActionText = "Feed (" .. feedCost .. " 🧠)"
									feedPrompt.ObjectText = "Baby Brainrot (0% grew)"
									feedPrompt.KeyboardKeyCode = Enum.KeyCode.E
									feedPrompt.HoldDuration = 0.3
									feedPrompt.MaxActivationDistance = 10
									feedPrompt.RequiresLineOfSight = false
									feedPrompt.Style = Enum.ProximityPromptStyle.Custom
									feedPrompt.Parent = torso
									
									feedPrompt.Triggered:Connect(function(feedingPlayer)
										if feedingPlayer.Name ~= hatchPlayer.Name then return end
										local stage = petBlock:GetAttribute("Stage") or 2
										if stage >= 7 then return end
										
										local cost = math.floor(15 * stage * rarityData.Multiplier)
										local pStats = feedingPlayer:FindFirstChild("leaderstats")
										local pBrainrot = pStats and pStats:FindFirstChild("Brainrot")
										
										if pBrainrot and pBrainrot.Value >= cost then
											pBrainrot.Value = pBrainrot.Value - cost
											
											local g = petBlock:GetAttribute("Growth") or 0
											g = math.clamp(g + 20, 0, 100)
											petBlock:SetAttribute("Growth", g)
											
											local ms = Instance.new("Sound")
											ms.SoundId = "rbxassetid://9114223190"
											ms.Volume = 0.8
											ms.Parent = torso
											ms:Play()
											Debris:AddItem(ms, 2)
										end
									end)
									
									-- Add ProximityPrompt to collect/pick up the dragon
									local collectPrompt = Instance.new("ProximityPrompt")
									collectPrompt.Name = "CollectDragonPrompt"
									collectPrompt.ActionText = "Store Pet"
									collectPrompt.ObjectText = rarityName .. " " .. petType
									collectPrompt.KeyboardKeyCode = Enum.KeyCode.F
									collectPrompt.HoldDuration = 1.0
									collectPrompt.MaxActivationDistance = 12
									collectPrompt.RequiresLineOfSight = false
									collectPrompt.Style = Enum.ProximityPromptStyle.Custom
									collectPrompt.Parent = torso
									
									collectPrompt.Triggered:Connect(function(collectPlayer)
										if collectPlayer.Name ~= hatchPlayer.Name then return end
										local curStage = petBlock:GetAttribute("Stage") or 2
										local curGrowth = petBlock:GetAttribute("Growth") or 0
										local curMutation = petBlock:GetAttribute("Mutation") or "None"
										local curScale = petBlock:GetAttribute("CurrentScale") or 0.5
										local curPetType = petBlock:GetAttribute("PetType") or "Tiny Dragon"
										
										giveTinyDragonTool(collectPlayer, rarityName, curStage, curGrowth, curMutation, curScale, curPetType)
										if petBlock and petBlock.Parent then
											petBlock:Destroy()
										end
										plot:SetAttribute("Planted", false)
										refreshPlotState(plot, collectPlayer)
									end)
									
									-- Broadcast announcement
									showNotification:FireAllClients(hatchPlayer.Name)
								end
							end)
						end
					end)
		end)
		
		-- Drop Remote Event
		dropRequest.OnServerEvent:Connect(function(player)
			local character = player.Character
			if not character then return end
			
			local eggTool = character:FindFirstChild("DragonEgg")
			if eggTool then
				local rarityName = eggTool:GetAttribute("Rarity") or "Common"
				cleanupCharacterWeldsAndIK(character)
				eggTool:Destroy()
				
				-- Spawn dropped egg at player position
				local rootPart = character:FindFirstChild("HumanoidRootPart")
				local dropPos = rootPart and (rootPart.Position + rootPart.CFrame.LookVector * 3 - Vector3.new(0, 1, 0)) or Vector3.new(0, 2.5, 0)
				
				local droppedEgg = ReplicatedStorage:WaitForChild("DragonEggTemplate"):Clone()
				droppedEgg.Name = "DragonEgg"
				for _, part in ipairs(droppedEgg:GetDescendants()) do
					if part:IsA("BasePart") then
						part.Anchored = true
						part.CanCollide = false
					end
				end
				droppedEgg:PivotTo(CFrame.new(dropPos))
				droppedEgg.Parent = activeEggsFolder
				droppedEgg:SetAttribute("SpawnPos", dropPos)
				droppedEgg:SetAttribute("Rarity", rarityName)
				applyEggRarityVisuals(droppedEgg, rarityName)
				
				local prompt = Instance.new("ProximityPrompt")
				prompt.Name = "EggPickupPrompt"
				prompt.ActionText = "Pick Up"
				prompt.ObjectText = "Dragon Egg"
				prompt.KeyboardKeyCode = Enum.KeyCode.E
				prompt.HoldDuration = 0.5
				prompt.MaxActivationDistance = 10
				prompt.RequiresLineOfSight = false
				prompt.Style = Enum.ProximityPromptStyle.Custom
				prompt.Parent = droppedEgg.PrimaryPart or droppedEgg
				
				-- Bind pickup behavior to the fresh dropped egg
				prompt.Triggered:Connect(function(unplayer)
					local unchar = unplayer.Character
					if not unchar then return end
					if unchar:FindFirstChild("DragonEgg") or unplayer.Backpack:FindFirstChild("DragonEgg") then return end
					
					local rName = droppedEgg:GetAttribute("Rarity") or "Common"
					droppedEgg:Destroy()
					pickUpEgg(unplayer, rName)
				end)
			end
			
			local dragonTool = character:FindFirstChild("TinyDragon")
			if dragonTool then
				local rarityName = dragonTool:GetAttribute("Rarity") or "Common"
				local petType = dragonTool:GetAttribute("PetType") or "Tiny Dragon"
				cleanupCharacterWeldsAndIK(character)
				dragonTool:Destroy()
				
				-- Spawn floating voxel dragon at player position
				local rootPart = character:FindFirstChild("HumanoidRootPart")
				local dropPos = rootPart and (rootPart.Position + rootPart.CFrame.LookVector * 4) or Vector3.new(0, 3.2, 0)
				
				-- Select correct template based on petType
				local templateName = "TinyDragonTemplate"
				if petType == "Strawberry Elephant" then
					templateName = "StrawberryElephantTemplate"
				elseif petType == "Meowl" or rarityName == "Meowl" then
					templateName = "MeowlTemplate"
				elseif petType == "OG Toilet" or rarityName == "OGToilet" then
					templateName = "OGToiletTemplate"
				end
				
				local petBlock = ReplicatedStorage:FindFirstChild(templateName):Clone()
				petBlock.Name = "DroppedDragon"
				
				local torso = petBlock.PrimaryPart or petBlock:FindFirstChild("Torso")
				torso.Anchored = true
				torso.CanCollide = false
				
				petBlock.Parent = workspace
				scaleModel(petBlock, 1.3)
				petBlock:PivotTo(CFrame.new(dropPos))
				
				-- Store pet type attribute
				petBlock:SetAttribute("PetType", petType)
				
				-- Recreate premium VFX
				local rarityData = Rarities[rarityName] or Rarities.Common
				
				local fire = Instance.new("Fire")
				fire.Color = rarityData.Color
				fire.SecondaryColor = Color3.fromRGB(255, 255, 255)
				fire.Size = 3.5
				fire.Heat = 5
				fire.Parent = torso
				
				local mouthFire = Instance.new("Fire")
				mouthFire.Name = "MouthFire"
				mouthFire.Color = rarityData.Color
				mouthFire.SecondaryColor = Color3.fromRGB(255, 255, 255)
				mouthFire.Size = 2.5
				mouthFire.Heat = 4
				mouthFire.Parent = petBlock:FindFirstChild("Snout") or petBlock:FindFirstChild("Head") or torso
				
				local tailFire = Instance.new("Fire")
				tailFire.Name = "TailFire"
				tailFire.Color = rarityData.Color
				tailFire.SecondaryColor = Color3.fromRGB(255, 255, 255)
				tailFire.Size = 2.0
				tailFire.Heat = 3
				tailFire.Parent = petBlock:FindFirstChild("TailSpike") or torso
				
				local createdWingFires = {}
				local wingFXParts = {
					{name = "LBone1", fireSize = 2.2},
					{name = "LBone2", fireSize = 1.8},
					{name = "LBone3", fireSize = 1.4},
					{name = "RBone1", fireSize = 2.2},
					{name = "RBone2", fireSize = 1.8},
					{name = "RBone3", fireSize = 1.4}
				}
				for _, vfxInfo in ipairs(wingFXParts) do
					local bonePart = petBlock:FindFirstChild(vfxInfo.name, true)
					if bonePart then
						local wFire = Instance.new("Fire")
						wFire.Name = vfxInfo.name .. "_Fire"
						wFire.Color = rarityData.Color
						wFire.SecondaryColor = Color3.fromRGB(255, 255, 255)
						wFire.Size = vfxInfo.fireSize
						wFire.Heat = 3
						wFire.Parent = bonePart
						table.insert(createdWingFires, {fire = wFire, targetSize = vfxInfo.fireSize})
						
						local wSparkles = Instance.new("ParticleEmitter")
						wSparkles.Name = vfxInfo.name .. "_Sparkles"
						wSparkles.Texture = "rbxassetid://244222079"
						wSparkles.Color = ColorSequence.new({
							ColorSequenceKeypoint.new(0, Color3.fromRGB(255, 255, 255)),
							ColorSequenceKeypoint.new(0.4, rarityData.Color),
							ColorSequenceKeypoint.new(1, Color3.fromRGB(200, 50, 0))
						})
						wSparkles.Size = NumberSequence.new({
							NumberSequenceKeypoint.new(0, 0),
							NumberSequenceKeypoint.new(0.15, 0.4),
							NumberSequenceKeypoint.new(0.7, 0.2),
							NumberSequenceKeypoint.new(1, 0)
						})
						wSparkles.Lifetime = NumberRange.new(0.5, 0.9)
						wSparkles.Speed = NumberRange.new(1.5, 3.5)
						wSparkles.Drag = 0.8
						wSparkles.Rate = 12
						wSparkles.LightInfluence = 0
						wSparkles.SpreadAngle = Vector2.new(90, 90)
						wSparkles.Parent = bonePart
					end
				end
				
				local sparkles = Instance.new("ParticleEmitter")
				sparkles.Name = "DragonSparkles"
				sparkles.Texture = "rbxassetid://244222079"
				sparkles.Color = ColorSequence.new({
					ColorSequenceKeypoint.new(0, Color3.fromRGB(255, 255, 255)),
					ColorSequenceKeypoint.new(0.5, rarityData.Color),
					ColorSequenceKeypoint.new(1, rarityData.Color)
				})
				sparkles.Size = NumberSequence.new({
					NumberSequenceKeypoint.new(0, 0),
					NumberSequenceKeypoint.new(0.15, 0.45),
					NumberSequenceKeypoint.new(0.6, 0.3),
					NumberSequenceKeypoint.new(1, 0)
				})
				sparkles.Lifetime = NumberRange.new(0.8, 1.4)
				sparkles.Speed = NumberRange.new(2, 5)
				sparkles.Drag = 1.0
				sparkles.SpreadAngle = Vector2.new(180, 180)
				sparkles.Rate = 12
				sparkles.LightInfluence = 0
				sparkles.Parent = torso
				
				animateTinyDragon(petBlock)
				addSecretTag(petBlock)
				
				-- Add pet name billboard above head
				addPetNameBillboard(petBlock, petType, rarityName)
				
				-- Floating/Spinning loop
				task.spawn(function()
					local elapsed = 0
					local spinSpeed = 45
					local hoverHeight = 0.5
					local hoverSpeed = 1.5
					local baseSpawnPos = dropPos
					
					while petBlock and petBlock.Parent and torso do
						elapsed = elapsed + 0.03
						local rotation = CFrame.Angles(0, math.rad(elapsed * spinSpeed), 0)
						local hoverOffset = math.sin(elapsed * hoverSpeed * 2) * hoverHeight
						petBlock:PivotTo(CFrame.new(baseSpawnPos + Vector3.new(0, hoverOffset, 0)) * rotation)
						task.wait(0.03)
					end
				end)
				
				-- Collection prompt
				local collectPrompt = Instance.new("ProximityPrompt")
				collectPrompt.Name = "CollectDragonPrompt"
				collectPrompt.ActionText = "Collect Pet"
				collectPrompt.ObjectText = rarityName .. " " .. petType
				collectPrompt.KeyboardKeyCode = Enum.KeyCode.E
				collectPrompt.HoldDuration = 1.0
				collectPrompt.MaxActivationDistance = 12
				collectPrompt.RequiresLineOfSight = false
				collectPrompt.Style = Enum.ProximityPromptStyle.Custom
				collectPrompt.Parent = torso
				
				collectPrompt.Triggered:Connect(function(collectPlayer)
					local curStage = petBlock:GetAttribute("Stage") or 2
					local curGrowth = petBlock:GetAttribute("Growth") or 0
					local curMutation = petBlock:GetAttribute("Mutation") or "None"
					local curScale = petBlock:GetAttribute("CurrentScale") or 0.5
					local curPetType = petBlock:GetAttribute("PetType") or "Tiny Dragon"
					
					giveTinyDragonTool(collectPlayer, rarityName, curStage, curGrowth, curMutation, curScale, curPetType)
					if petBlock and petBlock.Parent then
						petBlock:Destroy()
					end
				end)
			end
		end)
		
		-- Clean up on player leave
		game.Players.PlayerRemoving:Connect(function(player)
			-- Save player data before they leave
			task.spawn(function()
				savePlayerData(player)
			end)
			
			local character = player.Character
			if character then
				local tool = character:FindFirstChild("DragonEgg")
				if tool then
					cleanupCharacterWeldsAndIK(character)
					tool:Destroy()
				end
			end
		end)
		
		-- Clean up on character death and handle player join initialization
		local function onPlayerAdded(player)
			-- Load saved player data
			task.spawn(function()
				local savedData = loadPlayerData(player)
				if savedData then
					-- Wait for leaderstats to be created by the leaderstats script
					local leaderstats = player:WaitForChild("leaderstats", 30)
					if leaderstats then
						local brainrotValue = leaderstats:WaitForChild("Brainrot", 10)
						local rebirthsValue = leaderstats:WaitForChild("Rebirths", 10)
						
						if brainrotValue then
							brainrotValue.Value = savedData.Brainrot or 0
						end
						if rebirthsValue then
							rebirthsValue.Value = savedData.Rebirths or 0
						end
						
						-- Restore upgrades
						if savedData.DoubleRewardsUpgrade then
							player:SetAttribute("DoubleRewardsUpgrade", true)
						end
						if savedData.AutoHatchUpgrade then
							player:SetAttribute("AutoHatchUpgrade", true)
						end
						
						print("[DataStore] Restored progress for " .. player.Name .. " - Brainrot: " .. (savedData.Brainrot or 0) .. ", Rebirths: " .. (savedData.Rebirths or 0))
					end
				end
			end)
			
			-- Connect death drop
			player.CharacterRemoving:Connect(function()
				local character = player.Character
				if character then
					local tool = character:FindFirstChild("DragonEgg")
					if tool then
						cleanupCharacterWeldsAndIK(character)
						tool:Destroy()
					end
				end
			end)
			
			-- Restoring saved backpack tools
			task.spawn(function()
				local rawTools = player:GetAttribute("SavedToolsData")
				if not rawTools or rawTools == "" then
					player:GetAttributeChangedSignal("SavedToolsData"):Wait()
					rawTools = player:GetAttribute("SavedToolsData")
				end
				
				local success, toolsList = pcall(function()
					return game:GetService("HttpService"):JSONDecode(rawTools)
				end)
				
				if success and toolsList then
					for _, toolData in ipairs(toolsList) do
						if toolData.Type == "Egg" then
							pickUpEgg(player, toolData.Rarity)
						elseif toolData.Type == "Pet" then
							local savedScale = toolData.SavedScale or nil
							giveTinyDragonTool(player, toolData.Rarity, toolData.Stage, toolData.Growth, toolData.Mutation, savedScale)
						end
					end
				end
			end)
			
			-- Process Offline Earnings
			task.spawn(function()
				local rawPlaced = player:GetAttribute("SavedPlacedPetsData")
				local lastLeave = player:GetAttribute("SavedLastLeaveTime")
				
				if not rawPlaced or not lastLeave then
					player:GetAttributeChangedSignal("SavedLastLeaveTime"):Wait()
					rawPlaced = player:GetAttribute("SavedPlacedPetsData")
					lastLeave = player:GetAttribute("SavedLastLeaveTime")
				end
				
				local success, placedPets = pcall(function()
					return game:GetService("HttpService"):JSONDecode(rawPlaced)
				end)
				
				if success and placedPets and lastLeave and lastLeave > 0 then
					local timeOffline = os.time() - lastLeave
					if timeOffline > 5 then
						local totalBPS = 0
						for _, petData in ipairs(placedPets) do
							local stage = petData.Stage or 2
							local rarityName = petData.Rarity or "Common"
							local mutation = petData.Mutation or "None"
							
							local baseBPS = {
								[2] = 1,
								[3] = 4,
								[4] = 12,
								[5] = 30,
								[6] = 80,
								[7] = 250
							}
							local petBPS = baseBPS[stage] or 1
							local rarityData = Rarities[rarityName] or Rarities.Common
							local mutMultiplier = 1
							if mutation == "Golden" then mutMultiplier = 2.0
							elseif mutation == "Rainbow" then mutMultiplier = 3.5
							elseif mutation == "Galaxy" then mutMultiplier = 6.0
							elseif mutation == "Corrupted" then mutMultiplier = 10.0
							elseif mutation == "Toxic" then mutMultiplier = 15.0
							elseif mutation == "Divine" then mutMultiplier = 30.0
							elseif mutation == "Brain-Melted" then mutMultiplier = 100.0
							end
							
							local rebirthVal = player:FindFirstChild("leaderstats") and player.leaderstats:FindFirstChild("Rebirths")
							local rebirthMultiplier = 1 + (rebirthVal and rebirthVal.Value or 0) * 0.5
							
							local finalPetBPS = petBPS * rarityData.Multiplier * mutMultiplier * rebirthMultiplier
							if player:GetAttribute("DoubleRewardsUpgrade") then
								finalPetBPS = finalPetBPS * 2
							end
							totalBPS = totalBPS + math.floor(finalPetBPS)
						end
						
						if totalBPS > 0 then
							local calculationTime = math.min(timeOffline, 43200)
							local earned = math.floor(calculationTime * totalBPS * 0.5)
							
							if earned > 0 then
								local stats = player:WaitForChild("leaderstats", 15)
								local brainrot = stats and stats:WaitForChild("Brainrot", 10)
								if brainrot then
									brainrot.Value = brainrot.Value + earned
									task.wait(2.5)
									showOfflineEarnings:FireClient(player, timeOffline, earned)
								end
							end
						end
					end
				end
			end)
		end
		game.Players.PlayerAdded:Connect(onPlayerAdded)
		for _, p in ipairs(game.Players:GetPlayers()) do
			onPlayerAdded(p)
		end
		
		-- Global Idle Float animation for world and planted seeds
		local floatSpinSpeed = 45
		local floatHoverHeight = 0.3
		local floatHoverSpeed = 1.5
		
		task.spawn(function()
			while true do
				local elapsed = os.clock()
				local rotation = CFrame.Angles(0, math.rad(elapsed * floatSpinSpeed), 0)
				local hoverOffset = math.sin(elapsed * floatHoverSpeed) * floatHoverHeight
				
				-- Animate world eggs
				for _, eggInst in ipairs(activeEggsFolder:GetChildren()) do
					if eggInst:IsA("BasePart") and not eggInst:GetAttribute("IsHeld") then
						local spawnPos = eggInst:GetAttribute("SpawnPos")
						if spawnPos then
							eggInst.CFrame = CFrame.new(spawnPos + Vector3.new(0, hoverOffset, 0)) * rotation
						end
					end
				end
				
				-- Animate fully grown planted eggs (Grown = true)
				for _, plot in ipairs(gardenArea:GetChildren()) do
					for _, child in ipairs(plot:GetChildren()) do
						if child.Name == "PlantedEgg" and child:GetAttribute("Planted") and not child:GetAttribute("Growing") and child:GetAttribute("Grown") then
							local plantedPos = child:GetAttribute("PlantedPos") or (child.Position)
							local basePos = Vector3.new(plantedPos.X, plot.Position.Y + 2.2, plantedPos.Z)
							if child:IsA("Model") then
								child:PivotTo(CFrame.new(basePos + Vector3.new(0, hoverOffset, 0)) * rotation)
							else
								child.CFrame = CFrame.new(basePos + Vector3.new(0, hoverOffset, 0)) * rotation
							end
						end
					end
				end
				
				task.wait()
			end
		end)
		-- ============================================
		-- SERVER PASSIVE EARNINGS, WEATHER & REBIRTHS
		-- ============================================
		local function releaseGardenClaim(player)
			for g = 1, 6 do
				local gardenModel = workspace:FindFirstChild("PremiumGarden") and workspace.PremiumGarden:FindFirstChild("GardenPlot_" .. g)
				if gardenModel and gardenModel:GetAttribute("Owner") == player.Name then
					gardenModel:SetAttribute("Owner", nil)
					local sign = workspace:FindFirstChild("PremiumGarden") and workspace.PremiumGarden:FindFirstChild("ClaimSign_" .. g)
					if sign then
						local board = sign:FindFirstChild("ClaimBoard_" .. g)
						if board then
							local prompt = board:FindFirstChild("ClaimGardenPrompt")
							if prompt then prompt.Enabled = true end
							local bb = board:FindFirstChildWhichIsA("BillboardGui")
							if bb and bb:FindFirstChildWhichIsA("TextLabel") then
								bb.TextLabel.Text = "CLAIM GARDEN " .. g .. "\n(Free)"
							end
						end
					end
					for p = 1, 4 do
						local plotIndex = (g - 1) * 4 + p
						local pl = gardenArea:FindFirstChild("SoilPlot_" .. plotIndex)
						if pl then
							local planted = pl:FindFirstChild("PlantedEgg")
							if planted then planted:Destroy() end
							local pet = pl:FindFirstChild("HatchedPetBlock")
							if pet then pet:Destroy() end
							pl:SetAttribute("Planted", false)
							pl:SetAttribute("Growing", false)
							pl:SetAttribute("Grown", false)
							refreshPlotState(pl, player)
						end
					end
				end
			end
		end
		game.Players.PlayerRemoving:Connect(releaseGardenClaim)
		rebirthRequest.OnServerEvent:Connect(function(player)
			local stats = player:FindFirstChild("leaderstats")
			local brainrot = stats and stats:FindFirstChild("Brainrot")
			local rebirths = stats and stats:FindFirstChild("Rebirths")
			if not brainrot or not rebirths then return end
			
			local currentRebirths = rebirths.Value
			local price = 50000 * math.pow(3, currentRebirths)
			
			if brainrot.Value >= price then
				brainrot.Value = 0
				rebirths.Value = rebirths.Value + 1
				
				-- Reset player's active pets on plots to force them to replant
				for g = 1, 6 do
					local gardenModel = workspace:FindFirstChild("PremiumGarden") and workspace.PremiumGarden:FindFirstChild("GardenPlot_" .. g)
					if gardenModel and gardenModel:GetAttribute("Owner") == player.Name then
						for p = 1, 4 do
							local plotIndex = (g - 1) * 4 + p
							local pl = gardenArea:FindFirstChild("SoilPlot_" .. plotIndex)
							if pl then
								local planted = pl:FindFirstChild("PlantedEgg")
								if planted then planted:Destroy() end
								local pet = pl:FindFirstChild("HatchedPetBlock")
								if pet then pet:Destroy() end
								pl:SetAttribute("Planted", false)
								pl:SetAttribute("Growing", false)
								pl:SetAttribute("Grown", false)
								refreshPlotState(pl, player)
							end
						end
					end
				end
				
				-- Play rebirth sound
				local char = player.Character
				local hrp = char and char:FindFirstChild("HumanoidRootPart")
				if hrp then
					local s = Instance.new("Sound")
					s.SoundId = "rbxassetid://9114227184"
					s.Volume = 1.0
					s.Parent = hrp
					s:Play()
					Debris:AddItem(s, 3)
				end
			end
		end)
		-- ============================================
		-- GLOBAL ORDERED DATA STORE LEADERBOARDS
		-- ============================================
		local DataStoreService = pcall(function() return game:GetService("DataStoreService") end) and game:GetService("DataStoreService") or nil
		local BrainrotLeaderboardStore = DataStoreService and pcall(function() return DataStoreService:GetOrderedDataStore("BrainrotLeaderboard_v2") end) and DataStoreService:GetOrderedDataStore("BrainrotLeaderboard_v2") or nil
		local RebirthsLeaderboardStore = DataStoreService and pcall(function() return DataStoreService:GetOrderedDataStore("RebirthsLeaderboard_v2") end) and DataStoreService:GetOrderedDataStore("RebirthsLeaderboard_v2") or nil
		-- ============================================
		-- PLAYER DATA PERSISTENCE SYSTEM
		-- ============================================
		local PlayerDataStore = DataStoreService and pcall(function() return DataStoreService:GetDataStore("PlayerData_v3") end) and DataStoreService:GetDataStore("PlayerData_v3") or nil
		
		-- Save player data function
		local function savePlayerData(player)
			if not PlayerDataStore then 
				warn("[DataStore] PlayerDataStore not available, cannot save data for " .. player.Name)
				return false 
			end
			
			local success, errorMsg = pcall(function()
				local leaderstats = player:FindFirstChild("leaderstats")
				if not leaderstats then return end
				
				local brainrotValue = leaderstats:FindFirstChild("Brainrot")
				local rebirthsValue = leaderstats:FindFirstChild("Rebirths")
				
				local dataToSave = {
					Brainrot = brainrotValue and brainrotValue.Value or 0,
					Rebirths = rebirthsValue and rebirthsValue.Value or 0,
					DoubleRewardsUpgrade = player:GetAttribute("DoubleRewardsUpgrade") or false,
					AutoHatchUpgrade = player:GetAttribute("AutoHatchUpgrade") or false,
					LastSaveTime = os.time()
				}
				
				PlayerDataStore:SetAsync("Player_" .. player.UserId, dataToSave)
				print("[DataStore] Successfully saved data for " .. player.Name)
			end)
			
			if not success then
				warn("[DataStore] Failed to save data for " .. player.Name .. ": " .. tostring(errorMsg))
			end
			
			return success
		end
		
		-- Load player data function
		local function loadPlayerData(player)
			if not PlayerDataStore then 
				warn("[DataStore] PlayerDataStore not available, cannot load data for " .. player.Name)
				return nil
			end
			
			local success, data = pcall(function()
				return PlayerDataStore:GetAsync("Player_" .. player.UserId)
			end)
			
			if success and data then
				print("[DataStore] Successfully loaded data for " .. player.Name)
				return data
			elseif not success then
				warn("[DataStore] Failed to load data for " .. player.Name .. ": " .. tostring(data))
			else
				print("[DataStore] No saved data found for " .. player.Name .. " (new player)")
			end
			
			return nil
		end
		
		-- Auto-save every 5 minutes
		task.spawn(function()
			while true do
				task.wait(300)
				for _, player in ipairs(game.Players:GetPlayers()) do
					task.spawn(function()
						savePlayerData(player)
					end)
				end
				print("[DataStore] Auto-save completed for all players")
			end
		end)
		
		-- Save all player data when server shuts down
		game:BindToClose(function()
			print("[DataStore] Server shutting down, saving all player data...")
			local saveTasks = {}
			for _, player in ipairs(game.Players:GetPlayers()) do
				table.insert(saveTasks, task.spawn(function()
					savePlayerData(player)
				end))
			end
			-- Wait up to 5 seconds for all saves to complete
			task.wait(5)
			print("[DataStore] Server shutdown save complete")
		end)
		local function buildPhysicalLeaderboard()
			local board = Instance.new("Part")
			board.Name = "GlobalLeaderboardPart"
			board.Size = Vector3.new(16, 11, 0.4)
			board.Position = Vector3.new(0, 5.9, -135)
			board.Color = Color3.fromRGB(15, 15, 20)
			board.Material = Enum.Material.SmoothPlastic
			board.Anchored = true
			board.CanCollide = true
			board.Parent = workspace
			
			local selectBox = Instance.new("SelectionBox")
			selectBox.Color3 = Color3.fromRGB(255, 215, 0)
			selectBox.LineThickness = 0.04
			selectBox.Adornee = board
			selectBox.Parent = board
			
			local postL = Instance.new("Part")
			postL.Name = "BoardPostL"
			postL.Size = Vector3.new(0.6, 5.9, 0.6)
			postL.Position = Vector3.new(-7.5, 2.95, -135)
			postL.Color = Color3.fromRGB(80, 80, 85)
			postL.Material = Enum.Material.Metal
			postL.Anchored = true
			postL.Parent = board
			
			local postR = postL:Clone()
			postR.Name = "BoardPostR"
			postR.Position = Vector3.new(7.5, 2.95, -135)
			postR.Parent = board
			
			local sg = Instance.new("SurfaceGui")
			sg.Name = "LeaderboardSurfaceGui"
			sg.Face = Enum.NormalId.Front
			sg.Adornee = board
			sg.CanvasSize = Vector2.new(800, 550)
			sg.AlwaysOnTop = false
			sg.Parent = board
			
			local canvas = Instance.new("Frame")
			canvas.Size = UDim2.new(1, 0, 1, 0)
			canvas.BackgroundTransparency = 1
			canvas.Parent = sg
			
			-- Left Side: Brainrot Rank Frame
			local bg1 = Instance.new("Frame")
			bg1.Size = UDim2.new(0.5, -20, 1, -40)
			bg1.Position = UDim2.new(0, 15, 0, 20)
			bg1.BackgroundColor3 = Color3.fromRGB(10, 10, 15)
			bg1.BackgroundTransparency = 0.1
			bg1.BorderSizePixel = 0
			bg1.Parent = canvas
			
			local c1 = Instance.new("UICorner")
			c1.CornerRadius = UDim.new(0, 12)
			c1.Parent = bg1
			
			local title1 = Instance.new("TextLabel")
			title1.Size = UDim2.new(1, 0, 0, 50)
			title1.BackgroundTransparency = 1
			title1.Text = "🧠 TOP BRAINROT LIST"
			title1.TextColor3 = Color3.fromRGB(255, 215, 0)
			title1.Font = Enum.Font.GothamBold
			title1.TextSize = 24
			title1.Parent = bg1
			
			local list1 = Instance.new("Frame")
			list1.Name = "ListFrame"
			list1.Size = UDim2.new(1, -30, 1, -70)
			list1.Position = UDim2.new(0, 15, 0, 60)
			list1.BackgroundTransparency = 1
			list1.Parent = bg1
			
			local listLayout1 = Instance.new("UIListLayout")
			listLayout1.FillDirection = Enum.FillDirection.Vertical
			listLayout1.Padding = UDim.new(0, 8)
			listLayout1.Parent = list1
			
			-- Right Side: Rebirths Rank Frame
			local bg2 = bg1:Clone()
			bg2.Position = UDim2.new(0.5, 5, 0, 20)
			bg2.Parent = canvas
			bg2.TextLabel.Text = "⚡ TOP REBIRTHS LIST"
			bg2.TextLabel.TextColor3 = Color3.fromRGB(0, 180, 255)
			
			local list2 = bg2:FindFirstChild("ListFrame")
			
			return list1, list2
		end
		local list1, list2 = buildPhysicalLeaderboard()
		local function updateLeaderboards()
			for _, player in ipairs(game.Players:GetPlayers()) do
				local stats = player:FindFirstChild("leaderstats")
				local brainrot = stats and stats:FindFirstChild("Brainrot")
				local rebirths = stats and stats:FindFirstChild("Rebirths")
				
				if brainrot then
					pcall(function()
						BrainrotLeaderboardStore:SetAsync(tostring(player.UserId), brainrot.Value)
					end)
				end
				if rebirths then
					pcall(function()
						RebirthsLeaderboardStore:SetAsync(tostring(player.UserId), rebirths.Value)
					end)
				end
			end
			
			-- Fetch top 10 Brainrot
			pcall(function()
				local pages = BrainrotLeaderboardStore:GetSortedAsync(false, 10)
				local currentData = pages:GetCurrentPage()
				
				for _, child in ipairs(list1:GetChildren()) do
					if child:IsA("TextLabel") then child:Destroy() end
				end
				
				for rank, entry in ipairs(currentData) do
					local uid = tonumber(entry.key)
					local val = entry.value
					local username = "Player_" .. tostring(uid):sub(1, 4)
					
					local success, name = pcall(function()
						return game.Players:GetNameFromUserIdAsync(uid)
					end)
					if success then username = name end
					
					local item = Instance.new("TextLabel")
					item.Size = UDim2.new(1, 0, 0, 26)
					item.BackgroundTransparency = 1
					item.Text = string.format("#%d  %-16s %s 🧠", rank, username, tostring(val))
					item.TextColor3 = Color3.fromRGB(240, 240, 245)
					item.TextSize = 16
					item.Font = Enum.Font.GothamMedium
					item.TextXAlignment = Enum.TextXAlignment.Left
					item.Parent = list1
				end
			end)
			
			-- Fetch top 10 Rebirths
			pcall(function()
				local pages = RebirthsLeaderboardStore:GetSortedAsync(false, 10)
				local currentData = pages:GetCurrentPage()
				
				for _, child in ipairs(list2:GetChildren()) do
					if child:IsA("TextLabel") then child:Destroy() end
				end
				
				for rank, entry in ipairs(currentData) do
					local uid = tonumber(entry.key)
					local val = entry.value
					local username = "Player_" .. tostring(uid):sub(1, 4)
					
					local success, name = pcall(function()
						return game.Players:GetNameFromUserIdAsync(uid)
					end)
					if success then username = name end
					
					local item = Instance.new("TextLabel")
					item.Size = UDim2.new(1, 0, 0, 26)
					item.BackgroundTransparency = 1
					item.Text = string.format("#%d  %-16s %s ⚡", rank, username, tostring(val))
					item.TextColor3 = Color3.fromRGB(240, 240, 245)
					item.TextSize = 16
					item.Font = Enum.Font.GothamMedium
					item.TextXAlignment = Enum.TextXAlignment.Left
					item.Parent = list2
				end
			end)
		end
		task.spawn(function()
			while true do
				pcall(updateLeaderboards)
				task.wait(60)
			end
		end)
		-- ============================================
		-- SERVER-SIDE TRADING MECHANICS
		-- ============================================
		local ActiveTrades = {}
		-- REMOVED: Trade prompt system - no longer needed
		game.Players.PlayerRemoving:Connect(function(player)
			for id, session in pairs(ActiveTrades) do
				if session.Player1 == player or session.Player2 == player then
					local other = session.Player1 == player and session.Player2 or session.Player1
					pcall(function() tradeAction:FireClient(other, "Cancelled") end)
					ActiveTrades[id] = nil
				end
			end
		end)
		tradeInviteRequest.OnServerEvent:Connect(function(player, action, senderPlayer)
			if action == "Accept" and senderPlayer and senderPlayer.Parent then
				-- Check if either is already in trade
				for id, session in pairs(ActiveTrades) do
					if session.Player1 == player or session.Player2 == player or session.Player1 == senderPlayer or session.Player2 == senderPlayer then
						return
					end
				end
				-- Start trade session
				local tradeId = game:GetService("HttpService"):GenerateGUID(false)
				local session = {
					Id = tradeId,
					Player1 = senderPlayer,
					Player2 = player,
					P1Offers = {},
					P2Offers = {},
					P1Balance = 0,
					P2Balance = 0,
					P1Locked = false,
					P2Locked = false,
					P1Accepted = false,
					P2Accepted = false,
				}
				ActiveTrades[tradeId] = session
				-- Notify both clients
				tradeAction:FireClient(senderPlayer, "Start", tradeId, player)
				tradeAction:FireClient(player, "Start", tradeId, senderPlayer)
			elseif action == "Decline" and senderPlayer and senderPlayer.Parent then
				tradeAction:FireClient(senderPlayer, "Declined", player)
			end
		end)
		tradeAction.OnServerEvent:Connect(function(player, action, tradeId, arg1, arg2)
			local session = ActiveTrades[tradeId]
			if not session then return end
			local isP1 = (player == session.Player1)
			local otherPlayer = isP1 and session.Player2 or session.Player1
			if player ~= session.Player1 and player ~= session.Player2 then return end
			if action == "OfferItem" then
				local tool = arg1
				if tool and (tool.Parent == player.Backpack or tool.Parent == player.Character) then
					local offers = isP1 and session.P1Offers or session.P2Offers
					local alreadyOffered = false
					for _, t in ipairs(offers) do
						if t == tool then alreadyOffered = true break end
					end
					if not alreadyOffered then
						table.insert(offers, tool)
						session.P1Locked = false
						session.P2Locked = false
						session.P1Accepted = false
						session.P2Accepted = false
						
						tradeAction:FireClient(session.Player1, "Update", session)
						tradeAction:FireClient(session.Player2, "Update", session)
					end
				end
			elseif action == "RemoveItem" then
				local tool = arg1
				local offers = isP1 and session.P1Offers or session.P2Offers
				for idx, t in ipairs(offers) do
					if t == tool then
						table.remove(offers, idx)
						session.P1Locked = false
						session.P2Locked = false
						session.P1Accepted = false
						session.P2Accepted = false
						tradeAction:FireClient(session.Player1, "Update", session)
						tradeAction:FireClient(session.Player2, "Update", session)
						break
					end
				end
			elseif action == "OfferBrainrot" then
				local amount = tonumber(arg1) or 0
				if amount >= 0 then
					local leaderstats = player:FindFirstChild("leaderstats")
					local brainrot = leaderstats and leaderstats:FindFirstChild("Brainrot")
					if brainrot and brainrot.Value >= amount then
						if isP1 then
							session.P1Balance = amount
						else
							session.P2Balance = amount
						end
						session.P1Locked = false
						session.P2Locked = false
						session.P1Accepted = false
						session.P2Accepted = false
						tradeAction:FireClient(session.Player1, "Update", session)
						tradeAction:FireClient(session.Player2, "Update", session)
					end
				end
			elseif action == "Lock" then
				if isP1 then
					session.P1Locked = true
				else
					session.P2Locked = true
				end
				tradeAction:FireClient(session.Player1, "Update", session)
				tradeAction:FireClient(session.Player2, "Update", session)
			elseif action == "Unlock" then
				if isP1 then
					session.P1Locked = false
					session.P1Accepted = false
				else
					session.P2Locked = false
					session.P2Accepted = false
				end
				tradeAction:FireClient(session.Player1, "Update", session)
				tradeAction:FireClient(session.Player2, "Update", session)
			elseif action == "Accept" then
				if not session.P1Locked or not session.P2Locked then return end
				if isP1 then
					session.P1Accepted = true
				else
					session.P2Accepted = true
				end
				
				if session.P1Accepted and session.P2Accepted then
					local p1Stats = session.Player1:FindFirstChild("leaderstats")
					local p1Br = p1Stats and p1Stats:FindFirstChild("Brainrot")
					local p2Stats = session.Player2:FindFirstChild("leaderstats")
					local p2Br = p2Stats and p2Stats:FindFirstChild("Brainrot")
					
					if not p1Br or not p2Br then return end
					if p1Br.Value < session.P1Balance or p2Br.Value < session.P2Balance then
						tradeAction:FireClient(session.Player1, "Failed", "Balance changed")
						tradeAction:FireClient(session.Player2, "Failed", "Balance changed")
						ActiveTrades[tradeId] = nil
						return
					end
					
					for _, tool in ipairs(session.P1Offers) do
						if tool.Parent ~= session.Player1.Backpack and tool.Parent ~= session.Player1.Character then
							tradeAction:FireClient(session.Player1, "Failed", "Item lost")
							tradeAction:FireClient(session.Player2, "Failed", "Item lost")
							ActiveTrades[tradeId] = nil
							return
						end
					end
					for _, tool in ipairs(session.P2Offers) do
						if tool.Parent ~= session.Player2.Backpack and tool.Parent ~= session.Player2.Character then
							tradeAction:FireClient(session.Player1, "Failed", "Item lost")
							tradeAction:FireClient(session.Player2, "Failed", "Item lost")
							ActiveTrades[tradeId] = nil
							return
						end
					end
					
					p1Br.Value = p1Br.Value - session.P1Balance + session.P2Balance
					p2Br.Value = p2Br.Value - session.P2Balance + session.P1Balance
					
					for _, tool in ipairs(session.P1Offers) do
						tool.Parent = session.Player2.Backpack
					end
					for _, tool in ipairs(session.P2Offers) do
						tool.Parent = session.Player1.Backpack
					end
					
					tradeAction:FireClient(session.Player1, "Completed")
					tradeAction:FireClient(session.Player2, "Completed")
					ActiveTrades[tradeId] = nil
				else
					tradeAction:FireClient(session.Player1, "Update", session)
					tradeAction:FireClient(session.Player2, "Update", session)
				end
			elseif action == "Cancel" then
				tradeAction:FireClient(session.Player1, "Cancelled")
				tradeAction:FireClient(session.Player2, "Cancelled")
				ActiveTrades[tradeId] = nil
			end
		end)
		-- ============================================
		-- GLOBAL LIMITED-TIME EVENTS LOOP
		-- ============================================
		task.spawn(function()
			local events = {"Clear Skies", "Double Money Boost", "Lucky Mutation Boost"}
			while true do
				local nextEvent = events[math.random(1, #events)]
				workspace:SetAttribute("ActiveEvent", nextEvent)
				globalEventChanged:FireAllClients(nextEvent)
				task.wait(600)
			end
		end)
		task.spawn(function()
			local weathers = {"Sunny", "Storm", "MeteorShower", "BloodMoon", "RainbowRain", "CosmicEvent"}
			while true do
				task.wait(120)
				
				local rand = math.random(1, 100)
				local selectedWeather = "Sunny"
				
				if rand <= 50 then
					selectedWeather = "Sunny"
				elseif rand <= 65 then
					selectedWeather = "Storm"
				elseif rand <= 77 then
					selectedWeather = "MeteorShower"
				elseif rand <= 87 then
					selectedWeather = "BloodMoon"
				elseif rand <= 95 then
					selectedWeather = "RainbowRain"
				else
					selectedWeather = "CosmicEvent"
				end
				
				workspace:SetAttribute("ActiveWeather", selectedWeather)
				weatherChanged:FireAllClients(selectedWeather)
			end
		end)
		task.spawn(function()
			while true do
				task.wait(1.0)
				
				local growthSpeedMultiplier = 1
				local bpsWeatherMultiplier = 1
				
				local activeWeather = workspace:GetAttribute("ActiveWeather") or "Sunny"
				if activeWeather == "Storm" then
					growthSpeedMultiplier = 5
					bpsWeatherMultiplier = 5
				elseif activeWeather == "BloodMoon" then
					bpsWeatherMultiplier = 2
				end
				
				-- Find ALL pets across all plots (multiple pets per plot supported)
				for _, plot in ipairs(gardenArea:GetChildren()) do
					-- Get ALL children named "HatchedPetBlock" (not just first one)
					for _, child in ipairs(plot:GetChildren()) do
						if child.Name == "HatchedPetBlock" then
							local pet = child
							local ownerName = pet:GetAttribute("Owner")
							local owner = ownerName and game.Players:FindFirstChild(ownerName)
							if owner then
								local stage = pet:GetAttribute("Stage") or 2
								local growth = pet:GetAttribute("Growth") or 0
								local rarityName = pet:GetAttribute("Rarity") or "Common"
								local rarityData = Rarities[rarityName] or Rarities.Common
								local mutation = pet:GetAttribute("Mutation") or "None"
								
								-- Passive Growth increment
								if stage < 7 then
									growth = growth + (2 * growthSpeedMultiplier)
									if growth >= 100 then
										stage = stage + 1
										growth = 0
									pet:SetAttribute("Stage", stage)
									pet:SetAttribute("Growth", 0)
									
									local scales = {0.5, 0.8, 1.1, 1.4, 1.7, 2.1}
									local targetScale = scales[stage - 1] or 2.1
									local currentScale = pet:GetAttribute("CurrentScale") or 0.5
									local scaleRatio = targetScale / currentScale
									scaleModel(pet, scaleRatio)
									pet:SetAttribute("CurrentScale", targetScale)
									
									local s = Instance.new("Sound")
									s.SoundId = "rbxassetid://9120619176"
									s.Volume = 0.6
									s.Parent = pet.PrimaryPart or pet:FindFirstChild("Torso") or pet
									s:Play()
									Debris:AddItem(s, 2)
									
									if stage == 7 then
										triggerMutation(pet, owner)
									end
								else
									pet:SetAttribute("Growth", growth)
								end
							end
							
							-- Update ProximityPrompt text
							local feedPrompt = pet:FindFirstChild("FeedPrompt", true)
							if feedPrompt then
								local stageNames = {
									[2] = "Baby Brainrot",
									[3] = "Small Brainrot",
									[4] = "Teen Brainrot",
									[5] = "Adult Brainrot",
									[6] = "Giant Brainrot",
									[7] = "Mutated Brainrot"
								}
								local name = stageNames[stage] or "Brainrot"
								local cost = math.floor(15 * stage * rarityData.Multiplier)
								if stage < 7 then
									feedPrompt.ObjectText = name .. " (" .. math.floor(growth) .. "% grew)"
									feedPrompt.ActionText = "Feed (" .. cost .. " 🧠)"
									feedPrompt.Enabled = true
								else
									feedPrompt.ObjectText = name .. " (" .. mutation .. ")"
									feedPrompt.ActionText = "Max Stage"
									feedPrompt.Enabled = false
								end
							end
							
							-- Passive money (BPS) generation
							local baseBPS = {
								[2] = 1,
								[3] = 4,
								[4] = 12,
								[5] = 30,
								[6] = 80,
								[7] = 250
							}
							local petBPS = baseBPS[stage] or 1
							
							local mutMultiplier = 1
							if mutation == "Golden" then mutMultiplier = 2.0
							elseif mutation == "Rainbow" then mutMultiplier = 3.5
							elseif mutation == "Galaxy" then mutMultiplier = 6.0
							elseif mutation == "Corrupted" then mutMultiplier = 10.0
							elseif mutation == "Toxic" then mutMultiplier = 15.0
							elseif mutation == "Divine" then mutMultiplier = 30.0
							elseif mutation == "Brain-Melted" then mutMultiplier = 100.0
							end
							
							local rebirthVal = owner.leaderstats:FindFirstChild("Rebirths")
							local rebirthMultiplier = 1 + (rebirthVal and rebirthVal.Value or 0) * 0.5
							
							local finalBPS = petBPS * rarityData.Multiplier * mutMultiplier * rebirthMultiplier * bpsWeatherMultiplier
							if owner:GetAttribute("DoubleRewardsUpgrade") then
								finalBPS = finalBPS * 2
							end
							local activeEvent = workspace:GetAttribute("ActiveEvent") or "Clear Skies"
							if activeEvent == "Double Money Boost" then
								finalBPS = finalBPS * 2
							end
							
							finalBPS = math.floor(finalBPS)
							
							local stats = owner:FindFirstChild("leaderstats")
							local brainrot = stats and stats:FindFirstChild("Brainrot")
							if brainrot then
								brainrot.Value = brainrot.Value + finalBPS
							end
							
							local head = pet:FindFirstChild("Head") or pet.PrimaryPart or pet:FindFirstChild("Torso") or pet
							if head then
								spawnFloatingMoney(head, finalBPS)
							end
						end
					end
				end
				end
			end
		end)