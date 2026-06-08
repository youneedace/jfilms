-- PASTE THIS IN STUDIO COMMAND BAR
-- Creates a red carpet walkway in the center of the map

local Workspace = game:GetService("Workspace")

-- Find the existing ground/baseplate
local ground = Workspace:FindFirstChild("Baseplate") or Workspace:FindFirstChild("Ground")

-- Red carpet settings
local carpetWidth = 40  -- Width of the red carpet
local carpetLength = 300  -- Length of the red carpet
local carpetHeight = 0.2  -- Thin, just above ground

-- Starting position (adjust based on your map)
local startPos = Vector3.new(0, 2.1, 0)  -- Slightly above ground level

-- Create red carpet part
local redCarpet = Instance.new("Part")
redCarpet.Name = "RedCarpet"
redCarpet.Size = Vector3.new(carpetWidth, carpetHeight, carpetLength)
redCarpet.Position = startPos
redCarpet.Anchored = true
redCarpet.CanCollide = false
redCarpet.TopSurface = Enum.SurfaceType.Smooth
redCarpet.BottomSurface = Enum.SurfaceType.Smooth
redCarpet.Material = Enum.Material.Fabric
redCarpet.Color = Color3.fromRGB(190, 35, 35)  -- Bright red
redCarpet.Parent = Workspace

-- Add texture/pattern (optional - adds red carpet texture)
local texture = Instance.new("Texture")
texture.Face = Enum.NormalId.Top
texture.StudsPerTileU = 10
texture.StudsPerTileV = 10
texture.Texture = "rbxasset://textures/SurfacesDefault/carpet.png"
texture.Color3 = Color3.fromRGB(200, 30, 30)
texture.Parent = redCarpet

-- Add subtle border lines (darker red on sides)
local function createBorder(xOffset)
	local border = Instance.new("Part")
	border.Name = "CarpetBorder"
	border.Size = Vector3.new(1, carpetHeight + 0.1, carpetLength)
	border.Position = startPos + Vector3.new(xOffset, 0, 0)
	border.Anchored = true
	border.CanCollide = false
	border.TopSurface = Enum.SurfaceType.Smooth
	border.BottomSurface = Enum.SurfaceType.Smooth
	border.Material = Enum.Material.Fabric
	border.Color = Color3.fromRGB(120, 20, 20)  -- Dark red
	border.Parent = Workspace
end

createBorder(carpetWidth/2)   -- Right border
createBorder(-carpetWidth/2)  -- Left border

print("✅ Red carpet created!")
print("📍 Position: " .. tostring(startPos))
print("📏 Size: " .. carpetWidth .. " x " .. carpetLength)
print("💡 Tip: Move the RedCarpet part to reposition it")
