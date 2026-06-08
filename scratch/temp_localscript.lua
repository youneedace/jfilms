-- EggCarryController: Two-handed egg carry + E key drop + Custom Proximity Prompt UI
local RunService = game:GetService("RunService")
local UIS = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ProximityPromptService = game:GetService("ProximityPromptService")
local TweenService = game:GetService("TweenService")

local player = game.Players.LocalPlayer
local character = player.Character or player.CharacterAdded:Wait()
local playerGui = player:WaitForChild("PlayerGui")

print("[Client] EggCarryController starting execution...")

local carrying = false
local inputConn = nil
local stoppedTracks = {}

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

-- ============================================
-- CUSTOM PROXIMITY PROMPT UI (E and F Keys)
-- ============================================
local activePrompts = {}

-- Clean up any leftover custom prompt BillboardGuis in PlayerGui
for _, child in ipairs(playerGui:GetChildren()) do
	if child.Name:find("CustomPrompt_") then
		print("[Client] Destroying leftover prompt UI: " .. child.Name)
		child:Destroy()
	end
end

local visiblePrompts = {}
local activeUIs = {}

-- Helper to create a single prompt frame
local function createSinglePromptFrame(prompt, parentFrame, width, connectionsTable)
	-- Make container a TextButton to support mouse clicks and mobile taps
	local container = Instance.new("TextButton")
	container.Size = UDim2.new(1, 0, 1, 0)
	container.BackgroundTransparency = 1
	container.Text = ""
	container.Parent = parentFrame
	
	local keyBadge = Instance.new("Frame")
	keyBadge.Size = UDim2.new(0, 32, 0, 32)
	keyBadge.Position = UDim2.new(0, 10, 0.5, -16)
	keyBadge.BackgroundColor3 = Color3.fromRGB(35, 35, 40)
	keyBadge.BorderSizePixel = 0
	keyBadge.Parent = container
	
	local keyCorner = Instance.new("UICorner")
	keyCorner.CornerRadius = UDim.new(0, 6)
	keyCorner.Parent = keyBadge
	
	local keyStroke = Instance.new("UIStroke")
	keyStroke.Thickness = 1
	keyStroke.Color = Color3.fromRGB(200, 200, 200)
	keyStroke.Parent = keyBadge
	
	local keyText = Instance.new("TextLabel")
	keyText.Size = UDim2.new(1, 0, 1, 0)
	keyText.BackgroundTransparency = 1
	keyText.Text = prompt.KeyboardKeyCode.Name
	keyText.TextColor3 = Color3.fromRGB(255, 255, 255)
	keyText.TextSize = 16
	keyText.Font = Enum.Font.GothamBold
	keyText.Parent = keyBadge
	
	local labelsFrame = Instance.new("Frame")
	labelsFrame.Size = UDim2.new(1, -52, 1, 0)
	labelsFrame.Position = UDim2.new(0, 48, 0, 0)
	labelsFrame.BackgroundTransparency = 1
	labelsFrame.Parent = container
	
	local actionLabel = Instance.new("TextLabel")
	actionLabel.Size = UDim2.new(1, 0, 0, 18)
	actionLabel.Position = UDim2.new(0, 0, 0, 6)
	actionLabel.BackgroundTransparency = 1
	
	local actText = prompt.ActionText
	local bp = player:FindFirstChild("Backpack")
	local char = player.Character
	if prompt.Name == "EggPlacePrompt" and ((char and char:FindFirstChild("TinyDragon")) or (bp and bp:FindFirstChild("TinyDragon"))) then
		actText = "Place Dragon"
	end
	actionLabel.Text = actText
	actionLabel.TextColor3 = Color3.fromRGB(255, 255, 255)
	actionLabel.TextSize = 12
	actionLabel.Font = Enum.Font.GothamBold
	actionLabel.TextXAlignment = Enum.TextXAlignment.Left
	actionLabel.Parent = labelsFrame
	
	local objectLabel = Instance.new("TextLabel")
	objectLabel.Size = UDim2.new(1, 0, 0, 14)
	objectLabel.Position = UDim2.new(0, 0, 0, 24)
	objectLabel.BackgroundTransparency = 1
	objectLabel.Text = prompt.ObjectText
	objectLabel.TextColor3 = Color3.fromRGB(180, 180, 180)
	objectLabel.TextSize = 9
	objectLabel.Font = Enum.Font.Gotham
	objectLabel.TextXAlignment = Enum.TextXAlignment.Left
	objectLabel.Parent = labelsFrame
	
	local progressBackground = Instance.new("Frame")
	progressBackground.Size = UDim2.new(1, -20, 0, 3)
	progressBackground.Position = UDim2.new(0, 10, 1, -6)
	progressBackground.BackgroundColor3 = Color3.fromRGB(40, 40, 45)
	progressBackground.BorderSizePixel = 0
	progressBackground.Parent = container
	
	local progressCorner = Instance.new("UICorner")
	progressCorner.CornerRadius = UDim.new(0, 2)
	progressCorner.Parent = progressBackground
	
	local progressBar = Instance.new("Frame")
	progressBar.Size = UDim2.new(0, 0, 1, 0)
	if prompt.Name == "EggHatchPrompt" or prompt.Name == "EggHatchInteractPrompt" then
		progressBar.BackgroundColor3 = Color3.fromRGB(255, 140, 0)
	else
		progressBar.BackgroundColor3 = Color3.fromRGB(255, 215, 0)
	end
	progressBar.BorderSizePixel = 0
	progressBar.Parent = progressBackground
	
	local barCorner = Instance.new("UICorner")
	barCorner.CornerRadius = UDim.new(0, 2)
	barCorner.Parent = progressBar
	
	local activeTween = nil
	local holdStartConn = prompt.PromptButtonHoldBegan:Connect(function()
		progressBar.Size = UDim2.new(0, 0, 1, 0)
		if activeTween then activeTween:Cancel() end
		activeTween = TweenService:Create(progressBar, TweenInfo.new(prompt.HoldDuration, Enum.EasingStyle.Linear), {
			Size = UDim2.new(1, 0, 1, 0)
		})
		activeTween:Play()
	end)
	
	local holdEndConn = prompt.PromptButtonHoldEnded:Connect(function()
		if activeTween then
			activeTween:Cancel()
			activeTween = nil
		end
		progressBar.Size = UDim2.new(0, 0, 1, 0)
	end)
	
	-- Forward keyboard key presses directly to the custom ProximityPrompt
	local inputBeganConn = UIS.InputBegan:Connect(function(input, gameProcessed)
		if gameProcessed then return end
		if input.KeyCode == prompt.KeyboardKeyCode then
			local inputType = Enum.ProximityPromptInputType.Keyboard
			if input.UserInputType == Enum.UserInputType.Gamepad1 then
				inputType = Enum.ProximityPromptInputType.Gamepad
			end
			prompt:InputBegan(inputType)
		end
	end)
	
	local inputEndedConn = UIS.InputEnded:Connect(function(input, gameProcessed)
		if input.KeyCode == prompt.KeyboardKeyCode then
			local inputType = Enum.ProximityPromptInputType.Keyboard
			if input.UserInputType == Enum.UserInputType.Gamepad1 then
				inputType = Enum.ProximityPromptInputType.Gamepad
			end
			prompt:InputEnded(inputType)
		end
	end)
	
	-- Forward mouse click/screen touch interactions on the custom prompt button
	local clickBeganConn = container.InputBegan:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
			local inputType = Enum.ProximityPromptInputType.Touch
			if input.UserInputType == Enum.UserInputType.MouseButton1 then
				inputType = Enum.ProximityPromptInputType.Mouse
			end
			prompt:InputBegan(inputType)
		end
	end)
	
	local clickEndedConn = container.InputEnded:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
			local inputType = Enum.ProximityPromptInputType.Touch
			if input.UserInputType == Enum.UserInputType.MouseButton1 then
				inputType = Enum.ProximityPromptInputType.Mouse
			end
			prompt:InputEnded(inputType)
		end
	end)
	
	table.insert(connectionsTable, holdStartConn)
	table.insert(connectionsTable, holdEndConn)
	table.insert(connectionsTable, inputBeganConn)
	table.insert(connectionsTable, inputEndedConn)
	table.insert(connectionsTable, clickBeganConn)
	table.insert(connectionsTable, clickEndedConn)
	
	return {
		keyBadge = keyBadge,
		keyText = keyText,
		actionLabel = actionLabel,
		objectLabel = objectLabel,
		progressBackground = progressBackground,
		progressBar = progressBar,
		keyStroke = keyStroke
	}
end

-- Refresh UI based on visiblePrompts using stateful per-parent groupings
local function refreshUI()
	-- 1. Gather all visible prompts
	local visibleCustomPrompts = {}
	local char = player.Character
	local bp = player:FindFirstChild("Backpack")
	local hasTool = (char and char:FindFirstChild("DragonEgg") ~= nil) or (bp and bp:FindFirstChild("DragonEgg") ~= nil)
	local hasDragon = (char and char:FindFirstChild("TinyDragon") ~= nil) or (bp and bp:FindFirstChild("TinyDragon") ~= nil)
	for prompt, isVisible in pairs(visiblePrompts) do
		if isVisible and prompt.Style == Enum.ProximityPromptStyle.Custom and prompt.Enabled then
			if prompt.Name == "EggPlacePrompt" and not (hasTool or hasDragon) then
				-- Skip showing plant prompt if not holding seed/egg or dragon
			else
				table.insert(visibleCustomPrompts, prompt)
			end
		end
	end
	
	-- 2. Group prompts by their parent object (e.g. plot or plantedEgg)
	local targetGroups = {}
	for _, prompt in ipairs(visibleCustomPrompts) do
		local key = prompt.Parent
		if key then
			if not targetGroups[key] then
				targetGroups[key] = {}
			end
			table.insert(targetGroups[key], prompt)
		end
	end
	
	-- 3. Cleanup UIs that are no longer in targetGroups
	for key, uiInfo in pairs(activeUIs) do
		if not targetGroups[key] then
			local billboard = uiInfo.billboard
			for _, conn in ipairs(uiInfo.connections) do
				pcall(function() conn:Disconnect() end)
			end
			local frame = billboard:FindFirstChildWhichIsA("Frame")
			if frame then
				local fadeTween = TweenService:Create(frame, TweenInfo.new(0.15, Enum.EasingStyle.Quad, Enum.EasingDirection.In), {
					Size = UDim2.new(0, 0, 0, 0),
					BackgroundTransparency = 1
				})
				fadeTween:Play()
				fadeTween.Completed:Connect(function()
					billboard:Destroy()
				end)
			else
				billboard:Destroy()
			end
			activeUIs[key] = nil
		end
	end
	
	-- 4. Build or update current target groups
	for key, prompts in pairs(targetGroups) do
		local existing = activeUIs[key]
		local needsRebuild = false
		
		if existing then
			-- Rebuild if prompts count or identities changed
			if #existing.prompts ~= #prompts then
				needsRebuild = true
			else
				for _, p in ipairs(prompts) do
					local found = false
					for _, ep in ipairs(existing.prompts) do
						if ep == p then found = true break end
					end
					if not found then needsRebuild = true break end
				end
			end
		else
			needsRebuild = true
		end
		
		if needsRebuild then
			if existing then
				for _, conn in ipairs(existing.connections) do
					pcall(function() conn:Disconnect() end)
				end
				existing.billboard:Destroy()
				activeUIs[key] = nil
			end
			
			local pickupPrompt = nil
			local hatchPrompt = nil
			for _, prompt in ipairs(prompts) do
				if prompt.Name == "EggPickupPrompt" then
					pickupPrompt = prompt
				elseif prompt.Name == "EggHatchPrompt" or prompt.Name == "EggHatchInteractPrompt" then
					hatchPrompt = prompt
				end
			end
			
			local billboard = Instance.new("BillboardGui")
			billboard.AlwaysOnTop = true
			billboard.ResetOnSpawn = false
			
			local frame = Instance.new("Frame")
			frame.BackgroundColor3 = Color3.fromRGB(20, 20, 25)
			frame.BackgroundTransparency = 0.15
			frame.BorderSizePixel = 0
			frame.Parent = billboard
			
			local corner = Instance.new("UICorner")
			corner.CornerRadius = UDim.new(0, 8)
			corner.Parent = frame
			
			local stroke = Instance.new("UIStroke")
			stroke.Thickness = 1.5
			stroke.Parent = frame
			
			local elements = {}
			local groupConnections = {}
			
			if pickupPrompt and hatchPrompt then
				billboard.Name = "CustomPrompt_Combined"
				billboard.Size = UDim2.new(0, 320, 0, 52)
				billboard.Adornee = key
				billboard.StudsOffset = Vector3.new(0, 1.5, 0)
				stroke.Color = Color3.fromRGB(255, 215, 0)
				
				local separator = Instance.new("Frame")
				separator.Position = UDim2.new(0.5, -0.5, 0.1, 0)
				separator.Size = UDim2.new(0, 1, 0.8, 0)
				separator.BackgroundColor3 = Color3.fromRGB(150, 150, 155)
				separator.BackgroundTransparency = 0.6
				separator.BorderSizePixel = 0
				separator.Parent = frame
				
				local leftSec = Instance.new("Frame")
				leftSec.Size = UDim2.new(0.5, 0, 1, 0)
				leftSec.Position = UDim2.new(0, 0, 0, 0)
				leftSec.BackgroundTransparency = 1
				leftSec.Parent = frame
				local leftUI = createSinglePromptFrame(pickupPrompt, leftSec, 160, groupConnections)
				table.insert(elements, leftUI)
				
				local rightSec = Instance.new("Frame")
				rightSec.Size = UDim2.new(0.5, 0, 1, 0)
				rightSec.Position = UDim2.new(0.5, 0, 0, 0)
				rightSec.BackgroundTransparency = 1
				rightSec.Parent = frame
				local rightUI = createSinglePromptFrame(hatchPrompt, rightSec, 160, groupConnections)
				table.insert(elements, rightUI)
			else
				local prompt = prompts[1]
				billboard.Name = "CustomPrompt_" .. prompt.Name
				billboard.Size = UDim2.new(0, 180, 0, 52)
				billboard.Adornee = prompt.Parent
				
				if prompt.Name == "EggPickupPrompt" then
					billboard.StudsOffset = Vector3.new(0, 1.2, 0)
					stroke.Color = Color3.fromRGB(255, 215, 0)
				elseif prompt.Name == "EggHatchPrompt" or prompt.Name == "EggHatchInteractPrompt" then
					billboard.StudsOffset = Vector3.new(0, 1.5, 0)
					stroke.Color = Color3.fromRGB(255, 140, 0)
				else
					billboard.StudsOffset = Vector3.new(0, 1.5, 0)
					stroke.Color = Color3.fromRGB(255, 215, 0)
				end
				
				local ui = createSinglePromptFrame(prompt, frame, 180, groupConnections)
				table.insert(elements, ui)
			end
			
			frame.Size = UDim2.new(0, 0, 0, 0)
			frame.BackgroundTransparency = 1
			stroke.Transparency = 1
			
			for _, el in ipairs(elements) do
				el.keyBadge.BackgroundTransparency = 1
				el.keyText.TextTransparency = 1
				el.actionLabel.TextTransparency = 1
				el.objectLabel.TextTransparency = 1
				el.keyStroke.Transparency = 1
				el.progressBackground.BackgroundTransparency = 1
				el.progressBar.BackgroundTransparency = 1
			end
			
			TweenService:Create(frame, TweenInfo.new(0.25, Enum.EasingStyle.Back, Enum.EasingDirection.Out), {
				Size = UDim2.new(1, 0, 1, 0),
				BackgroundTransparency = 0.15
			}):Play()
			TweenService:Create(stroke, TweenInfo.new(0.2), { Transparency = 0 }):Play()
			
			for _, el in ipairs(elements) do
				TweenService:Create(el.keyBadge, TweenInfo.new(0.2), { BackgroundTransparency = 0 }):Play()
				TweenService:Create(el.keyText, TweenInfo.new(0.2), { TextTransparency = 0 }):Play()
				TweenService:Create(el.actionLabel, TweenInfo.new(0.2), { TextTransparency = 0 }):Play()
				TweenService:Create(el.objectLabel, TweenInfo.new(0.2), { TextTransparency = 0 }):Play()
				TweenService:Create(el.keyStroke, TweenInfo.new(0.2), { Transparency = 0 }):Play()
				TweenService:Create(el.progressBackground, TweenInfo.new(0.2), { BackgroundTransparency = 0 }):Play()
				TweenService:Create(el.progressBar, TweenInfo.new(0.2), { BackgroundTransparency = 0 }):Play()
			end
			
			print("[Client] Rebuilding BillboardGui local UI for key: " .. tostring(key.Name) .. " parented directly to key.")
			billboard.Parent = key
			activeUIs[key] = {
				billboard = billboard,
				prompts = prompts,
				connections = groupConnections
			}
		end
	end
end

ProximityPromptService.PromptShown:Connect(function(prompt, inputType)
	print("[Client] ProximityPrompt shown: " .. tostring(prompt.Name) .. ", Style: " .. tostring(prompt.Style.Name))
	if prompt.Style ~= Enum.ProximityPromptStyle.Custom then return end
	-- Only handle non-plant prompts via PromptShown (pickup, hatch, etc.)
	-- EggPlacePrompt is handled by the polling loop below
	if prompt.Name ~= "EggPlacePrompt" then
		visiblePrompts[prompt] = true
		refreshUI()
	end
end)

ProximityPromptService.PromptHidden:Connect(function(prompt)
	print("[Client] ProximityPrompt hidden: " .. tostring(prompt.Name))
	if visiblePrompts[prompt] then
		visiblePrompts[prompt] = nil
		refreshUI()
	end
end)

-- ============================================
-- ACTIVE POLLING: EggPlacePrompt proximity check
-- Runs every 0.5s to find nearby soil plot prompts.
-- Bypasses PromptShown race condition (only fires once).
-- ============================================
task.spawn(function()
	while true do
		task.wait(0.5)
		local char = player.Character
		if not char then continue end
		local root = char:FindFirstChild("HumanoidRootPart")
		if not root then continue end
		
		local bp = player:FindFirstChild("Backpack")
		local hasTool = (char:FindFirstChild("DragonEgg") ~= nil) or (bp and bp:FindFirstChild("DragonEgg") ~= nil)
		local hasDragon = (char:FindFirstChild("TinyDragon") ~= nil) or (bp and bp:FindFirstChild("TinyDragon") ~= nil)
		
		-- Scan workspace for EggPlacePrompts
		local function scanForPlacePrompts(parent)
			for _, obj in ipairs(parent:GetChildren()) do
				if obj:IsA("BasePart") then
					for _, child in ipairs(obj:GetChildren()) do
						if child:IsA("ProximityPrompt") and child.Name == "EggPlacePrompt" then
							local dist = (root.Position - obj.Position).Magnitude
							local inRange = dist <= child.MaxActivationDistance
							local shouldShow = inRange and (hasTool or hasDragon) and child.Enabled
							if shouldShow then
								if not visiblePrompts[child] then
									print("[Client][Poll] Found nearby EggPlacePrompt on " .. obj.Name .. " dist=" .. math.floor(dist))
									visiblePrompts[child] = true
									refreshUI()
								end
							else
								if visiblePrompts[child] then
									visiblePrompts[child] = nil
									refreshUI()
								end
							end
						end
					end
				elseif obj:IsA("Folder") or obj:IsA("Model") then
					scanForPlacePrompts(obj)
				end
			end
		end
		scanForPlacePrompts(workspace)
	end
end)

local function stopToolAnimations()
	local humanoid = character:FindFirstChildWhichIsA("Humanoid")
	if not humanoid then return end
	local animator = humanoid:FindFirstChildWhichIsA("Animator")
	if not animator then return end
	for _, track in ipairs(animator:GetPlayingAnimationTracks()) do
		local name = track.Name:lower()
		if name:find("tool") or name:find("hold") then
			track:Stop(0)
			table.insert(stoppedTracks, track)
		end
	end
end

local function startCarrying()
	if carrying then return end
	carrying = true
	
	task.delay(0.2, stopToolAnimations)
	task.delay(0.5, stopToolAnimations)
	task.delay(1.0, stopToolAnimations)
	
	task.spawn(function()
		task.wait(0.2)
		refreshUI()
	end)
	
	RunService:BindToRenderStep("EggCarryArms", 2000, function()
		if not carrying then return end
		
		local humanoid = character:FindFirstChildWhichIsA("Humanoid")
		if humanoid then
			local animator = humanoid:FindFirstChildWhichIsA("Animator")
			if animator then
				for _, track in ipairs(animator:GetPlayingAnimationTracks()) do
					local name = track.Name:lower()
					if name:find("tool") or name:find("hold") then
						track:Stop(0)
					end
				end
			end
		end
		
		local upperTorso = character:FindFirstChild("UpperTorso")
		if upperTorso then
			local rs = upperTorso:FindFirstChild("RightShoulder")
			local ls = upperTorso:FindFirstChild("LeftShoulder")
			if rs then
				rs.Transform = CFrame.Angles(math.rad(-55), math.rad(-15), math.rad(20))
			end
			if ls then
				ls.Transform = CFrame.Angles(math.rad(-55), math.rad(15), math.rad(-20))
			end
			local rla = character:FindFirstChild("RightLowerArm")
			if rla then
				local re = rla:FindFirstChild("RightElbow")
				if re then re.Transform = CFrame.Angles(math.rad(-40), 0, 0) end
			end
			local lla = character:FindFirstChild("LeftLowerArm")
			if lla then
				local le = lla:FindFirstChild("LeftElbow")
				if le then le.Transform = CFrame.Angles(math.rad(-40), 0, 0) end
			end
			local rh = character:FindFirstChild("RightHand")
			if rh then
				local rw = rh:FindFirstChild("RightWrist")
				if rw then rw.Transform = CFrame.Angles(math.rad(10), math.rad(15), 0) end
			end
			local lh = character:FindFirstChild("LeftHand")
			if lh then
				local lw = lh:FindFirstChild("LeftWrist")
				if lw then lw.Transform = CFrame.Angles(math.rad(10), math.rad(-15), 0) end
			end
		else
			local torso = character:FindFirstChild("Torso")
			if torso then
				local rs = torso:FindFirstChild("Right Shoulder")
				local ls = torso:FindFirstChild("Left Shoulder")
				if rs then rs.Transform = CFrame.Angles(math.rad(-55), 0, math.rad(20)) end
				if ls then ls.Transform = CFrame.Angles(math.rad(-55), 0, math.rad(-20)) end
			end
		end
	end)
	
	inputConn = UIS.InputBegan:Connect(function(input, gameProcessed)
		if gameProcessed then return end
		if input.KeyCode == Enum.KeyCode.E then
			local root = character:FindFirstChild("HumanoidRootPart")
			local nearPrompt = false
			if root then
				for _, prompt in ipairs(workspace:GetDescendants()) do
					if prompt:IsA("ProximityPrompt") and prompt.Enabled then
						local parent = prompt.Parent
						if parent then
							local position
							if parent:IsA("BasePart") then
								position = parent.Position
							elseif parent:IsA("Attachment") then
								position = parent.WorldPosition
							end
							
							if position then
								local dist = (root.Position - position).Magnitude
								if dist <= prompt.MaxActivationDistance then
									nearPrompt = true
									break
								end
							end
						end
					end
				end
			end
			
			if not nearPrompt then
				local dropEvent = ReplicatedStorage:FindFirstChild("EggDropRequest")
				if dropEvent then
					dropEvent:FireServer()
				end
			end
		end
	end)
end

local function stopCarrying()
	if not carrying then return end
	carrying = false
	pcall(function() RunService:UnbindFromRenderStep("EggCarryArms") end)
	if inputConn then inputConn:Disconnect() inputConn = nil end
	stoppedTracks = {}
	
	-- Explicitly reset shoulder/elbow/wrist joint transforms so character arms return to normal immediately
	pcall(function()
		local upperTorso = character:FindFirstChild("UpperTorso")
		if upperTorso then
			local rs = upperTorso:FindFirstChild("RightShoulder")
			local ls = upperTorso:FindFirstChild("LeftShoulder")
			if rs then rs.Transform = CFrame.new() end
			if ls then ls.Transform = CFrame.new() end
			local rla = character:FindFirstChild("RightLowerArm")
			if rla then
				local re = rla:FindFirstChild("RightElbow")
				if re then re.Transform = CFrame.new() end
			end
			local lla = character:FindFirstChild("LeftLowerArm")
			if lla then
				local le = lla:FindFirstChild("LeftElbow")
				if le then le.Transform = CFrame.new() end
			end
			local rh = character:FindFirstChild("RightHand")
			if rh then
				local rw = rh:FindFirstChild("RightWrist")
				if rw then rw.Transform = CFrame.new() end
			end
			local lh = character:FindFirstChild("LeftHand")
			if lh then
				local lw = lh:FindFirstChild("LeftWrist")
				if lw then lw.Transform = CFrame.new() end
			end
		else
			local torso = character:FindFirstChild("Torso")
			if torso then
				local rs = torso:FindFirstChild("Right Shoulder")
				local ls = torso:FindFirstChild("Left Shoulder")
				if rs then rs.Transform = CFrame.new() end
				if ls then ls.Transform = CFrame.new() end
			end
		end
	end)
	
	refreshUI()
end

local function setupCharacterListeners(char)
	character = char
	char.ChildAdded:Connect(function(child)
		if child:IsA("Tool") and (child.Name == "DragonEgg" or child.Name == "TinyDragon") then
			task.wait(0.15)
			startCarrying()
			child.AncestryChanged:Connect(function(_, newParent)
				if newParent ~= char then
					stopCarrying()
				end
			end)
		end
	end)
	-- Check if already holding an egg/dragon when the character spawns
	for _, child in ipairs(char:GetChildren()) do
		if child:IsA("Tool") and (child.Name == "DragonEgg" or child.Name == "TinyDragon") then
			startCarrying()
		end
	end
end

-- Hook up for current character and any future respawns
setupCharacterListeners(character)
player.CharacterAdded:Connect(function(char)
	stopCarrying()
	setupCharacterListeners(char)
end)

local Rarities = {
	Common = { EggColor = Color3.fromRGB(220, 240, 200), Material = Enum.Material.SmoothPlastic },
	Rare = { EggColor = Color3.fromRGB(150, 220, 255), Material = Enum.Material.Glass },
	Epic = { EggColor = Color3.fromRGB(255, 100, 50), Material = Enum.Material.Slate },
	Legendary = { EggColor = Color3.fromRGB(255, 215, 0), Material = Enum.Material.Metal },
	Meowl = { EggColor = Color3.fromRGB(150, 100, 220), Material = Enum.Material.SmoothPlastic },
	StrawberryElephant = { EggColor = Color3.fromRGB(255, 120, 160), Material = Enum.Material.SmoothPlastic },
	OGToilet = { EggColor = Color3.fromRGB(245, 245, 245), Material = Enum.Material.SmoothPlastic }
}

local function setupHatchGui(screenGui)
	print("[Client] setupHatchGui called for GUI: " .. tostring(screenGui.Name))
	local frame = screenGui:WaitForChild("MainFrame", 5)
	if not frame then
		warn("[Client] MainFrame not found in EggHatchGui after 5 seconds!")
		return
	end
	
	-- 1. Open the UI immediately so the user sees it pop up!
	frame.Size = UDim2.new(0, 0, 0, 0)
	frame.BackgroundTransparency = 1
	local openTween = TweenService:Create(frame, TweenInfo.new(0.3, Enum.EasingStyle.Back, Enum.EasingDirection.Out), {
		Size = UDim2.new(0, 600, 0, 220),
		BackgroundTransparency = 0
	})
	openTween:Play()
	
	local function closeGui()
		local closeTween = TweenService:Create(frame, TweenInfo.new(0.2, Enum.EasingStyle.Quad, Enum.EasingDirection.In), {
			Size = UDim2.new(0, 0, 0, 0),
			BackgroundTransparency = 1
		})
		closeTween:Play()
		closeTween.Completed:Connect(function()
			screenGui:Destroy()
		end)
	end

	-- 2. Wire the close button asynchronously
	task.spawn(function()
		local closeBtn = frame:WaitForChild("CloseButton", 5)
		if closeBtn then
			closeBtn.MouseButton1Click:Connect(closeGui)
		end
	end)
	
	-- 3. Populate viewport elements and button logic asynchronously
	task.spawn(function()
		local innerCard = frame:WaitForChild("InnerCard", 5)
		if not innerCard then return end
		
		local hatchBtn = innerCard:WaitForChild("HatchButton", 5)
		local slot1 = innerCard:WaitForChild("Slot1", 5)
		local slot2 = innerCard:WaitForChild("Slot2", 5)
		local slot3 = innerCard:WaitForChild("Slot3", 5)
		
		if hatchBtn then
			hatchBtn.MouseEnter:Connect(function()
				TweenService:Create(hatchBtn, TweenInfo.new(0.15), {
					BackgroundColor3 = Color3.fromRGB(80, 210, 50),
					Size = UDim2.new(0, 190, 0, 60),
					Position = UDim2.new(1, -200, 0, 76)
				}):Play()
			end)
			
			hatchBtn.MouseLeave:Connect(function()
				TweenService:Create(hatchBtn, TweenInfo.new(0.15), {
					BackgroundColor3 = Color3.fromRGB(60, 190, 40),
					Size = UDim2.new(0, 180, 0, 56),
					Position = UDim2.new(1, -195, 0, 78)
				}):Play()
			end)
			
			hatchBtn.MouseButton1Click:Connect(function()
				hatchBtn.Active = false
				hatchBtn.Text = "HATCHING..."
				local plantedEggVal = screenGui:FindFirstChild("PlantedEggValue")
				local plantedEgg = plantedEggVal and plantedEggVal.Value
				local hatchEvent = ReplicatedStorage:FindFirstChild("EggHatchRequest")
				if hatchEvent then
					hatchEvent:FireServer(plantedEgg)
				end
				task.wait(0.5)
				closeGui()
			end)
		end
		
		-- Populate viewports locally on the client
		local rarityName = screenGui:GetAttribute("Rarity") or "Common"
		local rarityInfo = Rarities[rarityName] or Rarities.Common
		
		-- Slot 1: Egg viewport
		task.spawn(function()
			local viewport = slot1 and slot1:WaitForChild("EggViewport", 5)
			
			local templateName = "DragonEggTemplate"
			if rarityName == "Meowl" then
				templateName = "MeowlTemplate"
			elseif rarityName == "StrawberryElephant" then
				templateName = "StrawberryElephantTemplate"
			elseif rarityName == "OGToilet" then
				templateName = "OGToiletTemplate"
			end
			
			local template = ReplicatedStorage:WaitForChild(templateName, 5)
			if viewport and template then
				local viewportEgg = template:Clone()
				viewportEgg.Name = "Egg"
				
				if viewportEgg:IsA("Model") then
					viewportEgg:PivotTo(CFrame.new(0, 0, 0))
					for _, part in ipairs(viewportEgg:GetDescendants()) do
						if part:IsA("BasePart") then
							part.Anchored = true
						end
					end
				else
					viewportEgg.Position = Vector3.new(0, 0, 0)
					viewportEgg.Color = rarityInfo.EggColor
					viewportEgg.Material = rarityInfo.Material
					for _, child in ipairs(viewportEgg:GetDescendants()) do
						if child:IsA("BasePart") and (child.Name == "LegoEggPart" or child.Name == "LegoStud") then
							child.Color = rarityInfo.EggColor
							child.Material = rarityInfo.Material
						end
					end
				end
				
				viewportEgg.Parent = viewport
				
				-- Rotate egg
				task.spawn(function()
					local angle = 0
					while frame.Parent do
						angle = (angle + 1) % 360
						if viewportEgg and viewportEgg.Parent then
							if viewportEgg:IsA("Model") then
								viewportEgg:PivotTo(CFrame.new(0, 0, 0) * CFrame.Angles(0, math.rad(angle), 0))
							else
								viewportEgg.CFrame = CFrame.new(0, 0, 0) * CFrame.Angles(0, math.rad(angle), 0)
							end
						end
						task.wait()
					end
				end)
			end
		end)
		
		-- Slot 2: Reward viewport
		task.spawn(function()
			local rewardViewport = slot2 and slot2:WaitForChild("RewardViewport", 5)
			local template = ReplicatedStorage:WaitForChild("TinyDragonTemplate", 5)
			if rewardViewport and template then
				local rewardPart = template:Clone()
				rewardPart.Name = "RewardDragon"
				
				-- Center the dragon torso in the viewport
				local torso = rewardPart.PrimaryPart or rewardPart:FindFirstChild("Torso")
				if torso then
					torso.CFrame = CFrame.new(0, 0.2, 0)
					torso.Anchored = true
				end
				
				-- Add a subtle highlight using rarity color
				local highlight = Instance.new("Highlight")
				highlight.OutlineColor = Color3.fromRGB(255, 255, 255)
				highlight.OutlineTransparency = 0.5
				highlight.FillColor = rarityInfo.EggColor or Color3.fromRGB(0, 255, 0)
				highlight.FillTransparency = 0.85
				highlight.Parent = rewardPart
				
				rewardPart.Parent = rewardViewport
				
				-- Run flapping animation locally
				animateTinyDragon(rewardPart)
				
				-- Rotate reward dragon
				task.spawn(function()
					local angle = 0
					while frame.Parent do
						angle = (angle + 1) % 360
						if torso and torso.Parent then
							torso.CFrame = CFrame.new(0, -0.25, 0) * CFrame.Angles(math.rad(15), math.rad(angle), 0)
						end
						task.wait()
					end
				end)
			end
		end)
		
		-- Slot 3: Sprout viewport
		task.spawn(function()
			local timerViewport = slot3 and slot3:WaitForChild("TimerViewport", 5)
			if timerViewport then
				local sproutModel = Instance.new("Model")
				sproutModel.Name = "Sprout"
				
				local stem = Instance.new("Part")
				stem.Name = "Stem"
				stem.Size = Vector3.new(0.12, 0.45, 0.12)
				stem.Color = Color3.fromRGB(120, 80, 50)
				stem.Material = Enum.Material.SmoothPlastic
				stem.Anchored = true
				stem.CanCollide = false
				stem.CFrame = CFrame.new(0, -0.2, 0)
				stem.Parent = sproutModel
				
				local leaf1 = Instance.new("Part")
				leaf1.Name = "Leaf1"
				leaf1.Size = Vector3.new(0.35, 0.08, 0.25)
				leaf1.Color = Color3.fromRGB(50, 225, 50)
				leaf1.Material = Enum.Material.Neon
				leaf1.Anchored = true
				leaf1.CanCollide = false
				leaf1.CFrame = CFrame.new(-0.12, 0.08, 0) * CFrame.Angles(0, 0, math.rad(-35))
				leaf1.Parent = sproutModel
				
				local leaf2 = Instance.new("Part")
				leaf2.Name = "Leaf2"
				leaf2.Size = Vector3.new(0.35, 0.08, 0.25)
				leaf2.Color = Color3.fromRGB(50, 225, 50)
				leaf2.Material = Enum.Material.Neon
				leaf2.Anchored = true
				leaf2.CanCollide = false
				leaf2.CFrame = CFrame.new(0.12, 0.08, 0) * CFrame.Angles(0, 0, math.rad(35))
				leaf2.Parent = sproutModel
				
				sproutModel.PrimaryPart = stem
				sproutModel.Parent = timerViewport
				
				-- Rotate sprout model
				task.spawn(function()
					local angle = 0
					while frame.Parent do
						angle = (angle + 1) % 360
						if sproutModel and sproutModel.Parent then
							sproutModel:PivotTo(CFrame.new(0, -0.2, 0) * CFrame.Angles(0, math.rad(angle), 0))
						end
						task.wait()
					end
				end)
			end
		end)
	end)
end

playerGui.ChildAdded:Connect(function(child)
	print("[Client] playerGui ChildAdded: " .. tostring(child.Name))
	if child.Name == "EggHatchGui" then
		setupHatchGui(child)
	end
end)

-- Scan for any pre-existing GUI that replicated before script execution
for _, child in ipairs(playerGui:GetChildren()) do
	if child.Name == "EggHatchGui" then
		print("[Client] Found pre-existing EggHatchGui on startup, setting it up...")
		task.spawn(setupHatchGui, child)
	end
end

task.spawn(function()
	local showNotificationEvent = ReplicatedStorage:WaitForChild("ShowHatchNotification", 5)
	if showNotificationEvent then
		showNotificationEvent.OnClientEvent:Connect(function(playerName)
			pcall(function()
				game:GetService("StarterGui"):SetCore("ChatMakeSystemMessage", {
					Text = "[System] " .. playerName .. " has successfully hatched a Dragon Egg!",
					Color = Color3.fromRGB(255, 215, 0),
					Font = Enum.Font.SourceSansBold,
					TextSize = 18
				})
			end)
		end)
	end
end)

task.spawn(function()
	local showRareSpawnEvent = ReplicatedStorage:WaitForChild("ShowRareSpawnNotification", 5)
	if showRareSpawnEvent then
		showRareSpawnEvent.OnClientEvent:Connect(function(rarityName)
			-- Rarity Colors
			local alertColor = Color3.fromRGB(255, 60, 0)
			if rarityName == "Meowl" then
				alertColor = Color3.fromRGB(186, 85, 211) -- Lavender
			elseif rarityName == "StrawberryElephant" then
				alertColor = Color3.fromRGB(255, 105, 180) -- Hot Pink
			elseif rarityName == "OGToilet" then
				alertColor = Color3.fromRGB(255, 215, 0) -- Gold
			end
			
			pcall(function()
				game:GetService("StarterGui"):SetCore("ChatMakeSystemMessage", {
					Text = "[SYSTEM ALERT] A wild " .. string.upper(rarityName) .. " has spawned on the Parade Lane! Steal it quick!",
					Color = alertColor,
					Font = Enum.Font.SourceSansBold,
					TextSize = 20
				})
			end)
			
			pcall(function()
				local sound = Instance.new("Sound")
				sound.SoundId = "rbxassetid://9114227184" -- Alert sound
				sound.Volume = 0.8
				sound.Parent = workspace
				sound:Play()
				game:GetService("Debris"):AddItem(sound, 3)
			end)
		end)
	end
end)

-- ============================================
-- CUSTOM INVENTORY UI SYSTEM
-- ============================================

local function setupInventoryAndHotbarUI()
	-- Disable the default Roblox backpack hotbar/inventory (with robust retries in a background thread)
	task.spawn(function()
		local starterGui = game:GetService("StarterGui")
		for i = 1, 10 do
			local success, err = pcall(function()
				starterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Backpack, false)
			end)
			if success then
				print("[Client] Custom Hotbar successfully disabled Roblox Backpack CoreGui.")
				break
			end
			task.wait(0.5)
		end
	end)
	
	-- Clean up existing UI elements if any
	local existing = playerGui:FindFirstChild("CustomInventoryGui")
	if existing then existing:Destroy() end
	
	local screenGui = Instance.new("ScreenGui")
	screenGui.Name = "CustomInventoryGui"
	screenGui.ResetOnSpawn = false
	screenGui.DisplayOrder = 100 -- Ensure clicks are not blocked by transparent overlays!
	screenGui.Parent = playerGui
	
	-- Color map for rarity colors
	local RarityUIColors = {
		Common = Color3.fromRGB(120, 200, 80),
		Rare = Color3.fromRGB(0, 180, 255),
		Epic = Color3.fromRGB(255, 60, 0),
		Legendary = Color3.fromRGB(255, 215, 0),
		Meowl = Color3.fromRGB(150, 100, 220),
		StrawberryElephant = Color3.fromRGB(255, 120, 160),
		OGToilet = Color3.fromRGB(200, 200, 200),
		Divine = Color3.fromRGB(255, 223, 0)
	}
	
	-- DOCK CONTAINER FRAME (at bottom center)
	local dock = Instance.new("Frame")
	dock.Name = "DockFrame"
	dock.Size = UDim2.new(0, 460, 0, 68)
	dock.Position = UDim2.new(0.5, -230, 1, -82)
	dock.BackgroundColor3 = Color3.fromRGB(15, 15, 20)
	dock.BackgroundTransparency = 0.3
	dock.BorderSizePixel = 0
	dock.Parent = screenGui
	
	local dockCorner = Instance.new("UICorner")
	dockCorner.CornerRadius = UDim.new(0, 12)
	dockCorner.Parent = dock
	
	local dockStroke = Instance.new("UIStroke")
	dockStroke.Thickness = 1.5
	dockStroke.Color = Color3.fromRGB(80, 80, 85)
	dockStroke.Parent = dock
	
	local listLayout = Instance.new("UIListLayout")
	listLayout.FillDirection = Enum.FillDirection.Horizontal
	listLayout.HorizontalAlignment = Enum.HorizontalAlignment.Center
	listLayout.VerticalAlignment = Enum.VerticalAlignment.Center
	listLayout.SortOrder = Enum.SortOrder.LayoutOrder
	listLayout.Padding = UDim.new(0, 8)
	listLayout.Parent = dock
	
	-- Create Hotbar Slots (1-5)
	local slotButtons = {}
	local hotbarTools = {}
	
	for i = 1, 5 do
		local slotBtn = Instance.new("TextButton")
		slotBtn.Name = "Slot_" .. i
		slotBtn.Size = UDim2.new(0, 50, 0, 50)
		slotBtn.BackgroundColor3 = Color3.fromRGB(25, 25, 30)
		slotBtn.BackgroundTransparency = 0.4
		slotBtn.Text = ""
		slotBtn.BorderSizePixel = 0
		slotBtn.LayoutOrder = i
		slotBtn.Parent = dock
		
		local corner = Instance.new("UICorner")
		corner.CornerRadius = UDim.new(0, 8)
		corner.Parent = slotBtn
		
		local stroke = Instance.new("UIStroke")
		stroke.Thickness = 1.5
		stroke.Color = Color3.fromRGB(50, 50, 55)
		stroke.Parent = slotBtn
		
		local numLabel = Instance.new("TextLabel")
		numLabel.Size = UDim2.new(0, 16, 0, 16)
		numLabel.Position = UDim2.new(0, 4, 0, 4)
		numLabel.BackgroundTransparency = 1
		numLabel.Text = tostring(i)
		numLabel.TextColor3 = Color3.fromRGB(200, 200, 200)
		numLabel.TextSize = 10
		numLabel.Font = Enum.Font.GothamBold
		numLabel.TextXAlignment = Enum.TextXAlignment.Left
		numLabel.TextYAlignment = Enum.TextYAlignment.Top
		numLabel.Parent = slotBtn
		
		local numStroke = Instance.new("UIStroke")
		numStroke.Thickness = 1.5
		numStroke.Color = Color3.fromRGB(0, 0, 0)
		numStroke.Parent = numLabel
		
		local viewport = Instance.new("ViewportFrame")
		viewport.Name = "Viewport"
		viewport.Size = UDim2.new(1, -6, 1, -6)
		viewport.Position = UDim2.new(0, 3, 0, 3)
		viewport.BackgroundTransparency = 1
		viewport.Visible = false
		viewport.Parent = slotBtn
		
		slotButtons[i] = {
			button = slotBtn,
			stroke = stroke,
			viewport = viewport,
			numLabel = numLabel
		}
		
		-- Equip/Unequip slot click handler
		slotBtn.MouseButton1Click:Connect(function()
			local tool = hotbarTools[i]
			if tool then
				local hum = character:FindFirstChildWhichIsA("Humanoid")
				if hum then
					if tool.Parent == character then
						hum:UnequipTools()
						local bp = player:FindFirstChild("Backpack")
						if bp then tool.Parent = bp end
					else
						hum:UnequipTools()
						hum:EquipTool(tool)
					end
				end
			end
		end)
	end
	
	-- Vertical Separator
	local separator = Instance.new("Frame")
	separator.Name = "Separator"
	separator.Size = UDim2.new(0, 1, 0, 32)
	separator.BackgroundColor3 = Color3.fromRGB(100, 100, 105)
	separator.BackgroundTransparency = 0.5
	separator.BorderSizePixel = 0
	separator.LayoutOrder = 6
	separator.Parent = dock
	
	-- Inventory Toggle Button inside dock (backpack icon)
	local toggleButton = Instance.new("TextButton")
	toggleButton.Name = "InventoryToggle"
	toggleButton.Size = UDim2.new(0, 50, 0, 50)
	toggleButton.BackgroundColor3 = Color3.fromRGB(35, 35, 40)
	toggleButton.BackgroundTransparency = 0.2
	toggleButton.Text = "🎒"
	toggleButton.TextColor3 = Color3.fromRGB(255, 255, 255)
	toggleButton.TextSize = 22
	toggleButton.BorderSizePixel = 0
	toggleButton.LayoutOrder = 7
	toggleButton.Parent = dock
	
	local toggleCorner = Instance.new("UICorner")
	toggleCorner.CornerRadius = UDim.new(0, 8)
	toggleCorner.Parent = toggleButton
	
	local toggleStroke = Instance.new("UIStroke")
	toggleStroke.Thickness = 1.5
	toggleStroke.Color = Color3.fromRGB(255, 215, 0) -- Gold accent border
	toggleStroke.Parent = toggleButton
	
	-- Hover animation for toggle button
	toggleButton.MouseEnter:Connect(function()
		TweenService:Create(toggleButton, TweenInfo.new(0.2), { BackgroundTransparency = 0.05 }):Play()
		TweenService:Create(toggleStroke, TweenInfo.new(0.2), { Color = Color3.fromRGB(255, 235, 100) }):Play()
	end)
	toggleButton.MouseLeave:Connect(function()
		TweenService:Create(toggleButton, TweenInfo.new(0.2), { BackgroundTransparency = 0.2 }):Play()
		TweenService:Create(toggleStroke, TweenInfo.new(0.2), { Color = Color3.fromRGB(255, 215, 0) }):Play()
	end)

	-- Rebirth Button inside dock
	local rebirthButton = Instance.new("TextButton")
	rebirthButton.Name = "RebirthButton"
	rebirthButton.Size = UDim2.new(0, 80, 0, 50)
	rebirthButton.BackgroundColor3 = Color3.fromRGB(15, 65, 120) -- Sleek blue
	rebirthButton.BackgroundTransparency = 0.2
	rebirthButton.Text = "⚡ Rebirth"
	rebirthButton.TextColor3 = Color3.fromRGB(255, 255, 255)
	rebirthButton.Font = Enum.Font.GothamBold
	rebirthButton.TextSize = 13
	rebirthButton.BorderSizePixel = 0
	rebirthButton.LayoutOrder = 8
	rebirthButton.Parent = dock
	
	local rebirthCorner = Instance.new("UICorner")
	rebirthCorner.CornerRadius = UDim.new(0, 8)
	rebirthCorner.Parent = rebirthButton
	
	local rebirthStroke = Instance.new("UIStroke")
	rebirthStroke.Thickness = 1.5
	rebirthStroke.Color = Color3.fromRGB(255, 215, 0) -- Gold accent border
	rebirthStroke.Parent = rebirthButton
	
	-- Rebirth confirmation UI popup frame
	local rebirthConfirmFrame = Instance.new("Frame")
	rebirthConfirmFrame.Name = "RebirthConfirmFrame"
	rebirthConfirmFrame.Size = UDim2.new(0, 320, 0, 180)
	rebirthConfirmFrame.Position = UDim2.new(0.5, -160, 0.5, -90)
	rebirthConfirmFrame.BackgroundColor3 = Color3.fromRGB(20, 20, 25)
	rebirthConfirmFrame.BorderSizePixel = 0
	rebirthConfirmFrame.Visible = false
	rebirthConfirmFrame.Parent = screenGui
	
	local confirmCorner = Instance.new("UICorner")
	confirmCorner.CornerRadius = UDim.new(0, 12)
	confirmCorner.Parent = rebirthConfirmFrame
	
	local confirmStroke = Instance.new("UIStroke")
	confirmStroke.Thickness = 2
	confirmStroke.Color = Color3.fromRGB(255, 215, 0)
	confirmStroke.Parent = rebirthConfirmFrame
	
	local confirmTitle = Instance.new("TextLabel")
	confirmTitle.Size = UDim2.new(1, 0, 0, 36)
	confirmTitle.BackgroundTransparency = 1
	confirmTitle.Text = "⚡ REBIRTH CEREMONY"
	confirmTitle.TextColor3 = Color3.fromRGB(255, 215, 0)
	confirmTitle.Font = Enum.Font.GothamBold
	confirmTitle.TextSize = 14
	confirmTitle.Parent = rebirthConfirmFrame
	
	local confirmDesc = Instance.new("TextLabel")
	confirmDesc.Size = UDim2.new(1, -24, 0, 80)
	confirmDesc.Position = UDim2.new(0, 12, 0, 36)
	confirmDesc.BackgroundTransparency = 1
	confirmDesc.Text = "Reset your Brainrot currency to 0 in exchange for +1 Rebirth. Each Rebirth awards +50% permanent boost to BPS earnings!\n\nPrice: 50,000 Brainrot"
	confirmDesc.TextColor3 = Color3.fromRGB(220, 220, 225)
	confirmDesc.Font = Enum.Font.Gotham
	confirmDesc.TextSize = 11
	confirmDesc.TextWrapped = true
	confirmDesc.Parent = rebirthConfirmFrame
	
	local confirmBtn = Instance.new("TextButton")
	confirmBtn.Size = UDim2.new(0, 120, 0, 32)
	confirmBtn.Position = UDim2.new(0, 25, 1, -44)
	confirmBtn.BackgroundColor3 = Color3.fromRGB(45, 140, 45)
	confirmBtn.Text = "CONFIRM"
	confirmBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
	confirmBtn.Font = Enum.Font.GothamBold
	confirmBtn.TextSize = 12
	confirmBtn.Parent = rebirthConfirmFrame
	
	local confirmBtnCorner = Instance.new("UICorner")
	confirmBtnCorner.CornerRadius = UDim.new(0, 6)
	confirmBtnCorner.Parent = confirmBtn
	
	local cancelBtn = Instance.new("TextButton")
	cancelBtn.Size = UDim2.new(0, 120, 0, 32)
	cancelBtn.Position = UDim2.new(1, -145, 1, -44)
	cancelBtn.BackgroundColor3 = Color3.fromRGB(140, 45, 45)
	cancelBtn.Text = "CANCEL"
	cancelBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
	cancelBtn.Font = Enum.Font.GothamBold
	cancelBtn.TextSize = 12
	cancelBtn.Parent = rebirthConfirmFrame
	
	local cancelBtnCorner = Instance.new("UICorner")
	cancelBtnCorner.CornerRadius = UDim.new(0, 6)
	cancelBtnCorner.Parent = cancelBtn
	
	rebirthButton.MouseButton1Click:Connect(function()
		local stats = player:FindFirstChild("leaderstats")
		local rebirths = stats and stats:FindFirstChild("Rebirths")
		local currentRebirths = rebirths and rebirths.Value or 0
		local price = 50000 * math.pow(3, currentRebirths)
		
		local function formatPrice(val)
			if val >= 1000000 then return string.format("%.1fM", val / 1000000)
			elseif val >= 1000 then return string.format("%.1fk", val / 1000)
			else return tostring(val) end
		end
		
		confirmDesc.Text = "Reset your Brainrot currency to 0 in exchange for +1 Rebirth. Each Rebirth awards +50% permanent boost to BPS earnings!\n\nPrice: " .. formatPrice(price) .. " Brainrot"
		rebirthConfirmFrame.Visible = true
	end)
	
	cancelBtn.MouseButton1Click:Connect(function()
		rebirthConfirmFrame.Visible = false
	end)
	
	confirmBtn.MouseButton1Click:Connect(function()
		rebirthConfirmFrame.Visible = false
		ReplicatedStorage:WaitForChild("RebirthRequest"):FireServer()
	end)
	
	-- INVENTORY MAIN PANEL
	local mainFrame = Instance.new("Frame")
	mainFrame.Name = "InventoryPanel"
	mainFrame.Size = UDim2.new(0, 520, 0, 340)
	mainFrame.Position = UDim2.new(0.5, -260, 0.5, -170)
	mainFrame.BackgroundColor3 = Color3.fromRGB(18, 18, 22)
	mainFrame.BackgroundTransparency = 0.1
	mainFrame.BorderSizePixel = 0
	mainFrame.Visible = false
	mainFrame.Parent = screenGui
	
	local mainCorner = Instance.new("UICorner")
	mainCorner.CornerRadius = UDim.new(0, 12)
	mainCorner.Parent = mainFrame
	
	local mainStroke = Instance.new("UIStroke")
	mainStroke.Thickness = 2
	mainStroke.Color = Color3.fromRGB(255, 215, 0)
	mainStroke.Parent = mainFrame
	
	-- Header
	local header = Instance.new("Frame")
	header.Name = "Header"
	header.Size = UDim2.new(1, 0, 0, 42)
	header.BackgroundTransparency = 1
	header.Parent = mainFrame
	
	local title = Instance.new("TextLabel")
	title.Size = UDim2.new(0, 165, 1, 0)
	title.Position = UDim2.new(0, 15, 0, 0)
	title.BackgroundTransparency = 1
	title.Text = "🎒 MY INVENTORY"
	title.TextColor3 = Color3.fromRGB(255, 255, 255)
	title.TextSize = 15
	title.Font = Enum.Font.GothamBold
	title.TextXAlignment = Enum.TextXAlignment.Left
	title.Parent = header

	-- Tab buttons container inside header
	local tabsBar = Instance.new("Frame")
	tabsBar.Name = "TabsBar"
	tabsBar.Size = UDim2.new(0, 240, 0, 30)
	tabsBar.Position = UDim2.new(1, -290, 0, 6)
	tabsBar.BackgroundTransparency = 1
	tabsBar.Parent = header

	local tabInventory = Instance.new("TextButton")
	tabInventory.Size = UDim2.new(0, 115, 1, 0)
	tabInventory.Position = UDim2.new(0, 0, 0, 0)
	tabInventory.BackgroundColor3 = Color3.fromRGB(35, 35, 40)
	tabInventory.Text = "🎒 Inventory"
	tabInventory.TextColor3 = Color3.fromRGB(255, 255, 255)
	tabInventory.Font = Enum.Font.GothamBold
	tabInventory.TextSize = 11
	tabInventory.Parent = tabsBar
	Instance.new("UICorner", tabInventory).CornerRadius = UDim.new(0, 6)
	local tabInvStroke = Instance.new("UIStroke", tabInventory)
	tabInvStroke.Color = Color3.fromRGB(255, 215, 0)
	tabInvStroke.Thickness = 1.5

	local tabUpgrades = Instance.new("TextButton")
	tabUpgrades.Size = UDim2.new(0, 115, 1, 0)
	tabUpgrades.Position = UDim2.new(0, 125, 0, 0)
	tabUpgrades.BackgroundColor3 = Color3.fromRGB(20, 20, 25)
	tabUpgrades.Text = "⚡ Upgrades"
	tabUpgrades.TextColor3 = Color3.fromRGB(180, 180, 185)
	tabUpgrades.Font = Enum.Font.GothamBold
	tabUpgrades.TextSize = 11
	tabUpgrades.Parent = tabsBar
	Instance.new("UICorner", tabUpgrades).CornerRadius = UDim.new(0, 6)
	local tabUpStroke = Instance.new("UIStroke", tabUpgrades)
	tabUpStroke.Color = Color3.fromRGB(50, 50, 55)
	tabUpStroke.Thickness = 1
	
	local closeButton = Instance.new("TextButton")
	closeButton.Size = UDim2.new(0, 30, 0, 30)
	closeButton.Position = UDim2.new(1, -38, 0, 6)
	closeButton.BackgroundColor3 = Color3.fromRGB(180, 50, 50)
	closeButton.Text = "X"
	closeButton.TextColor3 = Color3.fromRGB(255, 255, 255)
	closeButton.TextSize = 13
	closeButton.Font = Enum.Font.GothamBold
	closeButton.Parent = header
	
	local closeCorner = Instance.new("UICorner")
	closeCorner.CornerRadius = UDim.new(0, 6)
	closeCorner.Parent = closeButton
	
	closeButton.MouseButton1Click:Connect(function()
		mainFrame.Visible = false
	end)
	
	-- Divider line
	local divider = Instance.new("Frame")
	divider.Size = UDim2.new(1, -30, 0, 1)
	divider.Position = UDim2.new(0, 15, 0, 42)
	divider.BackgroundColor3 = Color3.fromRGB(100, 100, 105)
	divider.BackgroundTransparency = 0.6
	divider.BorderSizePixel = 0
	divider.Parent = mainFrame
	
	-- Left side: Scrolling list of items
	local listContainer = Instance.new("Frame")
	listContainer.Name = "ListContainer"
	listContainer.Size = UDim2.new(0, 330, 1, -60)
	listContainer.Position = UDim2.new(0, 15, 0, 50)
	listContainer.BackgroundTransparency = 1
	listContainer.Parent = mainFrame
	
	local scroll = Instance.new("ScrollingFrame")
	scroll.Size = UDim2.new(1, 0, 1, 0)
	scroll.BackgroundTransparency = 1
	scroll.BorderSizePixel = 0
	scroll.ScrollBarThickness = 4
	scroll.ScrollBarImageColor3 = Color3.fromRGB(255, 215, 0)
	scroll.CanvasSize = UDim2.new(0, 0, 0, 0)
	scroll.ScrollingDirection = Enum.ScrollingDirection.Vertical
	scroll.Parent = listContainer
	
	local grid = Instance.new("UIGridLayout")
	grid.CellSize = UDim2.new(0, 92, 0, 115)
	grid.CellPadding = UDim2.new(0, 10, 0, 10)
	grid.SortOrder = Enum.SortOrder.LayoutOrder
	grid.Parent = scroll
	
	-- Right side: Details panel
	local details = Instance.new("Frame")
	details.Name = "DetailsPanel"
	details.Size = UDim2.new(0, 150, 1, -60)
	details.Position = UDim2.new(0, 355, 0, 50)
	details.BackgroundColor3 = Color3.fromRGB(25, 25, 30)
	details.BackgroundTransparency = 0.4
	details.Parent = mainFrame
	
	local detailsCorner = Instance.new("UICorner")
	detailsCorner.CornerRadius = UDim.new(0, 8)
	detailsCorner.Parent = details
	
	local detailsStroke = Instance.new("UIStroke")
	detailsStroke.Thickness = 1
	detailsStroke.Color = Color3.fromRGB(60, 60, 65)
	detailsStroke.Parent = details
	
	local detailsContent = Instance.new("Frame")
	detailsContent.Size = UDim2.new(1, 0, 1, 0)
	detailsContent.BackgroundTransparency = 1
	detailsContent.Parent = details
	
	local detailsViewport = Instance.new("ViewportFrame")
	detailsViewport.Size = UDim2.new(0, 110, 0, 110)
	detailsViewport.Position = UDim2.new(0.5, -55, 0, 15)
	detailsViewport.BackgroundTransparency = 1
	detailsViewport.Parent = detailsContent
	
	local detailsName = Instance.new("TextLabel")
	detailsName.Size = UDim2.new(1, -16, 0, 36)
	detailsName.Position = UDim2.new(0, 8, 0, 130)
	detailsName.BackgroundTransparency = 1
	detailsName.Text = "Select an item"
	detailsName.TextColor3 = Color3.fromRGB(255, 255, 255)
	detailsName.TextSize = 13
	detailsName.Font = Enum.Font.GothamBold
	detailsName.TextWrapped = true
	detailsName.TextYAlignment = Enum.TextYAlignment.Top
	detailsName.Parent = detailsContent
	
	local detailsRarity = Instance.new("TextLabel")
	detailsRarity.Size = UDim2.new(1, -16, 0, 18)
	detailsRarity.Position = UDim2.new(0, 8, 0, 166)
	detailsRarity.BackgroundTransparency = 1
	detailsRarity.Text = ""
	detailsRarity.TextSize = 11
	detailsRarity.Font = Enum.Font.GothamBold
	detailsRarity.Parent = detailsContent
	
	local equipButton = Instance.new("TextButton")
	equipButton.Size = UDim2.new(1, -24, 0, 32)
	equipButton.Position = UDim2.new(0, 12, 1, -78)
	equipButton.BackgroundColor3 = Color3.fromRGB(45, 140, 45)
	equipButton.Text = "EQUIP"
	equipButton.TextColor3 = Color3.fromRGB(255, 255, 255)
	equipButton.TextSize = 12
	equipButton.Font = Enum.Font.GothamBold
	equipButton.Visible = false
	equipButton.Parent = detailsContent
	
	local equipCorner = Instance.new("UICorner")
	equipCorner.CornerRadius = UDim.new(0, 6)
	equipCorner.Parent = equipButton
	
	local dropButton = Instance.new("TextButton")
	dropButton.Size = UDim2.new(1, -24, 0, 26)
	dropButton.Position = UDim2.new(0, 12, 1, -38)
	dropButton.BackgroundColor3 = Color3.fromRGB(140, 65, 25)
	dropButton.Text = "DROP"
	dropButton.TextColor3 = Color3.fromRGB(255, 255, 255)
	dropButton.TextSize = 11
	dropButton.Font = Enum.Font.GothamBold
	dropButton.Visible = false
	dropButton.Parent = detailsContent
	
	local dropCorner = Instance.new("UICorner")
	dropCorner.CornerRadius = UDim.new(0, 6)
	dropCorner.Parent = dropButton
	
	local noSelectionText = Instance.new("TextLabel")
	noSelectionText.Size = UDim2.new(1, -20, 0, 60)
	noSelectionText.Position = UDim2.new(0.5, -90, 0.5, -30)
	noSelectionText.BackgroundTransparency = 1
	noSelectionText.Text = "Select an item to view details"
	noSelectionText.TextColor3 = Color3.fromRGB(140, 140, 145)
	noSelectionText.TextSize = 12
	noSelectionText.Font = Enum.Font.Gotham
	noSelectionText.TextWrapped = true
	noSelectionText.Parent = details

	-- ============================================
	-- UPGRADES TAB SETUP
	-- ============================================
	local upgradesContainer = Instance.new("Frame")
	upgradesContainer.Name = "UpgradesContainer"
	upgradesContainer.Size = UDim2.new(1, -30, 1, -60)
	upgradesContainer.Position = UDim2.new(0, 15, 0, 50)
	upgradesContainer.BackgroundTransparency = 1
	upgradesContainer.Visible = false
	upgradesContainer.Parent = mainFrame

	local upgradesLayout = Instance.new("UIListLayout")
	upgradesLayout.FillDirection = Enum.FillDirection.Horizontal
	upgradesLayout.HorizontalAlignment = Enum.HorizontalAlignment.Center
	upgradesLayout.VerticalAlignment = Enum.VerticalAlignment.Center
	upgradesLayout.Padding = UDim.new(0, 20)
	upgradesLayout.Parent = upgradesContainer

	local function createUpgradeCard(titleText, descText, cost, attributeName, upgradeType)
		local card = Instance.new("Frame")
		card.Size = UDim2.new(0, 220, 0, 200)
		card.BackgroundColor3 = Color3.fromRGB(25, 25, 30)
		card.BackgroundTransparency = 0.3
		card.Parent = upgradesContainer

		local cardCorner = Instance.new("UICorner")
		cardCorner.CornerRadius = UDim.new(0, 8)
		cardCorner.Parent = card

		local cardStroke = Instance.new("UIStroke")
		cardStroke.Thickness = 1.5
		cardStroke.Color = Color3.fromRGB(60, 60, 65)
		cardStroke.Parent = card

		local titleLbl = Instance.new("TextLabel")
		titleLbl.Size = UDim2.new(1, 0, 0, 35)
		titleLbl.Position = UDim2.new(0, 0, 0, 10)
		titleLbl.BackgroundTransparency = 1
		titleLbl.Text = titleText
		titleLbl.TextColor3 = Color3.fromRGB(255, 215, 0)
		titleLbl.Font = Enum.Font.GothamBold
		titleLbl.TextSize = 13
		titleLbl.Parent = card

		local descLbl = Instance.new("TextLabel")
		descLbl.Size = UDim2.new(1, -20, 0, 70)
		descLbl.Position = UDim2.new(0, 10, 0, 45)
		descLbl.BackgroundTransparency = 1
		descLbl.Text = descText
		descLbl.TextColor3 = Color3.fromRGB(200, 200, 205)
		descLbl.Font = Enum.Font.Gotham
		descLbl.TextSize = 10
		descLbl.TextWrapped = true
		descLbl.Parent = card

		local costLbl = Instance.new("TextLabel")
		costLbl.Size = UDim2.new(1, 0, 0, 25)
		costLbl.Position = UDim2.new(0, 0, 0, 115)
		costLbl.BackgroundTransparency = 1
		costLbl.Text = "Cost: " .. cost .. " 🧠"
		costLbl.TextColor3 = Color3.fromRGB(0, 200, 255)
		costLbl.Font = Enum.Font.GothamBold
		costLbl.TextSize = 12
		costLbl.Parent = card

		local buyBtn = Instance.new("TextButton")
		buyBtn.Size = UDim2.new(0, 160, 0, 32)
		buyBtn.Position = UDim2.new(0.5, -80, 1, -45)
		buyBtn.BackgroundColor3 = Color3.fromRGB(45, 140, 45)
		buyBtn.Text = "BUY"
		buyBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
		buyBtn.Font = Enum.Font.GothamBold
		buyBtn.TextSize = 11
		buyBtn.Parent = card

		local buyBtnCorner = Instance.new("UICorner")
		buyBtnCorner.CornerRadius = UDim.new(0, 6)
		buyBtnCorner.Parent = buyBtn

		local function updateState()
			local owned = player:GetAttribute(attributeName) == true
			if owned then
				buyBtn.BackgroundColor3 = Color3.fromRGB(80, 80, 80)
				buyBtn.Text = "✓ PURCHASED"
				buyBtn.Active = false
			else
				buyBtn.BackgroundColor3 = Color3.fromRGB(45, 140, 45)
				buyBtn.Text = "BUY"
				buyBtn.Active = true
			end
		end

		player:GetAttributeChangedSignal(attributeName):Connect(updateState)
		updateState()

		buyBtn.MouseButton1Click:Connect(function()
			if not player:GetAttribute(attributeName) then
				ReplicatedStorage:WaitForChild("EggUpgradeRequest"):FireServer(upgradeType)
			end
		end)
	end

	createUpgradeCard("⚡ Growth Speed", "Double the speed your seeds grow! (10s -> 5s)", 100, "GrowthSpeedUpgrade", "Speed")
	createUpgradeCard("🧠 Double Rewards", "Get 2x money from hatching and passive BPS!", 200, "DoubleRewardsUpgrade", "Rewards")

	-- Toggle tabs actions
	tabInventory.MouseButton1Click:Connect(function()
		tabInventory.BackgroundColor3 = Color3.fromRGB(35, 35, 40)
		tabInventory.TextColor3 = Color3.fromRGB(255, 255, 255)
		tabInvStroke.Color = Color3.fromRGB(255, 215, 0)
		tabInvStroke.Thickness = 1.5

		tabUpgrades.BackgroundColor3 = Color3.fromRGB(20, 20, 25)
		tabUpgrades.TextColor3 = Color3.fromRGB(180, 180, 185)
		tabUpStroke.Color = Color3.fromRGB(50, 50, 55)
		tabUpStroke.Thickness = 1

		listContainer.Visible = true
		details.Visible = true
		upgradesContainer.Visible = false
	end)

	tabUpgrades.MouseButton1Click:Connect(function()
		tabUpgrades.BackgroundColor3 = Color3.fromRGB(35, 35, 40)
		tabUpgrades.TextColor3 = Color3.fromRGB(255, 255, 255)
		tabUpStroke.Color = Color3.fromRGB(255, 215, 0)
		tabUpStroke.Thickness = 1.5

		tabInventory.BackgroundColor3 = Color3.fromRGB(20, 20, 25)
		tabInventory.TextColor3 = Color3.fromRGB(180, 180, 185)
		tabInvStroke.Color = Color3.fromRGB(50, 50, 55)
		tabInvStroke.Thickness = 1

		listContainer.Visible = false
		details.Visible = false
		upgradesContainer.Visible = true
	end)
	
	local selectedTool = nil
	
	-- Helper to setup dynamic ViewportFrame
	local function setupViewport(viewportFrame, tool)
		viewportFrame:ClearAllChildren()
		
		-- Configure lighting properties so models are bright and visible!
		viewportFrame.Ambient = Color3.fromRGB(240, 240, 240)
		viewportFrame.LightColor = Color3.fromRGB(255, 255, 255)
		viewportFrame.LightDirection = Vector3.new(1, -1, 1.2)
		
		local worldModel = Instance.new("WorldModel")
		worldModel.Parent = viewportFrame
		
		local visualClone = nil
		if tool.Name == "DragonEgg" then
			local rarityName = tool:GetAttribute("Rarity") or "Common"
			local templateName = "DragonEggTemplate"
			if rarityName == "Meowl" then
				templateName = "MeowlTemplate"
			elseif rarityName == "StrawberryElephant" then
				templateName = "StrawberryElephantTemplate"
			elseif rarityName == "OGToilet" then
				templateName = "OGToiletTemplate"
			end
			
			local template = ReplicatedStorage:FindFirstChild(templateName)
			if template then
				visualClone = template:Clone()
				if visualClone:IsA("Model") then
					visualClone:PivotTo(CFrame.new(0, 0, 0))
					for _, part in ipairs(visualClone:GetDescendants()) do
						if part:IsA("BasePart") then
							part.Anchored = true
						end
					end
				else
					visualClone.Position = Vector3.new(0, 0, 0)
					visualClone.Anchored = true
					
					-- Color the Lego egg parts according to its rarity
					local rarityInfo = Rarities[rarityName] or Rarities.Common
					visualClone.Color = rarityInfo.EggColor
					visualClone.Material = rarityInfo.Material
					for _, child in ipairs(visualClone:GetDescendants()) do
						if child:IsA("BasePart") and (child.Name == "LegoEggPart" or child.Name == "LegoStud") then
							child.Color = rarityInfo.EggColor
							child.Material = rarityInfo.Material
						end
					end
				end
			else
				visualClone = tool:FindFirstChild("Handle") and tool.Handle:Clone()
				if visualClone then
					if visualClone:IsA("Model") then
						visualClone:PivotTo(CFrame.new(0, 0, 0))
					else
						visualClone.Position = Vector3.new(0, 0, 0)
					end
					for _, part in ipairs(visualClone:GetDescendants()) do
						if part:IsA("BasePart") then
							part.Anchored = true
						end
					end
				end
			end
		elseif tool.Name == "TinyDragon" then
			local rarityName = tool:GetAttribute("Rarity") or "Common"
			local templateName = "TinyDragonTemplate"
			if rarityName == "Meowl" then
				templateName = "MeowlTemplate"
			elseif rarityName == "StrawberryElephant" then
				templateName = "StrawberryElephantTemplate"
			elseif rarityName == "OGToilet" then
				templateName = "OGToiletTemplate"
			end
			
			local template = ReplicatedStorage:FindFirstChild(templateName)
			if template then
				visualClone = template:Clone()
				visualClone:PivotTo(CFrame.new(0, -0.2, 0)) -- center slightly lower for viewport
				for _, part in ipairs(visualClone:GetDescendants()) do
					if part:IsA("BasePart") then
						part.Anchored = true
					end
				end
			end
		end
		
		if not visualClone then return end
		visualClone.Parent = worldModel
		
		local camera = Instance.new("Camera")
		camera.FieldOfView = 45
		viewportFrame.CurrentCamera = camera
		camera.Parent = viewportFrame
		
		-- Use robust hardcoded values to guarantee the model is framed perfectly and visible!
		if tool.Name == "DragonEgg" then
			camera.CFrame = CFrame.new(Vector3.new(0, 0.4, 3.0), Vector3.new(0, 0, 0))
		elseif tool.Name == "TinyDragon" then
			camera.CFrame = CFrame.new(Vector3.new(0, 0.8, 4.2), Vector3.new(0, 0.1, 0))
		else
			camera.CFrame = CFrame.new(Vector3.new(0, 0, 2.2), Vector3.new(0, 0, 0))
		end
		
		task.spawn(function()
			local angle = 0
			while viewportFrame and viewportFrame.Parent do
				angle = (angle + 1) % 360
				if visualClone and visualClone.Parent then
					if visualClone:IsA("Model") then
						visualClone:PivotTo(CFrame.new(0, -0.2, 0) * CFrame.Angles(0, math.rad(angle), 0))
					else
						visualClone.CFrame = CFrame.new(0, 0, 0) * CFrame.Angles(0, math.rad(angle), 0)
					end
				end
				task.wait(0.03)
			end
		end)
	end
	
	local function updateDetails(tool)
		selectedTool = tool
		if not tool then
			noSelectionText.Visible = true
			detailsContent.Visible = false
			return
		end
		
		noSelectionText.Visible = false
		detailsContent.Visible = true
		
		setupViewport(detailsViewport, tool)
		
		local rarityName = tool:GetAttribute("Rarity") or "Common"
		local color = RarityUIColors[rarityName] or Color3.fromRGB(255, 255, 255)
		
		-- Format display name
		local displayName = ""
		if tool.Name == "DragonEgg" then
			displayName = rarityName .. " Dragon Egg"
		elseif tool.Name == "TinyDragon" then
			displayName = rarityName .. " Tiny Dragon"
		else
			displayName = tool.Name
		end
		
		detailsName.Text = displayName
		detailsRarity.Text = rarityName:upper()
		detailsRarity.TextColor3 = color
		
		-- Equip/Unequip Toggle text and color
		local isEquipped = (tool.Parent == character)
		if isEquipped then
			equipButton.Text = "UNEQUIP"
			equipButton.BackgroundColor3 = Color3.fromRGB(180, 50, 50)
		else
			equipButton.Text = "EQUIP"
			equipButton.BackgroundColor3 = Color3.fromRGB(45, 140, 45)
		end
		
		equipButton.Visible = true
		dropButton.Visible = true
	end
	
	-- REBUILD AND SYNC EVERYTHING
	local function refreshUIAndHotbar()
		-- 1. Scan tools in Backpack and Character
		local tools = {}
		
		for _, child in ipairs(character:GetChildren()) do
			if child:IsA("Tool") and (child.Name == "DragonEgg" or child.Name == "TinyDragon") then
				table.insert(tools, child)
			end
		end
		
		local backpack = player:FindFirstChild("Backpack")
		if backpack then
			for _, child in ipairs(backpack:GetChildren()) do
				if child:IsA("Tool") and (child.Name == "DragonEgg" or child.Name == "TinyDragon") then
					table.insert(tools, child)
				end
			end
		end
		
		print("[Client] refreshUIAndHotbar scanned " .. tostring(#tools) .. " valid tools. (TinyDragon / DragonEgg)")
		for idx, tool in ipairs(tools) do
			print("  Tool " .. idx .. ": " .. tostring(tool.Name) .. " | Parent: " .. tostring(tool.Parent.Name))
		end
		
		hotbarTools = tools -- Save global reference for hotkeys
		
		-- 2. Update Hotbar slots (1 to 5)
		for i = 1, 5 do
			local slot = slotButtons[i]
			local tool = tools[i]
			
			if tool then
				local rarityName = tool:GetAttribute("Rarity") or "Common"
				local color = RarityUIColors[rarityName] or Color3.fromRGB(255, 255, 255)
				local isEquipped = (tool.Parent == character)
				
				slot.viewport.Visible = true
				setupViewport(slot.viewport, tool)
				
				slot.numLabel.TextColor3 = Color3.fromRGB(255, 255, 255)
				
				if isEquipped then
					slot.button.BackgroundColor3 = Color3.fromRGB(35, 35, 45)
					slot.button.BackgroundTransparency = 0.1
					slot.stroke.Color = Color3.fromRGB(255, 215, 0) -- Gold glowing equipped border
					slot.stroke.Thickness = 2.5
				else
					slot.button.BackgroundColor3 = Color3.fromRGB(20, 20, 25)
					slot.button.BackgroundTransparency = 0.3
					slot.stroke.Color = color
					slot.stroke.Thickness = 1.5
				end
			else
				-- Empty slot style
				slot.viewport.Visible = false
				slot.viewport:ClearAllChildren()
				slot.numLabel.TextColor3 = Color3.fromRGB(100, 100, 105)
				slot.button.BackgroundColor3 = Color3.fromRGB(10, 10, 12)
				slot.button.BackgroundTransparency = 0.5
				slot.stroke.Color = Color3.fromRGB(45, 45, 50)
				slot.stroke.Thickness = 1
			end
		end
		
		-- 3. Update Inventory panel list if visible
		if mainFrame.Visible then
			for _, child in ipairs(scroll:GetChildren()) do
				if not child:IsA("UIGridLayout") then
					child:Destroy()
				end
			end
			
			local rowCount = math.ceil(#tools / 3)
			scroll.CanvasSize = UDim2.new(0, 0, 0, rowCount * 125 + 10)
			
			if #tools == 0 then
				local emptyLabel = Instance.new("TextLabel")
				emptyLabel.Size = UDim2.new(1, 0, 1, 0)
				emptyLabel.BackgroundTransparency = 1
				emptyLabel.Text = "Your inventory is empty!"
				emptyLabel.TextColor3 = Color3.fromRGB(150, 150, 155)
				emptyLabel.TextSize = 12
				emptyLabel.Parent = scroll
				
				updateDetails(nil)
			else
				-- Re-select tool if it still exists
				local stillExists = false
				if selectedTool then
					for _, t in ipairs(tools) do
						if t == selectedTool then
							stillExists = true
							break
						end
					end
				end
				if not stillExists then
					selectedTool = nil
					updateDetails(nil)
				else
					updateDetails(selectedTool)
				end
				
				for idx, tool in ipairs(tools) do
					local rarityName = tool:GetAttribute("Rarity") or "Common"
					local color = RarityUIColors[rarityName] or Color3.fromRGB(255, 255, 255)
					
					local itemButton = Instance.new("TextButton")
					itemButton.Name = "ItemCard_" .. idx
					itemButton.Text = ""
					itemButton.BackgroundColor3 = Color3.fromRGB(24, 24, 28)
					itemButton.BorderSizePixel = 0
					itemButton.LayoutOrder = idx
					itemButton.Parent = scroll
					
					local itemCorner = Instance.new("UICorner")
					itemCorner.CornerRadius = UDim.new(0, 8)
					itemCorner.Parent = itemButton
					
					local itemStroke = Instance.new("UIStroke")
					itemStroke.Thickness = 1.5
					itemStroke.Color = color
					itemStroke.Parent = itemButton
					
					local vp = Instance.new("ViewportFrame")
					vp.Size = UDim2.new(1, -10, 1, -30)
					vp.Position = UDim2.new(0, 5, 0, 5)
					vp.BackgroundTransparency = 1
					vp.Parent = itemButton
					setupViewport(vp, tool)
					
					local lbl = Instance.new("TextLabel")
					lbl.Size = UDim2.new(1, -6, 0, 20)
					lbl.Position = UDim2.new(0, 3, 1, -22)
					lbl.BackgroundTransparency = 1
					
					local shortName = ""
					if tool.Name == "DragonEgg" then
						shortName = rarityName .. " Egg"
					elseif tool.Name == "TinyDragon" then
						shortName = rarityName .. " Dragon"
					else
						shortName = tool.Name
					end
					lbl.Text = shortName
					lbl.TextColor3 = Color3.fromRGB(220, 220, 225)
					lbl.TextSize = 9
					lbl.Font = Enum.Font.GothamBold
					lbl.Parent = itemButton
					
					local isEquipped = (tool.Parent == character)
					if isEquipped then
						local equippedBadge = Instance.new("Frame")
						equippedBadge.Size = UDim2.new(0, 14, 0, 14)
						equippedBadge.Position = UDim2.new(1, -19, 0, 5)
						equippedBadge.BackgroundColor3 = Color3.fromRGB(45, 180, 45)
						equippedBadge.BorderSizePixel = 0
						equippedBadge.Parent = itemButton
						
						local badgeCorner = Instance.new("UICorner")
						badgeCorner.CornerRadius = UDim.new(1, 0)
						badgeCorner.Parent = equippedBadge
						
						local badgeTxt = Instance.new("TextLabel")
						badgeTxt.Size = UDim2.new(1, 0, 1, 0)
						badgeTxt.BackgroundTransparency = 1
						badgeTxt.Text = "E"
						badgeTxt.TextColor3 = Color3.fromRGB(255, 255, 255)
						badgeTxt.TextSize = 8
						badgeTxt.Font = Enum.Font.GothamBold
						badgeTxt.Parent = equippedBadge
						
						itemStroke.Thickness = 2.5
					end
					
					if tool == selectedTool then
						itemButton.BackgroundColor3 = Color3.fromRGB(35, 35, 42)
						itemStroke.Color = Color3.fromRGB(255, 255, 255)
					end
					
					itemButton.MouseButton1Click:Connect(function()
						updateDetails(tool)
						refreshUIAndHotbar()
					end)
				end
			end
		end
	end
	
	-- Button Actions inside Inventory Panel
	equipButton.MouseButton1Click:Connect(function()
		if not selectedTool then return end
		local hum = character:FindFirstChildWhichIsA("Humanoid")
		if not hum then return end
		
		if selectedTool.Parent == character then
			hum:UnequipTools()
			local bp = player:FindFirstChild("Backpack")
			if bp then selectedTool.Parent = bp end
		else
			hum:UnequipTools()
			hum:EquipTool(selectedTool)
		end
		refreshUIAndHotbar()
	end)
	
	dropButton.MouseButton1Click:Connect(function()
		if not selectedTool then return end
		local hum = character:FindFirstChildWhichIsA("Humanoid")
		if not hum then return end
		
		if selectedTool.Parent ~= character then
			hum:UnequipTools()
			hum:EquipTool(selectedTool)
			task.wait(0.15)
		end
		
		local dropRequest = ReplicatedStorage:FindFirstChild("EggDropRequest")
		if dropRequest then
			dropRequest:FireServer()
		end
		refreshUIAndHotbar()
	end)
	
	-- Toggle main panel visibility
	toggleButton.MouseButton1Click:Connect(function()
		mainFrame.Visible = not mainFrame.Visible
		if mainFrame.Visible then
			refreshUIAndHotbar()
		end
	end)
	
	-- Keyboard Hotkeys (1-5) mapping
	local UserInputService = game:GetService("UserInputService")
	UserInputService.InputBegan:Connect(function(input, gameProcessed)
		if gameProcessed then return end
		local key = input.KeyCode
		local slotIndex = nil
		if key == Enum.KeyCode.One then slotIndex = 1
		elseif key == Enum.KeyCode.Two then slotIndex = 2
		elseif key == Enum.KeyCode.Three then slotIndex = 3
		elseif key == Enum.KeyCode.Four then slotIndex = 4
		elseif key == Enum.KeyCode.Five then slotIndex = 5
		end
		
		if slotIndex then
			local tool = hotbarTools[slotIndex]
			if tool then
				local hum = character:FindFirstChildWhichIsA("Humanoid")
				if hum then
					if tool.Parent == character then
						hum:UnequipTools()
						local bp = player:FindFirstChild("Backpack")
						if bp then tool.Parent = bp end
					else
						hum:UnequipTools()
						hum:EquipTool(tool)
					end
				end
			end
		end
	end)
	
	-- Sync Events (wrapped in a non-blocking thread so UI elements initialize instantly)
	task.spawn(function()
		local backpack = player:WaitForChild("Backpack", 10)
		if not backpack then
			warn("[Client] Backpack not found after 10 seconds, retrying...")
			backpack = player:FindFirstChildOfClass("Backpack")
			if not backpack then
				backpack = player:WaitForChild("Backpack")
			end
		end
		
		local conns = {}
		local function connectEvents()
			for _, conn in ipairs(conns) do
				conn:Disconnect()
			end
			conns = {}
			
			if backpack then
				table.insert(conns, backpack.ChildAdded:Connect(refreshUIAndHotbar))
				table.insert(conns, backpack.ChildRemoved:Connect(refreshUIAndHotbar))
			end
			if character then
				table.insert(conns, character.ChildAdded:Connect(refreshUIAndHotbar))
				table.insert(conns, character.ChildRemoved:Connect(refreshUIAndHotbar))
			end
		end
		
		connectEvents()
		
		player.CharacterAdded:Connect(function(newChar)
			character = newChar
			backpack = player:WaitForChild("Backpack", 10) or player:FindFirstChildOfClass("Backpack")
			connectEvents()
			refreshUIAndHotbar()
		end)
		
		-- Connect events for the initial session character and backpack
		connectEvents()
		
		-- Sync when templates replicate to ReplicatedStorage dynamically
		local templateConn = ReplicatedStorage.ChildAdded:Connect(function(child)
			if child.Name == "TinyDragonTemplate" or child.Name == "DragonEggTemplate" then
				print("[Client] Template replicated: " .. child.Name .. ". Refreshing UI...")
				refreshUIAndHotbar()
			end
		end)
		
		refreshUIAndHotbar()
	end)
end

-- Helper function to setup cinematic camera effects (subtle vignette and film grain)
local function setupCameraEffectsUI()
	local cameraGuiName = "CustomCameraEffectsGui"
	local existing = playerGui:FindFirstChild(cameraGuiName)
	if existing then existing:Destroy() end
	
	local screenGui = Instance.new("ScreenGui")
	screenGui.Name = cameraGuiName
	screenGui.ResetOnSpawn = false
	screenGui.IgnoreGuiInset = true -- Ensures it covers the entire viewport including topbar
	screenGui.DisplayOrder = -999 -- Render behind other interactive GUIs so it does not block clicks
	
	-- 1. Very subtle Vignette Effect (Dark edges)
	local vignette = Instance.new("ImageLabel")
	vignette.Name = "Vignette"
	vignette.Size = UDim2.new(1, 0, 1, 0)
	vignette.Position = UDim2.new(0, 0, 0, 0)
	vignette.BackgroundTransparency = 1
	vignette.Active = false
	vignette.Selectable = false
	vignette.Image = "rbxassetid://257643900" -- Standard Roblox vignette texture
	vignette.ImageColor3 = Color3.fromRGB(0, 0, 0)
	vignette.ImageTransparency = 0.85 -- Softer vignette edges for pleasant visual frame
	vignette.ScaleType = Enum.ScaleType.Stretch
	vignette.Parent = screenGui
	
	-- 2. Very subtle Film Grain Effect (Tiled noise)
	local filmGrain = Instance.new("ImageLabel")
	filmGrain.Name = "FilmGrain"
	filmGrain.Size = UDim2.new(1, 0, 1, 0)
	filmGrain.Position = UDim2.new(0, 0, 0, 0)
	filmGrain.BackgroundTransparency = 1
	filmGrain.Active = false
	filmGrain.Selectable = false
	filmGrain.Image = "rbxassetid://10747425126" -- Clean noise texture
	filmGrain.ImageColor3 = Color3.fromRGB(255, 255, 255)
	filmGrain.ImageTransparency = 0.988 -- Virtually invisible grain for premium texture without noise
	filmGrain.ScaleType = Enum.ScaleType.Tile
	filmGrain.TileSize = UDim2.new(0, 256, 0, 256) -- Small grid tiling for crisp grain resolution
	filmGrain.Parent = screenGui
	
	screenGui.Parent = playerGui
end

-- Initialize inventory and hotbar UI
setupInventoryAndHotbarUI()
setupCameraEffectsUI()

-- ============================================
-- SIMULATOR TRACKING, BPS STATS, WEATHER & LIGHTING EFFECTS
-- ============================================
local function getPlayerBPS()
	local activeBPS = 0
	local gardenArea = workspace:FindFirstChild("GardenArea")
	if gardenArea then
		for _, plot in ipairs(gardenArea:GetChildren()) do
			local pet = plot:FindFirstChild("HatchedPetBlock")
			if pet and pet:GetAttribute("Owner") == player.Name then
				local stage = pet:GetAttribute("Stage") or 2
				local rarityName = pet:GetAttribute("Rarity") or "Common"
				local mutation = pet:GetAttribute("Mutation") or "None"
				
				-- Base BPS values
				local baseBPS = {
					[2] = 1,
					[3] = 4,
					[4] = 12,
					[5] = 30,
					[6] = 80,
					[7] = 250
				}
				local petBPS = baseBPS[stage] or 1
				
				-- Multipliers
				local Rarities = {
					Common = { Multiplier = 1 },
					Rare = { Multiplier = 2 },
					Epic = { Multiplier = 5 },
					Legendary = { Multiplier = 15 },
					Meowl = { Multiplier = 50 },
					StrawberryElephant = { Multiplier = 150 },
					OGToilet = { Multiplier = 500 }
				}
				local rarityMult = Rarities[rarityName] and Rarities[rarityName].Multiplier or 1
				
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
				
				local weatherMult = 1
				local activeWeather = workspace:GetAttribute("ActiveWeather") or "Sunny"
				if activeWeather == "Storm" then
					weatherMult = 5
				elseif activeWeather == "BloodMoon" then
					weatherMult = 2
				end
				
				local finalBPS = petBPS * rarityMult * mutMultiplier * rebirthMultiplier * weatherMult
				if player:GetAttribute("DoubleRewardsUpgrade") then
					finalBPS = finalBPS * 2
				end
				local activeEvent = workspace:GetAttribute("ActiveEvent") or "Clear Skies"
				if activeEvent == "Double Money Boost" then
					finalBPS = finalBPS * 2
				end
				
				activeBPS = activeBPS + math.floor(finalBPS)
			end
		end
	end
	return activeBPS
end

-- Create the floating stats UI at top center of screen
local statsBar = Instance.new("Frame")
statsBar.Name = "CustomStatsBar"
statsBar.Size = UDim2.new(0, 360, 0, 42)
statsBar.Position = UDim2.new(0.5, -180, 0, 15)
statsBar.BackgroundColor3 = Color3.fromRGB(15, 15, 20)
statsBar.BackgroundTransparency = 0.3
statsBar.BorderSizePixel = 0
statsBar.Parent = playerGui:WaitForChild("CustomInventoryGui")

local statsCorner = Instance.new("UICorner")
statsCorner.CornerRadius = UDim.new(0, 10)
statsCorner.Parent = statsBar

local statsStroke = Instance.new("UIStroke")
statsStroke.Thickness = 1.5
statsStroke.Color = Color3.fromRGB(80, 80, 85)
statsStroke.Parent = statsBar

local statsLabel = Instance.new("TextLabel")
statsLabel.Size = UDim2.new(1, 0, 1, 0)
statsLabel.BackgroundTransparency = 1
statsLabel.Text = "🧠 Loading...  ⚡ Loading...  (+0 BPS)"
statsLabel.TextColor3 = Color3.fromRGB(255, 255, 255)
statsLabel.Font = Enum.Font.GothamBold
statsLabel.TextSize = 13
statsLabel.Parent = statsBar

task.spawn(function()
	local stats = player:WaitForChild("leaderstats", 10)
	local brainrot = stats and stats:WaitForChild("Brainrot", 5)
	local rebirths = stats and stats:WaitForChild("Rebirths", 5)
	
	while statsBar and statsBar.Parent do
		task.wait(0.5)
		local brVal = brainrot and brainrot.Value or 0
		local rbVal = rebirths and rebirths.Value or 0
		local currentBPS = getPlayerBPS()
		
		local function formatNumber(val)
			if val >= 1000000 then
				return string.format("%.1fM", val / 1000000)
			elseif val >= 1000 then
				return string.format("%.1fk", val / 1000)
			else
				return tostring(val)
			end
		end
		
		statsLabel.Text = "🧠 " .. formatNumber(brVal) .. "   ⚡ Rebirths: " .. rbVal .. "   (" .. (currentBPS > 0 and "+" or "") .. formatNumber(currentBPS) .. "/s)"
	end
end)

local function showWeatherBanner(weatherName)
	local parentGui = playerGui:FindFirstChild("CustomInventoryGui")
	if not parentGui then return end
	
	local oldBanner = parentGui:FindFirstChild("WeatherBanner")
	if oldBanner then oldBanner:Destroy() end
	
	local banner = Instance.new("Frame")
	banner.Name = "WeatherBanner"
	banner.Size = UDim2.new(0, 480, 0, 50)
	banner.Position = UDim2.new(0.5, -240, 0, -60) -- Starts offscreen
	banner.BorderSizePixel = 0
	banner.Parent = parentGui
	
	local bannerCorner = Instance.new("UICorner")
	bannerCorner.CornerRadius = UDim.new(0, 10)
	bannerCorner.Parent = banner
	
	local bannerStroke = Instance.new("UIStroke")
	bannerStroke.Thickness = 2
	bannerStroke.Color = Color3.fromRGB(255, 255, 255)
	bannerStroke.Parent = banner
	
	local label = Instance.new("TextLabel")
	label.Size = UDim2.new(1, 0, 1, 0)
	label.BackgroundTransparency = 1
	label.TextColor3 = Color3.fromRGB(255, 255, 255)
	label.Font = Enum.Font.GothamBold
	label.TextSize = 13
	label.Parent = banner
	
	-- Configure visuals based on weather event
	if weatherName == "Sunny" then
		banner.BackgroundColor3 = Color3.fromRGB(45, 140, 45)
		label.Text = "☀️ CLEAR SKIES\nNormal growth and earnings are active."
	elseif weatherName == "Storm" then
		banner.BackgroundColor3 = Color3.fromRGB(30, 80, 150)
		label.Text = "⛈️ BRAINROT STORM IN EFFECT\n5x growth speed and BPS earnings! ⚡"
	elseif weatherName == "MeteorShower" then
		banner.BackgroundColor3 = Color3.fromRGB(120, 45, 150)
		label.Text = "☄️ METEOR SHOWER DETECTED\nRare mutation chances are tripled! 🌟"
	elseif weatherName == "BloodMoon" then
		banner.BackgroundColor3 = Color3.fromRGB(150, 25, 25)
		label.Text = "🌕 BLOOD MOON RISEN\nBPS is doubled and Corrupted/Toxic mutations tripled!"
	elseif weatherName == "RainbowRain" then
		banner.BackgroundColor3 = Color3.fromRGB(180, 120, 45)
		label.Text = "🌈 RAINBOW RAIN FALLING\nRainbow and Golden mutation rates are tripled!"
	elseif weatherName == "CosmicEvent" then
		banner.BackgroundColor3 = Color3.fromRGB(150, 45, 120)
		label.Text = "🌌 COSMIC STORM DECLARED\nGalaxy mutation rates are tripled!"
	end
	
	-- Slide down animation
	banner:TweenPosition(UDim2.new(0.5, -240, 0, 70), "Out", "Quad", 0.5, true)
	
	task.spawn(function()
		task.wait(4.5)
		if banner and banner.Parent then
			banner:TweenPosition(UDim2.new(0.5, -240, 0, -60), "In", "Quad", 0.5, true, function()
				banner:Destroy()
			end)
		end
	end)
end

local function applyWeatherLighting(weatherName)
	local Lighting = game:GetService("Lighting")
	local ambient = Color3.fromRGB(75, 75, 80)
	local shift = Color3.fromRGB(255, 246, 235)
	
	if weatherName == "Storm" then
		ambient = Color3.fromRGB(35, 55, 35)
		shift = Color3.fromRGB(100, 200, 100)
	elseif weatherName == "MeteorShower" then
		ambient = Color3.fromRGB(55, 40, 70)
		shift = Color3.fromRGB(180, 100, 255)
	elseif weatherName == "BloodMoon" then
		ambient = Color3.fromRGB(80, 20, 20)
		shift = Color3.fromRGB(255, 50, 50)
	elseif weatherName == "RainbowRain" then
		ambient = Color3.fromRGB(75, 75, 75)
		shift = Color3.fromRGB(240, 220, 200)
	elseif weatherName == "CosmicEvent" then
		ambient = Color3.fromRGB(30, 30, 75)
		shift = Color3.fromRGB(140, 100, 255)
	end
	
	TweenService:Create(Lighting, TweenInfo.new(1.5), {
		Ambient = ambient,
		ColorShift_Top = shift
	}):Play()
end

local weatherChangedEvent = ReplicatedStorage:WaitForChild("WeatherEventChanged", 5)
if weatherChangedEvent then
	weatherChangedEvent.OnClientEvent:Connect(function(weatherName)
		showWeatherBanner(weatherName)
		applyWeatherLighting(weatherName)
	end)
end

-- ============================================
-- OFFLINE EARNINGS WELCOME POPUP
-- ============================================
local function getOrCreateScreenGui()
	local sg = playerGui:FindFirstChild("CustomInventoryGui")
	if not sg then
		sg = Instance.new("ScreenGui")
		sg.Name = "CustomInventoryGui"
		sg.ResetOnSpawn = false
		sg.DisplayOrder = 100
		sg.Parent = playerGui
	end
	return sg
end

local function showOfflineEarningsPopup(secondsOffline, earnings)
	local sg = getOrCreateScreenGui()
	
	local popup = Instance.new("Frame")
	popup.Name = "OfflineEarningsPopup"
	popup.Size = UDim2.new(0, 360, 0, 220)
	popup.Position = UDim2.new(0.5, -180, 0, -250) -- Start offscreen top
	popup.BackgroundColor3 = Color3.fromRGB(20, 20, 25)
	popup.BorderSizePixel = 0
	popup.Parent = sg

	local popupCorner = Instance.new("UICorner")
	popupCorner.CornerRadius = UDim.new(0, 12)
	popupCorner.Parent = popup

	local popupStroke = Instance.new("UIStroke")
	popupStroke.Thickness = 2
	popupStroke.Color = Color3.fromRGB(0, 200, 255) -- Vibrant Cyan
	popupStroke.Parent = popup

	local title = Instance.new("TextLabel")
	title.Size = UDim2.new(1, 0, 0, 45)
	title.BackgroundTransparency = 1
	title.Text = "🧠 WELCOME BACK!"
	title.TextColor3 = Color3.fromRGB(0, 200, 255)
	title.Font = Enum.Font.GothamBold
	title.TextSize = 18
	title.Parent = popup

	local desc = Instance.new("TextLabel")
	desc.Size = UDim2.new(1, -30, 0, 90)
	desc.Position = UDim2.new(0, 15, 0, 45)
	desc.BackgroundTransparency = 1
	local hours = math.floor(secondsOffline / 3600 * 10) / 10
	desc.Text = string.format("You were away for %.1f hours!\n\nYour garden pets generated:\n<b><font color='rgb(255,215,0)'>%s 🧠</font></b>\n(Earned at 50%% offline efficiency)", hours, tostring(earnings))
	desc.RichText = true
	desc.TextColor3 = Color3.fromRGB(230, 230, 235)
	desc.Font = Enum.Font.GothamMedium
	desc.TextSize = 13
	desc.TextWrapped = true
	desc.Parent = popup

	local acceptBtn = Instance.new("TextButton")
	acceptBtn.Size = UDim2.new(0, 160, 0, 36)
	acceptBtn.Position = UDim2.new(0.5, -80, 1, -50)
	acceptBtn.BackgroundColor3 = Color3.fromRGB(0, 200, 255)
	acceptBtn.Text = "AWESOME!"
	acceptBtn.TextColor3 = Color3.fromRGB(10, 10, 15)
	acceptBtn.Font = Enum.Font.GothamBold
	acceptBtn.TextSize = 13
	acceptBtn.Parent = popup

	local acceptCorner = Instance.new("UICorner")
	acceptCorner.CornerRadius = UDim.new(0, 8)
	acceptCorner.Parent = acceptBtn

	local welcomeSound = Instance.new("Sound")
	welcomeSound.SoundId = "rbxassetid://9114227184"
	welcomeSound.Volume = 0.7
	welcomeSound.Parent = popup
	welcomeSound:Play()

	popup:TweenPosition(UDim2.new(0.5, -180, 0.5, -110), "Out", "Back", 0.6, true)

	acceptBtn.MouseButton1Click:Connect(function()
		popup:TweenPosition(UDim2.new(0.5, -180, 0, -250), "In", "Quad", 0.4, true, function()
			popup:Destroy()
		end)
	end)
end

local showOfflineEarningsEvent = ReplicatedStorage:WaitForChild("ShowOfflineEarnings", 5)
if showOfflineEarningsEvent then
	showOfflineEarningsEvent.OnClientEvent:Connect(showOfflineEarningsPopup)
end

-- ============================================
-- GLOBAL EVENT COUNTDOWN HUD
-- ============================================
local activeEventHUD = Instance.new("Frame")
activeEventHUD.Name = "ActiveEventHUD"
activeEventHUD.Size = UDim2.new(0, 360, 0, 26)
activeEventHUD.Position = UDim2.new(0.5, -180, 0, 62)
activeEventHUD.BackgroundColor3 = Color3.fromRGB(20, 20, 25)
activeEventHUD.BackgroundTransparency = 0.3
activeEventHUD.BorderSizePixel = 0
activeEventHUD.Visible = false
activeEventHUD.Parent = getOrCreateScreenGui()

local hudCorner = Instance.new("UICorner")
hudCorner.CornerRadius = UDim.new(0, 6)
hudCorner.Parent = activeEventHUD

local hudStroke = Instance.new("UIStroke")
hudStroke.Thickness = 1
hudStroke.Color = Color3.fromRGB(80, 80, 85)
hudStroke.Parent = activeEventHUD

local hudLabel = Instance.new("TextLabel")
hudLabel.Size = UDim2.new(1, 0, 1, 0)
hudLabel.BackgroundTransparency = 1
hudLabel.TextColor3 = Color3.fromRGB(255, 255, 255)
hudLabel.Font = Enum.Font.GothamMedium
hudLabel.TextSize = 11
hudLabel.Text = "🍀 Event: None"
hudLabel.Parent = activeEventHUD

local eventTimer = 0
local currentEventName = "Clear Skies"

task.spawn(function()
	while true do
		task.wait(1.0)
		if eventTimer > 0 then
			eventTimer = eventTimer - 1
		end
		
		local mins = math.floor(eventTimer / 60)
		local secs = eventTimer % 60
		local timeStr = string.format("%d:%02d", mins, secs)
		
		if currentEventName == "Clear Skies" then
			activeEventHUD.Visible = false
		else
			activeEventHUD.Visible = true
			if currentEventName == "Double Money Boost" then
				hudLabel.Text = "💸 2x MONEY BOOST! (Time: " .. timeStr .. ")"
				hudLabel.TextColor3 = Color3.fromRGB(124, 252, 0)
				hudStroke.Color = Color3.fromRGB(124, 252, 0)
			elseif currentEventName == "Lucky Mutation Boost" then
				hudLabel.Text = "🍀 LUCKY MUTATION! (Time: " .. timeStr .. ")"
				hudLabel.TextColor3 = Color3.fromRGB(255, 215, 0)
				hudStroke.Color = Color3.fromRGB(255, 215, 0)
			else
				hudLabel.Text = "🌟 " .. currentEventName .. " (Time: " .. timeStr .. ")"
				hudLabel.TextColor3 = Color3.fromRGB(255, 255, 255)
				hudStroke.Color = Color3.fromRGB(80, 80, 85)
			end
		end
	end
end)

local globalEventChangedEvent = ReplicatedStorage:WaitForChild("GlobalEventChanged", 5)
if globalEventChangedEvent then
	globalEventChangedEvent.OnClientEvent:Connect(function(eventName)
		currentEventName = eventName
		eventTimer = 600
	end)
end

-- ============================================
-- CLIENT-SIDE TRADING INTERACTION & PANELS
-- ============================================
local tradeInviteRequest = ReplicatedStorage:WaitForChild("TradeInviteRequest", 5)
local tradeAction = ReplicatedStorage:WaitForChild("TradeAction", 5)
local ActiveTrades = {}

local RarityUIColors = {
	Common = Color3.fromRGB(120, 200, 80),
	Rare = Color3.fromRGB(0, 180, 255),
	Epic = Color3.fromRGB(255, 60, 0),
	Legendary = Color3.fromRGB(255, 215, 0),
	Meowl = Color3.fromRGB(150, 100, 220),
	StrawberryElephant = Color3.fromRGB(255, 120, 160),
	OGToilet = Color3.fromRGB(200, 200, 200),
	Divine = Color3.fromRGB(255, 223, 0)
}

local function openTradePanel(tradeId, otherPlayer)
	local sg = getOrCreateScreenGui()
	local existing = sg:FindFirstChild("ActiveTradePanel")
	if existing then existing:Destroy() end

	local tradePanel = Instance.new("Frame")
	tradePanel.Name = "ActiveTradePanel"
	tradePanel.Size = UDim2.new(0, 600, 0, 400)
	tradePanel.Position = UDim2.new(0.5, -300, 0.5, -200)
	tradePanel.BackgroundColor3 = Color3.fromRGB(15, 15, 20)
	tradePanel.BackgroundTransparency = 0.1
	tradePanel.BorderSizePixel = 0
	tradePanel.Parent = sg

	local panelCorner = Instance.new("UICorner")
	panelCorner.CornerRadius = UDim.new(0, 12)
	panelCorner.Parent = tradePanel

	local panelStroke = Instance.new("UIStroke")
	panelStroke.Thickness = 2
	panelStroke.Color = Color3.fromRGB(80, 80, 85)
	panelStroke.Parent = tradePanel

	local headerLbl = Instance.new("TextLabel")
	headerLbl.Size = UDim2.new(1, 0, 0, 40)
	headerLbl.BackgroundTransparency = 1
	headerLbl.Text = "🤝 TRADING WITH " .. otherPlayer.Name:upper()
	headerLbl.TextColor3 = Color3.fromRGB(255, 255, 255)
	headerLbl.Font = Enum.Font.GothamBold
	headerLbl.TextSize = 14
	headerLbl.Parent = tradePanel

	-- Left Frame (My Offer)
	local myFrame = Instance.new("Frame")
	myFrame.Size = UDim2.new(0.5, -15, 0, 160)
	myFrame.Position = UDim2.new(0, 10, 0, 45)
	myFrame.BackgroundColor3 = Color3.fromRGB(25, 25, 30)
	myFrame.BackgroundTransparency = 0.4
	myFrame.Parent = tradePanel

	local myCorner = Instance.new("UICorner")
	myCorner.CornerRadius = UDim.new(0, 8)
	myCorner.Parent = myFrame

	local myLabel = Instance.new("TextLabel")
	myLabel.Size = UDim2.new(1, 0, 0, 25)
	myLabel.BackgroundTransparency = 1
	myLabel.Text = "MY OFFER"
	myLabel.TextColor3 = Color3.fromRGB(0, 200, 255)
	myLabel.Font = Enum.Font.GothamBold
	myLabel.TextSize = 11
	myLabel.Parent = myFrame

	local myGridFrame = Instance.new("Frame")
	myGridFrame.Size = UDim2.new(1, -20, 0, 90)
	myGridFrame.Position = UDim2.new(0, 10, 0, 25)
	myGridFrame.BackgroundTransparency = 1
	myGridFrame.Parent = myFrame

	local myGrid = Instance.new("UIGridLayout")
	myGrid.CellSize = UDim2.new(0, 40, 0, 40)
	myGrid.CellPadding = UDim2.new(0, 5, 0, 5)
	myGrid.Parent = myGridFrame

	local myBrFrame = Instance.new("Frame")
	myBrFrame.Size = UDim2.new(1, -20, 0, 26)
	myBrFrame.Position = UDim2.new(0, 10, 0, 125)
	myBrFrame.BackgroundTransparency = 1
	myBrFrame.Parent = myFrame

	local myBrLbl = Instance.new("TextLabel")
	myBrLbl.Size = UDim2.new(0.4, 0, 1, 0)
	myBrLbl.BackgroundTransparency = 1
	myBrLbl.Text = "🧠 Money:"
	myBrLbl.TextColor3 = Color3.fromRGB(220, 220, 225)
	myBrLbl.Font = Enum.Font.Gotham
	myBrLbl.TextSize = 10
	myBrLbl.TextXAlignment = Enum.TextXAlignment.Left
	myBrLbl.Parent = myBrFrame

	local myBrInput = Instance.new("TextBox")
	myBrInput.Size = UDim2.new(0.6, 0, 1, 0)
	myBrInput.Position = UDim2.new(0.4, 0, 0, 0)
	myBrInput.BackgroundColor3 = Color3.fromRGB(15, 15, 20)
	myBrInput.Text = "0"
	myBrInput.TextColor3 = Color3.fromRGB(255, 255, 255)
	myBrInput.Font = Enum.Font.GothamBold
	myBrInput.TextSize = 11
	myBrInput.Parent = myBrFrame
	Instance.new("UICorner", myBrInput).CornerRadius = UDim.new(0, 4)

	myBrInput.FocusLost:Connect(function()
		local val = tonumber(myBrInput.Text) or 0
		if val < 0 then val = 0 end
		myBrInput.Text = tostring(val)
		tradeAction:FireServer("OfferBrainrot", tradeId, val)
	end)

	-- Right Frame (Their Offer)
	local theirFrame = Instance.new("Frame")
	theirFrame.Size = UDim2.new(0.5, -15, 0, 160)
	theirFrame.Position = UDim2.new(0.5, 5, 0, 45)
	theirFrame.BackgroundColor3 = Color3.fromRGB(25, 25, 30)
	theirFrame.BackgroundTransparency = 0.4
	theirFrame.Parent = tradePanel

	local theirCorner = Instance.new("UICorner")
	theirCorner.CornerRadius = UDim.new(0, 8)
	theirCorner.Parent = theirFrame

	local theirLabel = Instance.new("TextLabel")
	theirLabel.Size = UDim2.new(1, 0, 0, 25)
	theirLabel.BackgroundTransparency = 1
	theirLabel.Text = "THEIR OFFER"
	theirLabel.TextColor3 = Color3.fromRGB(255, 100, 100)
	theirLabel.Font = Enum.Font.GothamBold
	theirLabel.TextSize = 11
	theirLabel.Parent = theirFrame

	local theirGridFrame = Instance.new("Frame")
	theirGridFrame.Size = UDim2.new(1, -20, 0, 90)
	theirGridFrame.Position = UDim2.new(0, 10, 0, 25)
	theirGridFrame.BackgroundTransparency = 1
	theirGridFrame.Parent = theirFrame

	local theirGrid = Instance.new("UIGridLayout")
	theirGrid.CellSize = UDim2.new(0, 40, 0, 40)
	theirGrid.CellPadding = UDim2.new(0, 5, 0, 5)
	theirGrid.Parent = theirGridFrame

	local theirBrFrame = Instance.new("Frame")
	theirBrFrame.Size = UDim2.new(1, -20, 0, 26)
	theirBrFrame.Position = UDim2.new(0, 10, 0, 125)
	theirBrFrame.BackgroundTransparency = 1
	theirBrFrame.Parent = theirFrame

	local theirBrLbl = Instance.new("TextLabel")
	theirBrLbl.Size = UDim2.new(1, 0, 1, 0)
	theirBrLbl.BackgroundTransparency = 1
	theirBrLbl.Text = "🧠 Money: 0"
	theirBrLbl.TextColor3 = Color3.fromRGB(220, 220, 225)
	theirBrLbl.Font = Enum.Font.GothamBold
	theirBrLbl.TextSize = 10
	theirBrLbl.TextXAlignment = Enum.TextXAlignment.Left
	theirBrLbl.Parent = theirBrFrame

	-- Status banners
	local myStatus = Instance.new("Frame")
	myStatus.Size = UDim2.new(1, 0, 0, 20)
	myStatus.Position = UDim2.new(0, 0, 0, -20)
	myStatus.BackgroundColor3 = Color3.fromRGB(150, 40, 40)
	myStatus.Parent = myFrame
	Instance.new("UICorner", myStatus).CornerRadius = UDim.new(0, 5)

	local myStatusLbl = Instance.new("TextLabel")
	myStatusLbl.Size = UDim2.new(1, 0, 1, 0)
	myStatusLbl.BackgroundTransparency = 1
	myStatusLbl.Text = "EDITING"
	myStatusLbl.TextColor3 = Color3.fromRGB(255, 255, 255)
	myStatusLbl.Font = Enum.Font.GothamBold
	myStatusLbl.TextSize = 9
	myStatusLbl.Parent = myStatus

	local theirStatus = Instance.new("Frame")
	theirStatus.Size = UDim2.new(1, 0, 0, 20)
	theirStatus.Position = UDim2.new(0, 0, 0, -20)
	theirStatus.BackgroundColor3 = Color3.fromRGB(150, 40, 40)
	theirStatus.Parent = theirFrame
	Instance.new("UICorner", theirStatus).CornerRadius = UDim.new(0, 5)

	local theirStatusLbl = Instance.new("TextLabel")
	theirStatusLbl.Size = UDim2.new(1, 0, 1, 0)
	theirStatusLbl.BackgroundTransparency = 1
	theirStatusLbl.Text = "EDITING"
	theirStatusLbl.TextColor3 = Color3.fromRGB(255, 255, 255)
	theirStatusLbl.Font = Enum.Font.GothamBold
	theirStatusLbl.TextSize = 9
	theirStatusLbl.Parent = theirStatus

	-- Inventory selection frame
	local invFrame = Instance.new("Frame")
	invFrame.Size = UDim2.new(1, -20, 0, 130)
	invFrame.Position = UDim2.new(0, 10, 0, 220)
	invFrame.BackgroundColor3 = Color3.fromRGB(25, 25, 30)
	invFrame.BackgroundTransparency = 0.4
	invFrame.Parent = tradePanel

	local invCorner = Instance.new("UICorner")
	invCorner.CornerRadius = UDim.new(0, 8)
	invCorner.Parent = invFrame

	local invLbl = Instance.new("TextLabel")
	invLbl.Size = UDim2.new(1, 0, 0, 25)
	invLbl.BackgroundTransparency = 1
	invLbl.Text = "SELECT ITEMS TO OFFER"
	invLbl.TextColor3 = Color3.fromRGB(200, 200, 205)
	invLbl.Font = Enum.Font.GothamBold
	invLbl.TextSize = 10
	invLbl.Parent = invFrame

	local invScroll = Instance.new("ScrollingFrame")
	invScroll.Size = UDim2.new(1, -20, 1, -30)
	invScroll.Position = UDim2.new(0, 10, 0, 25)
	invScroll.BackgroundTransparency = 1
	invScroll.BorderSizePixel = 0
	invScroll.ScrollBarThickness = 4
	invScroll.Parent = invFrame

	local invGrid = Instance.new("UIGridLayout")
	invGrid.CellSize = UDim2.new(0, 45, 0, 45)
	invGrid.CellPadding = UDim2.new(0, 5, 0, 5)
	invGrid.Parent = invScroll

	local lockBtn = Instance.new("TextButton")
	lockBtn.Size = UDim2.new(0, 120, 0, 36)
	lockBtn.Position = UDim2.new(0, 20, 1, -48)
	lockBtn.BackgroundColor3 = Color3.fromRGB(150, 120, 30)
	lockBtn.Text = "LOCK OFFER"
	lockBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
	lockBtn.Font = Enum.Font.GothamBold
	lockBtn.TextSize = 11
	lockBtn.Parent = tradePanel
	Instance.new("UICorner", lockBtn).CornerRadius = UDim.new(0, 8)

	local acceptBtn = Instance.new("TextButton")
	acceptBtn.Size = UDim2.new(0, 120, 0, 36)
	acceptBtn.Position = UDim2.new(0.5, -60, 1, -48)
	acceptBtn.BackgroundColor3 = Color3.fromRGB(80, 80, 80)
	acceptBtn.Text = "ACCEPT TRADE"
	acceptBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
	acceptBtn.Font = Enum.Font.GothamBold
	acceptBtn.TextSize = 11
	acceptBtn.Active = false
	acceptBtn.Parent = tradePanel
	Instance.new("UICorner", acceptBtn).CornerRadius = UDim.new(0, 8)

	local cancelBtn = Instance.new("TextButton")
	cancelBtn.Size = UDim2.new(0, 120, 0, 36)
	cancelBtn.Position = UDim2.new(1, -140, 1, -48)
	cancelBtn.BackgroundColor3 = Color3.fromRGB(140, 45, 45)
	cancelBtn.Text = "CANCEL"
	cancelBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
	cancelBtn.Font = Enum.Font.GothamBold
	cancelBtn.TextSize = 11
	cancelBtn.Parent = tradePanel
	Instance.new("UICorner", cancelBtn).CornerRadius = UDim.new(0, 8)

	local function updateTradeUI(state)
		for _, child in ipairs(myGridFrame:GetChildren()) do
			if child:IsA("GuiObject") then child:Destroy() end
		end
		for _, child in ipairs(theirGridFrame:GetChildren()) do
			if child:IsA("GuiObject") then child:Destroy() end
		end

		local isP1 = (player == state.Player1)
		local myOffers = isP1 and state.P1Offers or state.P2Offers
		local theirOffers = isP1 and state.P2Offers or state.P1Offers
		local myLock = isP1 and state.P1Locked or state.P2Locked
		local theirLock = isP1 and state.P2Locked or state.P1Locked
		local myAcc = isP1 and state.P1Accepted or state.P2Accepted
		local theirAcc = isP1 and state.P2Accepted or state.P1Accepted
		local myBalance = isP1 and state.P1Balance or state.P2Balance
		local theirBalance = isP1 and state.P2Balance or state.P1Balance

		for _, tool in ipairs(myOffers) do
			if tool and tool.Parent then
				local itemBtn = Instance.new("TextButton")
				itemBtn.Size = UDim2.new(1, 0, 1, 0)
				itemBtn.BackgroundColor3 = Color3.fromRGB(35, 35, 40)
				local rar = tool:GetAttribute("Rarity") or "Common"
				itemBtn.Text = tool.Name == "DragonEgg" and "🥚" or "🐉"
				itemBtn.TextColor3 = RarityUIColors[rar] or Color3.fromRGB(255, 255, 255)
				itemBtn.TextSize = 16
				itemBtn.Parent = myGridFrame
				Instance.new("UICorner", itemBtn).CornerRadius = UDim.new(0, 6)
				
				local stroke = Instance.new("UIStroke")
				stroke.Color = RarityUIColors[rar] or Color3.fromRGB(80, 80, 85)
				stroke.Thickness = 1
				stroke.Parent = itemBtn

				if not myLock then
					itemBtn.MouseButton1Click:Connect(function()
						tradeAction:FireServer("RemoveItem", tradeId, tool)
					end)
				end
			end
		end

		for _, tool in ipairs(theirOffers) do
			if tool and tool.Parent then
				local itemLbl = Instance.new("TextLabel")
				itemLbl.Size = UDim2.new(1, 0, 1, 0)
				itemLbl.BackgroundColor3 = Color3.fromRGB(35, 35, 40)
				local rar = tool:GetAttribute("Rarity") or "Common"
				itemLbl.Text = tool.Name == "DragonEgg" and "🥚" or "🐉"
				itemLbl.TextColor3 = RarityUIColors[rar] or Color3.fromRGB(255, 255, 255)
				itemLbl.TextSize = 16
				itemLbl.Parent = theirGridFrame
				Instance.new("UICorner", itemLbl).CornerRadius = UDim.new(0, 6)
				
				local stroke = Instance.new("UIStroke")
				stroke.Color = RarityUIColors[rar] or Color3.fromRGB(80, 80, 85)
				stroke.Thickness = 1
				stroke.Parent = itemLbl
			end
		end

		theirBrLbl.Text = "🧠 Money: " .. tostring(theirBalance)

		if myLock then
			myStatus.BackgroundColor3 = Color3.fromRGB(40, 150, 40)
			myStatusLbl.Text = "LOCKED"
			lockBtn.Text = "UNLOCK OFFER"
			lockBtn.BackgroundColor3 = Color3.fromRGB(120, 40, 40)
		else
			myStatus.BackgroundColor3 = Color3.fromRGB(150, 40, 40)
			myStatusLbl.Text = "EDITING"
			lockBtn.Text = "LOCK OFFER"
			lockBtn.BackgroundColor3 = Color3.fromRGB(150, 120, 30)
		end

		if theirLock then
			theirStatus.BackgroundColor3 = Color3.fromRGB(40, 150, 40)
			theirStatusLbl.Text = "LOCKED"
		else
			theirStatus.BackgroundColor3 = Color3.fromRGB(150, 40, 40)
			theirStatusLbl.Text = "EDITING"
		end

		if myLock and theirLock then
			acceptBtn.Active = true
			if myAcc then
				acceptBtn.BackgroundColor3 = Color3.fromRGB(40, 180, 40)
				acceptBtn.Text = "✓ ACCEPTED"
			else
				acceptBtn.BackgroundColor3 = Color3.fromRGB(0, 200, 255)
				acceptBtn.Text = "ACCEPT TRADE"
			end
		else
			acceptBtn.Active = false
			acceptBtn.BackgroundColor3 = Color3.fromRGB(80, 80, 80)
			acceptBtn.Text = "ACCEPT TRADE"
		end
	end

	local function refreshInventory()
		for _, child in ipairs(invScroll:GetChildren()) do
			if child:IsA("GuiObject") then child:Destroy() end
		end

		local backpack = player:FindFirstChild("Backpack")
		local items = {}
		if backpack then
			for _, child in ipairs(backpack:GetChildren()) do
				if child.Name == "DragonEgg" or child.Name == "TinyDragon" then
					table.insert(items, child)
				end
			end
		end
		local char = player.Character
		if char then
			for _, child in ipairs(char:GetChildren()) do
				if child.Name == "DragonEgg" or child.Name == "TinyDragon" then
					table.insert(items, child)
				end
			end
		end

		for _, tool in ipairs(items) do
			local itemBtn = Instance.new("TextButton")
			itemBtn.BackgroundColor3 = Color3.fromRGB(35, 35, 40)
			local rar = tool:GetAttribute("Rarity") or "Common"
			itemBtn.Text = tool.Name == "DragonEgg" and "🥚" or "🐉"
			itemBtn.TextColor3 = RarityUIColors[rar] or Color3.fromRGB(255, 255, 255)
			itemBtn.TextSize = 16
			itemBtn.Parent = invScroll
			Instance.new("UICorner", itemBtn).CornerRadius = UDim.new(0, 6)

			local stroke = Instance.new("UIStroke")
			stroke.Color = RarityUIColors[rar] or Color3.fromRGB(80, 80, 85)
			stroke.Thickness = 1
			stroke.Parent = itemBtn

			itemBtn.MouseButton1Click:Connect(function()
				tradeAction:FireServer("OfferItem", tradeId, tool)
			end)
		end
	end

	refreshInventory()

	lockBtn.MouseButton1Click:Connect(function()
		local isP1 = (player == ActiveTrades[tradeId].Player1)
		local myLock = isP1 and ActiveTrades[tradeId].P1Locked or ActiveTrades[tradeId].P2Locked
		if myLock then
			tradeAction:FireServer("Unlock", tradeId)
		else
			tradeAction:FireServer("Lock", tradeId)
		end
	end)

	acceptBtn.MouseButton1Click:Connect(function()
		tradeAction:FireServer("Accept", tradeId)
	end)

	cancelBtn.MouseButton1Click:Connect(function()
		tradeAction:FireServer("Cancel", tradeId)
	end)

	local tradeUpdateConn = nil
	tradeUpdateConn = tradeAction.OnClientEvent:Connect(function(action, arg1)
		if action == "Update" then
			ActiveTrades[tradeId] = arg1
			updateTradeUI(arg1)
			refreshInventory()
		elseif action == "Completed" or action == "Cancelled" or action == "Failed" then
			if tradeUpdateConn then tradeUpdateConn:Disconnect() end
			tradePanel:Destroy()
			
			local status = Instance.new("TextLabel")
			status.Size = UDim2.new(0, 260, 0, 50)
			status.Position = UDim2.new(0.5, -130, 0.3, 0)
			status.BackgroundColor3 = Color3.fromRGB(20, 20, 25)
			status.TextColor3 = action == "Completed" and Color3.fromRGB(0, 255, 0) or Color3.fromRGB(255, 0, 0)
			status.Text = action == "Completed" and "🎉 TRADE COMPLETED!" or ("❌ TRADE " .. action:upper())
			status.Font = Enum.Font.GothamBold
			status.TextSize = 14
			status.Parent = sg
			Instance.new("UICorner", status).CornerRadius = UDim.new(0, 8)
			
			local stats = Instance.new("UIStroke", status)
			stats.Color = action == "Completed" and Color3.fromRGB(0, 255, 0) or Color3.fromRGB(255, 0, 0)
			stats.Thickness = 1.5
			
			task.wait(2.5)
			status:Destroy()
		end
	end)
end

local function showTradeInvite(senderPlayer)
	local sg = getOrCreateScreenGui()
	local invite = Instance.new("Frame")
	invite.Name = "TradeInvitePopup"
	invite.Size = UDim2.new(0, 280, 0, 110)
	invite.Position = UDim2.new(0.5, -140, 0, -120)
	invite.BackgroundColor3 = Color3.fromRGB(20, 20, 25)
	invite.BorderSizePixel = 0
	invite.Parent = sg

	Instance.new("UICorner", invite).CornerRadius = UDim.new(0, 10)
	local stroke = Instance.new("UIStroke", invite)
	stroke.Thickness = 1.5
	stroke.Color = Color3.fromRGB(255, 215, 0)

	local title = Instance.new("TextLabel")
	title.Size = UDim2.new(1, 0, 0, 35)
	title.BackgroundTransparency = 1
	title.Text = "🤝 TRADE INVITE"
	title.TextColor3 = Color3.fromRGB(255, 215, 0)
	title.Font = Enum.Font.GothamBold
	title.TextSize = 13
	title.Parent = invite

	local desc = Instance.new("TextLabel")
	desc.Size = UDim2.new(1, -20, 0, 35)
	desc.Position = UDim2.new(0, 10, 0, 30)
	desc.BackgroundTransparency = 1
	desc.Text = senderPlayer.Name .. " wants to trade!"
	desc.TextColor3 = Color3.fromRGB(220, 220, 225)
	desc.Font = Enum.Font.GothamMedium
	desc.TextSize = 11
	desc.Parent = invite

	local acceptBtn = Instance.new("TextButton")
	acceptBtn.Size = UDim2.new(0, 110, 0, 28)
	acceptBtn.Position = UDim2.new(0, 20, 1, -38)
	acceptBtn.BackgroundColor3 = Color3.fromRGB(45, 140, 45)
	acceptBtn.Text = "ACCEPT"
	acceptBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
	acceptBtn.Font = Enum.Font.GothamBold
	acceptBtn.TextSize = 11
	acceptBtn.Parent = invite
	Instance.new("UICorner", acceptBtn).CornerRadius = UDim.new(0, 6)

	local declineBtn = Instance.new("TextButton")
	declineBtn.Size = UDim2.new(0, 110, 0, 28)
	declineBtn.Position = UDim2.new(1, -130, 1, -38)
	declineBtn.BackgroundColor3 = Color3.fromRGB(140, 45, 45)
	declineBtn.Text = "DECLINE"
	declineBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
	declineBtn.Font = Enum.Font.GothamBold
	declineBtn.TextSize = 11
	declineBtn.Parent = invite
	Instance.new("UICorner", declineBtn).CornerRadius = UDim.new(0, 6)

	invite:TweenPosition(UDim2.new(0.5, -140, 0, 80), "Out", "Back", 0.5, true)

	acceptBtn.MouseButton1Click:Connect(function()
		invite:TweenPosition(UDim2.new(0.5, -140, 0, -120), "In", "Quad", 0.4, true, function()
			invite:Destroy()
		end)
		tradeInviteRequest:FireServer("Accept", senderPlayer)
	end)

	declineBtn.MouseButton1Click:Connect(function()
		invite:TweenPosition(UDim2.new(0.5, -140, 0, -120), "In", "Quad", 0.4, true, function()
			invite:Destroy()
		end)
		tradeInviteRequest:FireServer("Decline", senderPlayer)
	end)
end

if tradeInviteRequest then
	tradeInviteRequest.OnClientEvent:Connect(showTradeInvite)
end

if tradeAction then
	tradeAction.OnClientEvent:Connect(function(action, arg1, arg2)
		if action == "Start" then
			openTradePanel(arg1, arg2)
		end
	end)
end
