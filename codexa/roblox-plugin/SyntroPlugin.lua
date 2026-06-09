--[[
  Syntro Studio Plugin v2.1
  FIX: Roblox blocks localhost - use tunnel URL instead
  Paste your cloudflared tunnel URL in the box below and click Connect.
--]]

local POLL_INTERVAL = 3
local PLUGIN_VERSION = "v2.1"

local HttpService          = game:GetService("HttpService")
local ChangeHistoryService = game:GetService("ChangeHistoryService")
local ServerScriptService  = game:GetService("ServerScriptService")
local ServerStorage        = game:GetService("ServerStorage")
local ReplicatedStorage    = game:GetService("ReplicatedStorage")
local ReplicatedFirst      = game:GetService("ReplicatedFirst")
local StarterGui           = game:GetService("StarterGui")
local StarterPack          = game:GetService("StarterPack")
local StarterPlayer        = game:GetService("StarterPlayer")
local Workspace            = game:GetService("Workspace")

local isConnected  = false
local isConnecting = false
local sessionId    = nil
local syntroUrl    = ""

-- Widget setup
local toolbar     = plugin:CreateToolbar("Syntro AI")
local toggleBtn   = toolbar:CreateButton("Syntro", "Open Syntro AI", "")
local widgetInfo  = DockWidgetPluginGuiInfo.new(Enum.InitialDockState.Right, true, false, 320, 580, 280, 400)
local widget      = plugin:CreateDockWidgetPluginGui("SyntroWidget", widgetInfo)
widget.Title      = "Syntro AI"

for _, c in ipairs(widget:GetChildren()) do
	if c:IsA("GuiObject") or c:IsA("UIListLayout") or c:IsA("UIPadding") then c:Destroy() end
end

-- Main frame
local main = Instance.new("Frame")
main.Size = UDim2.new(1,0,1,0)
main.BackgroundColor3 = Color3.fromHex("#08080f")
main.BorderSizePixel = 0
main.Parent = widget

-- Header
local hdr = Instance.new("Frame")
hdr.Size = UDim2.new(1,0,0,52)
hdr.BackgroundColor3 = Color3.fromHex("#0d0d1a")
hdr.BorderSizePixel = 0
hdr.Parent = main
local hdrLine = Instance.new("Frame")
hdrLine.Size = UDim2.new(1,0,0,1)
hdrLine.Position = UDim2.new(0,0,1,-1)
hdrLine.BackgroundColor3 = Color3.fromHex("#1e1e3a")
hdrLine.BorderSizePixel = 0
hdrLine.Parent = hdr
local titleLbl = Instance.new("TextLabel")
titleLbl.Size = UDim2.new(1,-80,1,0)
titleLbl.Position = UDim2.new(0,14,0,0)
titleLbl.BackgroundTransparency = 1
titleLbl.Text = "⚡ Syntro"
titleLbl.TextColor3 = Color3.fromRGB(255,255,255)
titleLbl.TextSize = 17
titleLbl.Font = Enum.Font.GothamBold
titleLbl.TextXAlignment = Enum.TextXAlignment.Left
titleLbl.Parent = hdr
local verLbl = Instance.new("TextLabel")
verLbl.Size = UDim2.new(0,60,1,0)
verLbl.Position = UDim2.new(1,-70,0,0)
verLbl.BackgroundTransparency = 1
verLbl.Text = PLUGIN_VERSION
verLbl.TextColor3 = Color3.fromHex("#555577")
verLbl.TextSize = 12
verLbl.Font = Enum.Font.Gotham
verLbl.TextXAlignment = Enum.TextXAlignment.Right
verLbl.Parent = hdr

-- Status card
local statusCard = Instance.new("Frame")
statusCard.Size = UDim2.new(1,-24,0,68)
statusCard.Position = UDim2.new(0,12,0,62)
statusCard.BackgroundColor3 = Color3.fromHex("#111122")
statusCard.BorderSizePixel = 0
statusCard.Parent = main
Instance.new("UICorner", statusCard).CornerRadius = UDim.new(0,10)
local dot = Instance.new("Frame")
dot.Size = UDim2.new(0,10,0,10)
dot.Position = UDim2.new(0,14,0,16)
dot.BackgroundColor3 = Color3.fromHex("#f87171")
dot.BorderSizePixel = 0
dot.Parent = statusCard
Instance.new("UICorner", dot).CornerRadius = UDim.new(1,0)
local statusTxt = Instance.new("TextLabel")
statusTxt.Size = UDim2.new(1,-36,0,22)
statusTxt.Position = UDim2.new(0,30,0,8)
statusTxt.BackgroundTransparency = 1
statusTxt.Text = "Disconnected"
statusTxt.TextColor3 = Color3.fromHex("#f87171")
statusTxt.TextSize = 14
statusTxt.Font = Enum.Font.GothamBold
statusTxt.TextXAlignment = Enum.TextXAlignment.Left
statusTxt.Parent = statusCard
local statusSub = Instance.new("TextLabel")
statusSub.Size = UDim2.new(1,-28,0,18)
statusSub.Position = UDim2.new(0,14,0,40)
statusSub.BackgroundTransparency = 1
statusSub.Text = "Paste tunnel URL below and click Connect"
statusSub.TextColor3 = Color3.fromHex("#555577")
statusSub.TextSize = 11
statusSub.Font = Enum.Font.Gotham
statusSub.TextXAlignment = Enum.TextXAlignment.Left
statusSub.Parent = statusCard

-- URL label
local urlLbl = Instance.new("TextLabel")
urlLbl.Size = UDim2.new(1,-24,0,16)
urlLbl.Position = UDim2.new(0,12,0,142)
urlLbl.BackgroundTransparency = 1
urlLbl.Text = "TUNNEL URL  (e.g. https://xxxx.trycloudflare.com)"
urlLbl.TextColor3 = Color3.fromHex("#444466")
urlLbl.TextSize = 10
urlLbl.Font = Enum.Font.GothamBold
urlLbl.TextXAlignment = Enum.TextXAlignment.Left
urlLbl.Parent = main

-- URL box
local urlBox = Instance.new("TextBox")
urlBox.Size = UDim2.new(1,-24,0,34)
urlBox.Position = UDim2.new(0,12,0,160)
urlBox.BackgroundColor3 = Color3.fromHex("#111122")
urlBox.BorderSizePixel = 0
urlBox.Text = ""
urlBox.PlaceholderText = "http://127.0.0.1.nip.io:3000"
urlBox.TextColor3 = Color3.fromHex("#aaaacc")
urlBox.PlaceholderColor3 = Color3.fromHex("#333355")
urlBox.TextSize = 11
urlBox.Font = Enum.Font.RobotoMono
urlBox.ClearTextOnFocus = false
urlBox.TextXAlignment = Enum.TextXAlignment.Left
urlBox.TextTruncate = Enum.TextTruncate.AtEnd
urlBox.Parent = main
Instance.new("UICorner", urlBox).CornerRadius = UDim.new(0,8)
local urlPad = Instance.new("UIPadding")
urlPad.PaddingLeft = UDim.new(0,10)
urlPad.Parent = urlBox

-- Connect button
local connectBtn = Instance.new("TextButton")
connectBtn.Size = UDim2.new(1,-24,0,44)
connectBtn.Position = UDim2.new(0,12,0,204)
connectBtn.BackgroundColor3 = Color3.fromHex("#6c63ff")
connectBtn.Font = Enum.Font.GothamBold
connectBtn.TextSize = 14
connectBtn.TextColor3 = Color3.new(1,1,1)
connectBtn.Text = "⚡ Connect"
connectBtn.BorderSizePixel = 0
connectBtn.Parent = main
Instance.new("UICorner", connectBtn).CornerRadius = UDim.new(0,10)

-- Disconnect button
local discBtn = Instance.new("TextButton")
discBtn.Size = UDim2.new(1,-24,0,32)
discBtn.Position = UDim2.new(0,12,0,256)
discBtn.BackgroundColor3 = Color3.fromHex("#1e1e3a")
discBtn.Font = Enum.Font.GothamBold
discBtn.TextSize = 13
discBtn.TextColor3 = Color3.fromHex("#f87171")
discBtn.Text = "Disconnect"
discBtn.BorderSizePixel = 0
discBtn.Visible = false
discBtn.Parent = main
Instance.new("UICorner", discBtn).CornerRadius = UDim.new(0,8)

-- Script count
local scriptLbl = Instance.new("TextLabel")
scriptLbl.Size = UDim2.new(1,-24,0,18)
scriptLbl.Position = UDim2.new(0,12,0,296)
scriptLbl.BackgroundTransparency = 1
scriptLbl.Text = ""
scriptLbl.TextColor3 = Color3.fromHex("#34d399")
scriptLbl.TextSize = 12
scriptLbl.Font = Enum.Font.Gotham
scriptLbl.TextXAlignment = Enum.TextXAlignment.Left
scriptLbl.Parent = main

-- Divider
local div = Instance.new("Frame")
div.Size = UDim2.new(1,-24,0,1)
div.Position = UDim2.new(0,12,0,320)
div.BackgroundColor3 = Color3.fromHex("#1e1e3a")
div.BorderSizePixel = 0
div.Parent = main

-- Log scroll
local logLbl = Instance.new("TextLabel")
logLbl.Size = UDim2.new(1,-24,0,16)
logLbl.Position = UDim2.new(0,12,0,328)
logLbl.BackgroundTransparency = 1
logLbl.Text = "LOG"
logLbl.TextColor3 = Color3.fromHex("#333355")
logLbl.TextSize = 10
logLbl.Font = Enum.Font.GothamBold
logLbl.TextXAlignment = Enum.TextXAlignment.Left
logLbl.Parent = main

local logScroll = Instance.new("ScrollingFrame")
logScroll.Size = UDim2.new(1,-24,0,160)
logScroll.Position = UDim2.new(0,12,0,346)
logScroll.BackgroundColor3 = Color3.fromHex("#0a0a18")
logScroll.BorderSizePixel = 0
logScroll.ScrollBarThickness = 3
logScroll.ScrollBarImageColor3 = Color3.fromHex("#333355")
logScroll.CanvasSize = UDim2.new(0,0,0,0)
logScroll.AutomaticCanvasSize = Enum.AutomaticSize.Y
logScroll.Parent = main
Instance.new("UICorner", logScroll).CornerRadius = UDim.new(0,8)
local logList = Instance.new("UIListLayout")
logList.Padding = UDim.new(0,2)
logList.Parent = logScroll
local logPad = Instance.new("UIPadding")
logPad.PaddingLeft = UDim.new(0,8)
logPad.PaddingRight = UDim.new(0,8)
logPad.PaddingTop = UDim.new(0,6)
logPad.PaddingBottom = UDim.new(0,6)
logPad.Parent = logScroll

-- ═══════════════════════════
-- HELPERS
-- ═══════════════════════════
local function log(msg, color)
	local l = Instance.new("TextLabel")
	l.Size = UDim2.new(1,0,0,16)
	l.BackgroundTransparency = 1
	l.Text = os.date("%H:%M:%S") .. "  " .. msg
	l.TextColor3 = color or Color3.fromHex("#aaaacc")
	l.TextSize = 11
	l.Font = Enum.Font.RobotoMono
	l.TextXAlignment = Enum.TextXAlignment.Left
	l.TextTruncate = Enum.TextTruncate.AtEnd
	l.Parent = logScroll
	task.defer(function() logScroll.CanvasPosition = Vector2.new(0, math.huge) end)
end

local function setStatus(txt, color, sub)
	statusTxt.Text = txt
	statusTxt.TextColor3 = color
	dot.BackgroundColor3 = color
	if sub then statusSub.Text = sub end
end

local function scanScripts()
	local results = {}
	local containers = {ServerScriptService, ServerStorage, ReplicatedStorage, ReplicatedFirst, StarterGui, StarterPack, StarterPlayer, Workspace}
	local function scan(obj, path)
		for _, c in ipairs(obj:GetChildren()) do
			local p = path .. "." .. c.Name
			if c:IsA("Script") or c:IsA("LocalScript") or c:IsA("ModuleScript") then
				local src = ""
				pcall(function() src = c.Source end)
				table.insert(results, {name=c.Name, className=c.ClassName, path=p, source=src})
			end
			scan(c, p)
		end
	end
	for _, cont in ipairs(containers) do scan(cont, cont.Name) end
	return results
end

-- ═══════════════════════════
-- DISCONNECT
-- ═══════════════════════════
local function doDisconnect()
	isConnected = false
	isConnecting = false
	sessionId = nil
	connectBtn.Text = "⚡ Connect"
	connectBtn.BackgroundColor3 = Color3.fromHex("#6c63ff")
	connectBtn.Active = true
	discBtn.Visible = false
	scriptLbl.Text = ""
	setStatus("Disconnected", Color3.fromHex("#f87171"), "Paste tunnel URL below and click Connect")
	log("🔌 Disconnected", Color3.fromHex("#f87171"))
end

-- ═══════════════════════════
-- CONNECT
-- ═══════════════════════════
local function doConnect()
	if isConnecting or isConnected then return end

	-- Get URL from box (default to 127.0.0.1.nip.io:3000)
	local url = urlBox.Text:match("^%s*(.-)%s*$"):gsub("/$","")
	if url == "" then
		url = "http://127.0.0.1.nip.io:3000"
		urlBox.Text = url
	end
	syntroUrl = url

	isConnecting = true
	connectBtn.Text = "Connecting…"
	connectBtn.BackgroundColor3 = Color3.fromHex("#4a4480")
	connectBtn.Active = false
	setStatus("Connecting…", Color3.fromHex("#fbbf24"), "Scanning scripts…")
	log("🔍 Scanning scripts…", Color3.fromHex("#6c63ff"))

	task.spawn(function()
		local scripts = scanScripts()
		-- Use MarketplaceService to get the real published game name instead of
		-- the local file name (which increments as Place1, Place2, etc.)
		local gameName = "Untitled"
		pcall(function()
			local info = game:GetService("MarketplaceService"):GetProductInfo(game.PlaceId)
			if info and info.Name and info.Name ~= "" then
				gameName = info.Name
			end
		end)
		if gameName == "Untitled" then
			-- Fallback: strip trailing numbers from game.Name (e.g. "Place5" → "Place")
			local raw = tostring(game.Name)
			gameName = raw:match("^(.-)%d*$") or raw
			if gameName == "" then gameName = raw end
		end
		log("📦 Found " .. #scripts .. " scripts", Color3.fromHex("#6c63ff"))
		log("🌐 POST → " .. syntroUrl .. "/api/plugin/connect", Color3.fromHex("#fbbf24"))

		local ok, res = pcall(function()
			return HttpService:RequestAsync({
				Url = syntroUrl .. "/api/plugin/connect",
				Method = "POST",
				Headers = {["Content-Type"] = "application/json"},
				Body = HttpService:JSONEncode({gameName=gameName, placeId=tostring(game.PlaceId), scripts=scripts}),
			})
		end)

		if ok and res.StatusCode == 200 then
			local data = HttpService:JSONDecode(res.Body)
			sessionId   = data.sessionId
			isConnected = true
			isConnecting = false
			connectBtn.Text = "✅ Connected"
			connectBtn.BackgroundColor3 = Color3.fromHex("#16a34a")
			connectBtn.Active = false
			discBtn.Visible = true
			setStatus("Connected ✓", Color3.fromHex("#34d399"), gameName)
			scriptLbl.Text = "📁 " .. #scripts .. " scripts synced"
			log("✅ Connected — session: " .. tostring(sessionId), Color3.fromHex("#34d399"))

			-- Poll loop (sends scripts list and pulls injections)
			task.spawn(function()
				while isConnected do
					task.wait(POLL_INTERVAL)
					if not isConnected then break end
					
					local currentScripts = scanScripts()
					scriptLbl.Text = "📁 " .. #currentScripts .. " scripts synced"
					
					local pok, pr = pcall(function()
						return HttpService:RequestAsync({
							Url = syntroUrl .. "/api/plugin/poll",
							Method = "POST",
							Headers = {["Content-Type"] = "application/json"},
							Body = HttpService:JSONEncode({
								sessionId = sessionId,
								scripts = currentScripts
							}),
						})
					end)
					
					if pok and pr.StatusCode == 200 then
						local pd = HttpService:JSONDecode(pr.Body)
						if pd.injections and #pd.injections > 0 then
							for _, inj in ipairs(pd.injections) do
								log("💉 Inject → " .. inj.path, Color3.fromHex("#fbbf24"))
								pcall(function()
									-- Normalize path: replace slash with dot, strip game. prefix, normalize nested StarterPlayer services
									local cleanPath = string.gsub(inj.path, "/", ".")
									cleanPath = string.gsub(cleanPath, "^game%.", "")
									
									if string.find(cleanPath, "^StarterPlayerScripts") then
										cleanPath = "StarterPlayer." .. cleanPath
									elseif string.find(cleanPath, "^StarterCharacterScripts") then
										cleanPath = "StarterPlayer." .. cleanPath
									end

									local parts = string.split(cleanPath, ".")
									local parent = game
									for i = 1, #parts - 1 do
										local part = parts[i]
										local child = parent:FindFirstChild(part)
										if not child then
											if parent == game then
												local serviceOk, service = pcall(function() return game:GetService(part) end)
												if serviceOk and service then
													child = service
												else
													child = Instance.new("Folder")
													child.Name = part
													child.Parent = parent
												end
											else
												child = Instance.new("Folder")
												child.Name = part
												child.Parent = parent
											end
										end
										parent = child
									end
									
									local scriptName = parts[#parts]
									local target = parent:FindFirstChild(scriptName)
									
									if target and not target:IsA("LuaSourceContainer") then
										pcall(function() target:Destroy() end)
										target = nil
									end
									
									if not target then
										local className = "Script"
										local lowerPath = string.lower(cleanPath)
										if string.find(lowerPath, "localscript") or string.find(lowerPath, "startergui") or string.find(lowerPath, "starterpack") or string.find(lowerPath, "replicatedfirst") or string.find(lowerPath, "starterplayer") then
											className = "LocalScript"
										elseif string.find(lowerPath, "modulescript") or string.find(lowerPath, "module") then
											className = "ModuleScript"
										end
										
										target = Instance.new(className)
										target.Name = scriptName
										target.Parent = parent
										log("🆕 Created " .. className .. ": " .. cleanPath, Color3.fromHex("#34d399"))
									end
									
									if target and target:IsA("LuaSourceContainer") then
										ChangeHistoryService:SetWaypoint("Syntro Inject")
										if inj.action == "append" then
											target.Source = target.Source .. "\n\n" .. inj.source
										else
											target.Source = inj.source
										end
										log("✅ Injected: " .. cleanPath, Color3.fromHex("#34d399"))
									else
										log("⚠️ Failed to resolve or create: " .. cleanPath, Color3.fromHex("#f87171"))
									end
								end)
							end
						end
					elseif not pok then
						log("⚠️ Poll failed — connection lost?", Color3.fromHex("#f87171"))
					end
				end
			end)

		else
			isConnecting = false
			local errMsg = ok and ("HTTP " .. tostring(res.StatusCode)) or tostring(res)
			setStatus("Failed", Color3.fromHex("#f87171"), errMsg)
			log("❌ " .. errMsg, Color3.fromHex("#f87171"))
			log("💡 Next.js app running? URL correct?", Color3.fromHex("#555577"))
			connectBtn.Text = "⚡ Retry"
			connectBtn.BackgroundColor3 = Color3.fromHex("#6c63ff")
			connectBtn.Active = true
		end
	end)
end

connectBtn.MouseButton1Click:Connect(doConnect)
discBtn.MouseButton1Click:Connect(doDisconnect)
toggleBtn.Click:Connect(function() widget.Enabled = not widget.Enabled end)

log("Syntro " .. PLUGIN_VERSION .. " ready", Color3.fromHex("#6c63ff"))
log("Leave box blank for default local sync", Color3.fromHex("#888899"))
print("[Syntro] v2.1 loaded — click Connect to sync locally")
