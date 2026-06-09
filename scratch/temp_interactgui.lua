-- InteractController LocalScript
-- Place in StarterGui
-- Creates a fixed-position interact prompt UI above the inventory bar

local ProximityPromptService = game:GetService("ProximityPromptService")
local UserInputService       = game:GetService("UserInputService")
local Players                = game:GetService("Players")
local player                 = Players.LocalPlayer
local playerGui              = player:WaitForChild("PlayerGui")

-- Cleanup
local old = playerGui:FindFirstChild("InteractUI")
if old then old:Destroy() end

-- ─── Build GUI ────────────────────────────────────────────────────────────────
local gui = Instance.new("ScreenGui")
gui.Name           = "InteractUI"
gui.ResetOnSpawn   = false
gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
gui.IgnoreGuiInset = false

-- Centered bar just above the inventory (inventory is ~90px from bottom)
local bar = Instance.new("Frame")
bar.Name                   = "InteractBar"
bar.Size                   = UDim2.new(0, 300, 0, 68)
bar.Position               = UDim2.new(0.5, -150, 1, -172)  -- 172px from bottom
bar.BackgroundColor3       = Color3.fromRGB(12, 12, 18)
bar.BackgroundTransparency = 0.1
bar.BorderSizePixel        = 0
bar.Visible                = false
bar.Parent                 = gui

local barCorner = Instance.new("UICorner")
barCorner.CornerRadius = UDim.new(0, 10)
barCorner.Parent = bar

local barStroke = Instance.new("UIStroke")
barStroke.Color     = Color3.fromRGB(255, 210, 0)
barStroke.Thickness = 2
barStroke.Parent    = bar

-- Key badge on the left
local keyBox = Instance.new("Frame")
keyBox.Size             = UDim2.new(0, 58, 0, 52)
keyBox.Position         = UDim2.new(0, 8, 0.5, -26)
keyBox.BackgroundColor3 = Color3.fromRGB(40, 42, 55)
keyBox.BorderSizePixel  = 0
keyBox.Parent           = bar

local keyBoxCorner = Instance.new("UICorner")
keyBoxCorner.CornerRadius = UDim.new(0, 7)
keyBoxCorner.Parent = keyBox

local keyLbl = Instance.new("TextLabel")
keyLbl.Size               = UDim2.new(1, 0, 1, 0)
keyLbl.BackgroundTransparency = 1
keyLbl.Text               = "E"
keyLbl.TextScaled         = true
keyLbl.Font               = Enum.Font.GothamBold
keyLbl.TextColor3         = Color3.fromRGB(255, 210, 0)
keyLbl.Parent             = keyBox

-- Action text (top line)
local actionLbl = Instance.new("TextLabel")
actionLbl.Size               = UDim2.new(1, -80, 0.55, 0)
actionLbl.Position           = UDim2.new(0, 76, 0, 4)
actionLbl.BackgroundTransparency = 1
actionLbl.Text               = "Interact"
actionLbl.TextScaled         = true
actionLbl.Font               = Enum.Font.GothamBold
actionLbl.TextColor3         = Color3.new(1, 1, 1)
actionLbl.TextXAlignment     = Enum.TextXAlignment.Left
actionLbl.Parent             = bar

-- Object text (bottom line)
local objectLbl = Instance.new("TextLabel")
objectLbl.Size               = UDim2.new(1, -80, 0.38, 0)
objectLbl.Position           = UDim2.new(0, 76, 0.58, 0)
objectLbl.BackgroundTransparency = 1
objectLbl.Text               = ""
objectLbl.TextScaled         = true
objectLbl.Font               = Enum.Font.Gotham
objectLbl.TextColor3         = Color3.fromRGB(180, 180, 180)
objectLbl.TextXAlignment     = Enum.TextXAlignment.Left
objectLbl.Parent             = bar

-- ─── Mobile TAP button (large circle, easy to hit) ────────────────────────────
local mobileBtn = Instance.new("TextButton")
mobileBtn.Name                   = "MobileTap"
mobileBtn.Size                   = UDim2.new(0, 90, 0, 90)
mobileBtn.Position               = UDim2.new(0.5, -45, 1, -175)
mobileBtn.BackgroundColor3       = Color3.fromRGB(255, 200, 0)
mobileBtn.Text                   = "!"
mobileBtn.TextScaled             = true
mobileBtn.Font                   = Enum.Font.GothamBlack
mobileBtn.TextColor3             = Color3.fromRGB(15, 15, 15)
mobileBtn.BorderSizePixel        = 0
mobileBtn.AutoButtonColor        = false
mobileBtn.Visible                = false
mobileBtn.ZIndex                 = 10
mobileBtn.Parent                 = gui

local mobileBtnCorner = Instance.new("UICorner")
mobileBtnCorner.CornerRadius = UDim.new(0.5, 0)
mobileBtnCorner.Parent = mobileBtn

local mobileBtnStroke = Instance.new("UIStroke")
mobileBtnStroke.Color     = Color3.fromRGB(255, 255, 255)
mobileBtnStroke.Thickness = 3
mobileBtnStroke.Parent    = mobileBtn

-- Pulse animation on mobile button
local function pulseButton()
	local ts = game:GetService("TweenService")
	while mobileBtn.Visible do
		ts:Create(mobileBtn, TweenInfo.new(0.6, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut), 
			{BackgroundColor3 = Color3.fromRGB(255, 230, 80)}):Play()
		task.wait(0.6)
		ts:Create(mobileBtn, TweenInfo.new(0.6, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut),
			{BackgroundColor3 = Color3.fromRGB(255, 200, 0)}):Play()
		task.wait(0.6)
	end
end

gui.Parent = playerGui

-- ─── Prompt logic ─────────────────────────────────────────────────────────────
local currentPrompt = nil
local isMobile = UserInputService.TouchEnabled and not UserInputService.MouseEnabled

local function showPrompt(prompt)
	currentPrompt = prompt
	actionLbl.Text = prompt.ActionText or "Interact"
	objectLbl.Text = prompt.ObjectText or ""
	-- Show key
	local keyName = tostring(prompt.KeyboardKeyCode):gsub("Enum%.KeyCode%.", "")
	keyLbl.Text = (keyName == "Unknown" or keyName == "") and "E" or keyName
	bar.Visible = not isMobile   -- desktop: show text bar
	if isMobile then
		mobileBtn.Visible = true
		task.spawn(pulseButton)
	end
end

local function hidePrompt(prompt)
	if prompt == currentPrompt then
		bar.Visible    = false
		mobileBtn.Visible = false
		currentPrompt  = nil
	end
end

ProximityPromptService.PromptShown:Connect(showPrompt)
ProximityPromptService.PromptHidden:Connect(hidePrompt)

-- Mobile tap: fires the prompt trigger via the same mechanism Roblox uses
mobileBtn.MouseButton1Click:Connect(function()
	if currentPrompt and currentPrompt.Enabled then
		-- Roblox's internal trigger via the service
		local ok, err = pcall(function()
			ProximityPromptService:InputHoldBegin(currentPrompt)
		end)
		if not ok then
			-- Fallback: use fire proximity prompt remote if available
			local rs = game:GetService("ReplicatedStorage")
			local ev = rs:FindFirstChild("ProximityPromptTrigger")
			if ev then ev:FireServer(currentPrompt) end
		end
	end
end)

-- Also hide default Roblox prompt UI so there's no overlap
-- Disable the ProximityPrompts ScreenGui if Roblox creates it
playerGui.ChildAdded:Connect(function(child)
	if child.Name == "ProximityPrompts" then
		child.Enabled = false
	end
end)
local existingPP = playerGui:FindFirstChild("ProximityPrompts")
if existingPP then existingPP.Enabled = false end

print("[InteractController] Loaded! Mobile =", isMobile)
