-- MenuButtonsGui LocalScript
-- Add this as a LocalScript inside StarterGui

local Players = game:GetService("Players")
local player  = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")

-- ─── Asset IDs ────────────────────────────────────────────────────────────────
local BUTTONS = {
	{ name = "Shop",    assetId = "135330428709364" },
	{ name = "Rebirth", assetId = "96303512067900"  },
	{ name = "Index",   assetId = "140605661608003" },
	{ name = "Duels",   assetId = "75187615682780"  },
}

local BTN_SIZE = 100
local BTN_GAP  = 8

-- ─── Remove old GUI ───────────────────────────────────────────────────────────
local existing = playerGui:FindFirstChild("MenuButtonsGui")
if existing then existing:Destroy() end

-- ─── ScreenGui ────────────────────────────────────────────────────────────────
local gui = Instance.new("ScreenGui")
gui.Name           = "MenuButtonsGui"
gui.ResetOnSpawn   = false
gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
gui.IgnoreGuiInset = false
gui.Enabled        = false  -- hidden until icons are approved by Roblox

local totalW = BTN_SIZE * 2 + BTN_GAP
local totalH = BTN_SIZE * 2 + BTN_GAP

-- ─── Container in bottom-left ─────────────────────────────────────────────────
local frame = Instance.new("Frame")
frame.Name                   = "MenuFrame"
frame.BackgroundTransparency = 1
frame.Size                   = UDim2.new(0, totalW, 0, totalH)
frame.Position               = UDim2.new(0, 14, 1, -(totalH + 14))
frame.Parent                 = gui

local grid = Instance.new("UIGridLayout")
grid.CellSize    = UDim2.new(0, BTN_SIZE, 0, BTN_SIZE)
grid.CellPadding = UDim2.new(0, BTN_GAP, 0, BTN_GAP)
grid.SortOrder   = Enum.SortOrder.LayoutOrder
grid.Parent      = frame

-- ─── Buttons ──────────────────────────────────────────────────────────────────
for i, data in ipairs(BUTTONS) do
	local btn = Instance.new("ImageButton")
	btn.Name                   = data.name .. "MenuBtn"
	btn.Image                  = "rbxassetid://" .. data.assetId
	btn.BackgroundColor3       = Color3.fromRGB(50, 60, 80)
	btn.BackgroundTransparency = 0  -- visible background as fallback
	btn.BorderSizePixel        = 0
	btn.AutoButtonColor        = false
	btn.ScaleType              = Enum.ScaleType.Fit
	btn.LayoutOrder            = i
	btn.Parent                 = frame

	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 12)
	corner.Parent = btn

	btn.MouseEnter:Connect(function()
		btn.ImageTransparency = 0.1
	end)
	btn.MouseLeave:Connect(function()
		btn.ImageTransparency = 0
	end)
	btn.MouseButton1Down:Connect(function()
		btn.ImageTransparency = 0.25
	end)
	btn.MouseButton1Up:Connect(function()
		btn.ImageTransparency = 0.1
	end)
	btn.MouseButton1Click:Connect(function()
		print("[Menu] Clicked: " .. data.name)
	end)
end

gui.Parent = playerGui
print("[MenuButtons] GUI created! Frame size=" .. totalW .. "x" .. totalH)
