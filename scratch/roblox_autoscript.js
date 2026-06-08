import { execSync } from 'child_process';

const luaScript = `
-- Create the Model group
local eggModel = Instance.new("Model")
eggModel.Name = "EggModel"
eggModel.Parent = workspace

-- Create the Egg
local egg = Instance.new("Part")
egg.Name = "Egg"
egg.Size = Vector3.new(3, 4.5, 3)
egg.Position = Vector3.new(0, 4, 0)
egg.Material = Enum.Material.SmoothPlastic
egg.Color = Color3.fromRGB(255, 239, 186)
egg.Anchored = true
egg.CanCollide = true
egg.Parent = eggModel

local mesh = Instance.new("SpecialMesh")
mesh.MeshType = Enum.MeshType.Sphere
mesh.Scale = Vector3.new(1, 1.25, 1)
mesh.Parent = egg

local highlight = Instance.new("Highlight")
highlight.OutlineColor = Color3.fromRGB(255, 255, 255)
highlight.OutlineTransparency = 0.1
highlight.FillTransparency = 1
highlight.Parent = egg

local glow = Instance.new("Part")
glow.Name = "Aura"
glow.Shape = Enum.PartType.Ball
glow.Size = Vector3.new(5.5, 5.5, 5.5)
glow.Position = egg.Position
glow.Material = Enum.Material.Neon
glow.Color = Color3.fromRGB(255, 215, 0)
glow.Transparency = 0.85
glow.CanCollide = false
glow.Anchored = true
glow.Parent = eggModel

-- Create the script templates for Antigravity to edit
local sss = game:GetService("ServerScriptService")
local leaderstatsScript = sss:FindFirstChild("Leaderstats") or Instance.new("Script")
leaderstatsScript.Name = "Leaderstats"
leaderstatsScript.Source = "-- Leaderstats script placeholder\\\\n"
leaderstatsScript.Parent = sss

local mainGameScript = sss:FindFirstChild("MainGame") or Instance.new("Script")
mainGameScript.Name = "MainGame"
mainGameScript.Source = "-- MainGame script placeholder\\\\n"
mainGameScript.Parent = sss

local rep = game:GetService("ReplicatedStorage")
local growRequest = rep:FindFirstChild("GrowRequest") or Instance.new("RemoteEvent")
growRequest.Name = "GrowRequest"
growRequest.Parent = rep

print("Setup completed successfully!")
`.trim();

// Set the clipboard to the script content
// We escape single quotes for applescript
const escapedScript = luaScript.replace(/"/g, '\\"').replace(/'/g, "'");

const appleScript = `
tell application "RobloxStudio" to activate
delay 0.5
set the clipboard to "${escapedScript.replace(/\n/g, '\\n').replace(/\r/g, '')}"
tell application "System Events"
	-- Focus the Command Bar in Roblox Studio
	keystroke "9" using command down
	delay 0.2
	
	-- Paste the script
	keystroke "v" using command down
	delay 0.2
	
	-- Press Enter (key code 36 is Return)
	key code 36
end tell
`;

try {
  console.log("Running AppleScript to automate Roblox Studio setup...");
  const tempScriptPath = '/tmp/roblox_autoscript.scpt';
  execSync(`echo '${appleScript.replace(/'/g, "'\\''")}' > ${tempScriptPath}`);
  execSync(`osascript ${tempScriptPath}`);
  console.log("AppleScript ran successfully! Check Roblox Studio to see if the egg appeared.");
} catch (err) {
  console.error("Failed to run AppleScript automation:", err.message);
}
