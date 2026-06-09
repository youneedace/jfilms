--[[
  Syntro Studio Plugin v2.0
  
  Connects to the Syntro web dashboard and enables:
  - Live game tree sync (sends your scripts to the dashboard)
  - Auto code injection (receive AI-generated code from the web)
  - Real-time connection status
  
  Install: Plugins tab → Plugins Folder → drop this file → restart Studio
--]]

-- ═══════════════════════════════════════════════════════════════════════════════
-- CONFIG
-- ═══════════════════════════════════════════════════════════════════════════════
local SYNTRO_URL = "http://localhost:3000"
local POLL_INTERVAL = 3 -- seconds between polls
local SYNC_INTERVAL = 10 -- seconds between full tree syncs

-- ═══════════════════════════════════════════════════════════════════════════════
-- SERVICES
-- ═══════════════════════════════════════════════════════════════════════════════
local HttpService = game:GetService("HttpService")
local Selection = game:GetService("Selection")
local ChangeHistoryService = game:GetService("ChangeHistoryService")
local ServerScriptService = game:GetService("ServerScriptService")
local ServerStorage = game:GetService("ServerStorage")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ReplicatedFirst = game:GetService("ReplicatedFirst")
local StarterGui = game:GetService("StarterGui")
local StarterPack = game:GetService("StarterPack")
local StarterPlayer = game:GetService("StarterPlayer")
local Workspace = game:GetService("Workspace")
local MarketplaceService = game:GetService("MarketplaceService")

-- ═══════════════════════════════════════════════════════════════════════════════
-- PLUGIN UI SETUP
-- ═══════════════════════════════════════════════════════════════════════════════
-- Global 'plugin' userdata is used directly in this scope
local toolbar = plugin:CreateToolbar("Syntro AI")
local toggleButton = toolbar:CreateButton("Syntro", "Connect to Syntro AI Dashboard", "")

local widgetInfo = DockWidgetPluginGuiInfo.new(
	Enum.InitialDockState.Right, true, false, 300, 450, 260, 350
)
local widget = plugin:CreateDockWidgetPluginGui("SyntroWidget", widgetInfo)
widget.Title = "Syntro AI"

-- Clean up any existing children from previous runs/hot-reloads
for _, child in ipairs(widget:GetChildren()) do
	if child:IsA("GuiObject") or child:IsA("UIListLayout") or child:IsA("UIPadding") then
		child:Destroy()
	end
end

-- ═══════════════════════════════════════════════════════════════════════════════
-- BUILD UI
-- ═══════════════════════════════════════════════════════════════════════════════
local mainFrame = Instance.new("Frame")
mainFrame.Size = UDim2.new(1, 0, 1, 0)
mainFrame.BackgroundColor3 = Color3.fromHex("#08080f")
mainFrame.BorderSizePixel = 0
mainFrame.Parent = widget

-- Header
local header = Instance.new("Frame")
header.Size = UDim2.new(1, 0, 0, 56)
header.BackgroundColor3 = Color3.fromHex("#0e0e1a")
header.BorderSizePixel = 0
header.Parent = mainFrame

Instance.new("UICorner", header).CornerRadius = UDim.new(0, 0)

local headerBorder = Instance.new("Frame")
headerBorder.Size = UDim2.new(1, 0, 0, 1)
headerBorder.Position = UDim2.new(0, 0, 1, -1)
headerBorder.BackgroundColor3 = Color3.fromHex("#1a1a2e")
headerBorder.BorderSizePixel = 0
headerBorder.Parent = header

local logo = Instance.new("TextLabel")
logo.Text = "⚡ Syntro"
logo.Font = Enum.Font.GothamBold
logo.TextSize = 18
logo.TextColor3 = Color3.new(1, 1, 1)
logo.BackgroundTransparency = 1
logo.Size = UDim2.new(0.6, 0, 1, 0)
logo.Position = UDim2.new(0, 16, 0, 0)
logo.TextXAlignment = Enum.TextXAlignment.Left
logo.Parent = header

local versionLabel = Instance.new("TextLabel")
versionLabel.Text = "v2.0"
versionLabel.Font = Enum.Font.Gotham
versionLabel.TextSize = 11
versionLabel.TextColor3 = Color3.fromHex("#555577")
versionLabel.BackgroundTransparency = 1
versionLabel.Size = UDim2.new(0, 40, 1, 0)
versionLabel.Position = UDim2.new(1, -52, 0, 0)
versionLabel.TextXAlignment = Enum.TextXAlignment.Right
versionLabel.Parent = header

-- Status area
local statusFrame = Instance.new("Frame")
statusFrame.Size = UDim2.new(1, -24, 0, 80)
statusFrame.Position = UDim2.new(0, 12, 0, 68)
statusFrame.BackgroundColor3 = Color3.fromHex("#111120")
statusFrame.BorderSizePixel = 0
statusFrame.Parent = mainFrame
Instance.new("UICorner", statusFrame).CornerRadius = UDim.new(0, 12)

local statusDot = Instance.new("Frame")
statusDot.Size = UDim2.new(0, 10, 0, 10)
statusDot.Position = UDim2.new(0, 14, 0, 16)
statusDot.BackgroundColor3 = Color3.fromHex("#f87171")
statusDot.BorderSizePixel = 0
statusDot.Parent = statusFrame
Instance.new("UICorner", statusDot).CornerRadius = UDim.new(1, 0)

local statusText = Instance.new("TextLabel")
statusText.Text = "Disconnected"
statusText.Font = Enum.Font.GothamBold
statusText.TextSize = 13
statusText.TextColor3 = Color3.fromHex("#f87171")
statusText.BackgroundTransparency = 1
statusText.Size = UDim2.new(1, -40, 0, 20)
statusText.Position = UDim2.new(0, 30, 0, 12)
statusText.TextXAlignment = Enum.TextXAlignment.Left
statusText.Parent = statusFrame

local statusInfo = Instance.new("TextLabel")
statusInfo.Text = "Click Connect to link with dashboard"
statusInfo.Font = Enum.Font.Gotham
statusInfo.TextSize = 11
statusInfo.TextColor3 = Color3.fromHex("#666688")
statusInfo.BackgroundTransparency = 1
statusInfo.Size = UDim2.new(1, -28, 0, 20)
statusInfo.Position = UDim2.new(0, 14, 0, 38)
statusInfo.TextXAlignment = Enum.TextXAlignment.Left
statusInfo.TextWrapped = true
statusInfo.Parent = statusFrame

local scriptCountLabel = Instance.new("TextLabel")
scriptCountLabel.Text = ""
scriptCountLabel.Font = Enum.Font.Gotham
scriptCountLabel.TextSize = 11
scriptCountLabel.TextColor3 = Color3.fromHex("#6c63ff")
scriptCountLabel.BackgroundTransparency = 1
scriptCountLabel.Size = UDim2.new(1, -28, 0, 16)
scriptCountLabel.Position = UDim2.new(0, 14, 0, 56)
scriptCountLabel.TextXAlignment = Enum.TextXAlignment.Left
scriptCountLabel.Parent = statusFrame

-- Connect button
local connectBtn = Instance.new("TextButton")
connectBtn.Size = UDim2.new(1, -24, 0, 42)
connectBtn.Position = UDim2.new(0, 12, 0, 160)
connectBtn.BackgroundColor3 = Color3.fromHex("#6c63ff")
connectBtn.Font = Enum.Font.GothamBold
connectBtn.TextSize = 14
connectBtn.TextColor3 = Color3.new(1, 1, 1)
connectBtn.Text = "⚡ Connect"
connectBtn.BorderSizePixel = 0
connectBtn.Parent = mainFrame
Instance.new("UICorner", connectBtn).CornerRadius = UDim.new(0, 10)

-- Disconnect button (hidden initially)
local disconnectBtn = Instance.new("TextButton")
disconnectBtn.Size = UDim2.new(1, -24, 0, 36)
disconnectBtn.Position = UDim2.new(0, 12, 0, 210)
disconnectBtn.BackgroundColor3 = Color3.fromHex("#1a1a2e")
disconnectBtn.Font = Enum.Font.GothamBold
disconnectBtn.TextSize = 12
disconnectBtn.TextColor3 = Color3.fromHex("#888899")
disconnectBtn.Text = "Disconnect"
disconnectBtn.BorderSizePixel = 0
disconnectBtn.Visible = false
disconnectBtn.Parent = mainFrame
Instance.new("UICorner", disconnectBtn).CornerRadius = UDim.new(0, 8)

-- Info text
local infoLabel = Instance.new("TextLabel")
infoLabel.Text = "Open localhost:3000/dashboard\nin your browser to use Syntro.\n\nThe plugin syncs your game's\nscripts with the web dashboard."
infoLabel.Font = Enum.Font.Gotham
infoLabel.TextSize = 11
infoLabel.TextColor3 = Color3.fromHex("#555577")
infoLabel.BackgroundTransparency = 1
infoLabel.Size = UDim2.new(1, -24, 0, 100)
infoLabel.Position = UDim2.new(0, 12, 1, -110)
infoLabel.TextXAlignment = Enum.TextXAlignment.Center
infoLabel.TextWrapped = true
infoLabel.Parent = mainFrame

-- Log area
local logFrame = Instance.new("ScrollingFrame")
logFrame.Size = UDim2.new(1, -24, 1, -370)
logFrame.Position = UDim2.new(0, 12, 0, 260)
logFrame.BackgroundColor3 = Color3.fromHex("#0a0a14")
logFrame.BorderSizePixel = 0
logFrame.ScrollBarThickness = 3
logFrame.CanvasSize = UDim2.new(0, 0, 0, 0)
logFrame.AutomaticCanvasSize = Enum.AutomaticSize.Y
logFrame.Parent = mainFrame
Instance.new("UICorner", logFrame).CornerRadius = UDim.new(0, 8)

local logLayout = Instance.new("UIListLayout")
logLayout.SortOrder = Enum.SortOrder.LayoutOrder
logLayout.Padding = UDim.new(0, 2)
logLayout.Parent = logFrame

local logPad = Instance.new("UIPadding")
logPad.PaddingTop = UDim.new(0, 8)
logPad.PaddingBottom = UDim.new(0, 8)
logPad.PaddingLeft = UDim.new(0, 8)
logPad.PaddingRight = UDim.new(0, 8)
logPad.Parent = logFrame

-- ═══════════════════════════════════════════════════════════════════════════════
-- STATE
-- ═══════════════════════════════════════════════════════════════════════════════
local sessionId = nil
local isConnected = false
local isConnecting = false
local logCount = 0

-- ═══════════════════════════════════════════════════════════════════════════════
-- FUNCTIONS
-- ═══════════════════════════════════════════════════════════════════════════════

local function addLog(msg, color)
	logCount += 1
	local label = Instance.new("TextLabel")
	label.Text = os.date("%H:%M:%S") .. "  " .. msg
	label.Font = Enum.Font.RobotoMono
	label.TextSize = 10
	label.TextColor3 = color or Color3.fromHex("#666688")
	label.BackgroundTransparency = 1
	label.Size = UDim2.new(1, 0, 0, 16)
	label.TextXAlignment = Enum.TextXAlignment.Left
	label.TextWrapped = true
	label.AutomaticSize = Enum.AutomaticSize.Y
	label.LayoutOrder = logCount
	label.Parent = logFrame
	
	-- Auto-scroll
	logFrame.CanvasPosition = Vector2.new(0, logFrame.AbsoluteCanvasSize.Y)
end

local function setStatus(text, color, info)
	statusText.Text = text
	statusText.TextColor3 = color
	statusDot.BackgroundColor3 = color
	if info then
		statusInfo.Text = info
	end
end

local function getGameName()
	local success, info = pcall(function()
		return MarketplaceService:GetProductInfo(game.PlaceId)
	end)
	if success and info then
		return info.Name or "Untitled Game"
	end
	return "Studio Project"
end

local function scanScripts()
	local scripts = {}
	
	local containers = {
		ServerScriptService,
		ServerStorage,
		ReplicatedStorage,
		ReplicatedFirst,
		StarterGui,
		StarterPack,
		StarterPlayer,
		Workspace,
	}
	
	for _, container in containers do
		for _, descendant in container:GetDescendants() do
			if descendant:IsA("LuaSourceContainer") then
				table.insert(scripts, {
					name = descendant.Name,
					className = descendant.ClassName,
					path = descendant:GetFullName(),
					source = descendant.Source,
				})
			end
		end
	end
	
	return scripts
end

local function findOrCreateScript(path, source, action)
	ChangeHistoryService:SetWaypoint("Syntro: Before Sync")
	
	-- Normalize path: replace all slashes with dots
	path = string.gsub(path, "/", ".")
	
	local parts = string.split(path, ".")
	if parts[1] == "game" then
		table.remove(parts, 1)
	end
	
	local serviceName = parts[1] or "ServerScriptService"
	
	-- Get the service
	local parent = game:FindFirstChild(serviceName)
	if not parent then
		parent = ServerScriptService
	end
	
	-- Navigate/create folders
	for i = 2, #parts - 1 do
		local folder = parent:FindFirstChild(parts[i])
		if not folder then
			folder = Instance.new("Folder")
			folder.Name = parts[i]
			folder.Parent = parent
		end
		parent = folder
	end
	
	local scriptName = parts[#parts] or "SyntroGenerated"
	
	if action == "replace" then
		-- Find existing script and replace source
		local existing = parent:FindFirstChild(scriptName)
		if existing and existing:IsA("LuaSourceContainer") then
			existing.Source = source
			addLog("✏️ Updated: " .. path, Color3.fromHex("#fbbf24"))
			return existing
		end
	end
	
	if action == "append" then
		local existing = parent:FindFirstChild(scriptName)
		if existing and existing:IsA("LuaSourceContainer") then
			existing.Source = existing.Source .. "\n\n-- Generated by Syntro ⚡\n" .. source
			addLog("➕ Appended to: " .. path, Color3.fromHex("#fbbf24"))
			return existing
		end
	end
	
	-- Create new script
	local newScript = Instance.new("Script")
	newScript.Name = scriptName
	newScript.Source = "-- Generated by Syntro ⚡\n" .. source
	newScript.Parent = parent
	
	addLog("✅ Created: " .. path, Color3.fromHex("#34d399"))
	Selection:Set({newScript})
	
	ChangeHistoryService:SetWaypoint("Syntro: After Sync")
	return newScript
end

local function doConnect()
	if isConnecting or isConnected then return end
	isConnecting = true
	connectBtn.Text = "Connecting…"
	connectBtn.BackgroundColor3 = Color3.fromHex("#4a4480")
	setStatus("Connecting…", Color3.fromHex("#fbbf24"), "Scanning game tree…")
	addLog("🔍 Scanning scripts…", Color3.fromHex("#6c63ff"))
	
	task.spawn(function()
		local scripts = scanScripts()
		local gameName = getGameName()
		
		addLog("📦 Found " .. #scripts .. " scripts", Color3.fromHex("#6c63ff"))
		addLog("🌐 Connecting to Syntro…", Color3.fromHex("#fbbf24"))
		
		local success, result = pcall(function()
			return HttpService:RequestAsync({
				Url = SYNTRO_URL .. "/api/plugin/connect",
				Method = "POST",
				Headers = { ["Content-Type"] = "application/json" },
				Body = HttpService:JSONEncode({
					gameName = gameName,
					placeId = tostring(game.PlaceId),
					scripts = scripts,
				}),
			})
		end)
		
		if success and result.Success then
			local data = HttpService:JSONDecode(result.Body)
			sessionId = data.sessionId
			isConnected = true
			isConnecting = false
			
			connectBtn.Text = "✅ Connected"
			connectBtn.BackgroundColor3 = Color3.fromHex("#16a34a")
			disconnectBtn.Visible = true
			setStatus("Connected", Color3.fromHex("#34d399"), gameName)
			scriptCountLabel.Text = "📁 " .. #scripts .. " scripts synced"
			addLog("✅ Connected! Session: " .. sessionId, Color3.fromHex("#34d399"))
			addLog("🌐 Open localhost:3000/dashboard", Color3.fromHex("#6c63ff"))
			
			-- Start polling loop
			task.spawn(function()
				while isConnected do
					task.wait(POLL_INTERVAL)
					if not isConnected then break end
					
					-- Poll for injections
					local pollOk, pollResult = pcall(function()
						return HttpService:RequestAsync({
							Url = SYNTRO_URL .. "/api/plugin/poll",
							Method = "POST",
							Headers = { ["Content-Type"] = "application/json" },
							Body = HttpService:JSONEncode({ sessionId = sessionId }),
						})
					end)
					
					if pollOk and pollResult.Success then
						local pollData = HttpService:JSONDecode(pollResult.Body)
						
						if pollData.injections and #pollData.injections > 0 then
							for _, injection in pollData.injections do
								addLog("📥 Receiving code: " .. injection.path, Color3.fromHex("#6c63ff"))
								findOrCreateScript(injection.path, injection.source, injection.action)
							end
						end
					elseif pollOk and not pollResult.Success then
						-- Session expired, reconnect
						addLog("⚠️ Session expired", Color3.fromHex("#f87171"))
						isConnected = false
					end
				end
			end)
			
			-- Start periodic tree sync
			task.spawn(function()
				while isConnected do
					task.wait(SYNC_INTERVAL)
					if not isConnected then break end
					
					local syncScripts = scanScripts()
					scriptCountLabel.Text = "📁 " .. #syncScripts .. " scripts synced"
					
					-- Update via poll (sends scripts in body)
					pcall(function()
						HttpService:RequestAsync({
							Url = SYNTRO_URL .. "/api/plugin/poll",
							Method = "POST",
							Headers = { ["Content-Type"] = "application/json" },
							Body = HttpService:JSONEncode({
								sessionId = sessionId,
								scripts = syncScripts,
							}),
						})
					end)
				end
			end)
		else
			isConnecting = false
			connectBtn.Text = "⚡ Connect"
			connectBtn.BackgroundColor3 = Color3.fromHex("#6c63ff")
			setStatus("Connection Failed", Color3.fromHex("#f87171"), "Is localhost:3000 running?")
			
			local errMsg = result and result.StatusMessage or "Unknown error"
			addLog("❌ Failed: " .. errMsg, Color3.fromHex("#f87171"))
			addLog("Make sure 'npm run dev' is running", Color3.fromHex("#888899"))
		end
	end)
end

local function doDisconnect()
	isConnected = false
	isConnecting = false
	sessionId = nil
	
	connectBtn.Text = "⚡ Connect"
	connectBtn.BackgroundColor3 = Color3.fromHex("#6c63ff")
	disconnectBtn.Visible = false
	setStatus("Disconnected", Color3.fromHex("#f87171"), "Click Connect to link with dashboard")
	scriptCountLabel.Text = ""
	addLog("🔌 Disconnected", Color3.fromHex("#888899"))
end

-- ═══════════════════════════════════════════════════════════════════════════════
-- EVENTS
-- ═══════════════════════════════════════════════════════════════════════════════
toggleButton.Click:Connect(function()
	widget.Enabled = not widget.Enabled
	toggleButton:SetActive(widget.Enabled)
	print("[Syntro] Toggle button clicked. Enabled state is now: " .. tostring(widget.Enabled))
end)

widget:GetPropertyChangedSignal("Enabled"):Connect(function()
	toggleButton:SetActive(widget.Enabled)
end)

-- Initialize toolbar button highlight state
toggleButton:SetActive(widget.Enabled)

connectBtn.MouseButton1Click:Connect(function()
	if isConnected then return end
	doConnect()
end)

disconnectBtn.MouseButton1Click:Connect(doDisconnect)

-- Hover effects
connectBtn.MouseEnter:Connect(function()
	if not isConnected and not isConnecting then
		connectBtn.BackgroundColor3 = Color3.fromHex("#5a52e0")
	end
end)
connectBtn.MouseLeave:Connect(function()
	if not isConnected and not isConnecting then
		connectBtn.BackgroundColor3 = Color3.fromHex("#6c63ff")
	end
end)

addLog("⚡ Syntro Plugin v2.0 loaded", Color3.fromHex("#6c63ff"))
addLog("Open web dashboard at localhost:3000", Color3.fromHex("#888899"))
print("[Syntro] Plugin v2.0 loaded! Open localhost:3000/dashboard")
