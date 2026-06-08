local changeHistoryService = game:GetService("ChangeHistoryService")
local toolbar = plugin:CreateToolbar("Antigravity Assistant")
local button = toolbar:CreateButton(
    "Setup Game", 
    "Spawn egg model and create standard script templates for Grow A Brainrot", 
    "rbxassetid://4458901886"
)

button.Click:Connect(function()
    if game.GameId ~= 10289169762 then
        warn("Antigravity: This setup button is configured for Grow A Brainrot (Universe 10289169762). Current Universe ID is " .. tostring(game.GameId))
        return
    end

    changeHistoryService:SetWaypoint("AntigravitySetupStart")

    -- 1. Create Egg Model
    local eggModel = workspace:FindFirstChild("EggModel")
    if not eggModel then
        eggModel = Instance.new("Model")
        eggModel.Name = "EggModel"
        eggModel.Parent = workspace
        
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
        
        print("Antigravity: Created EggModel in Workspace.")
    else
        print("Antigravity: EggModel already exists in Workspace.")
    end

    -- 2. Create Leaderstats Script in ServerScriptService
    local sss = game:GetService("ServerScriptService")
    local leaderstatsScript = sss:FindFirstChild("Leaderstats")
    if not leaderstatsScript then
        leaderstatsScript = Instance.new("Script")
        leaderstatsScript.Name = "Leaderstats"
        leaderstatsScript.Source = "-- Leaderstats script placeholder\n"
        leaderstatsScript.Parent = sss
        print("Antigravity: Created Leaderstats script in ServerScriptService.")
    end

    -- 3. Create MainGame Script in ServerScriptService
    local mainGameScript = sss:FindFirstChild("MainGame")
    if not mainGameScript then
        mainGameScript = Instance.new("Script")
        mainGameScript.Name = "MainGame"
        mainGameScript.Source = "-- MainGame script placeholder\n"
        mainGameScript.Parent = sss
        print("Antigravity: Created MainGame script in ServerScriptService.")
    end

    -- 4. Create ReplicatedStorage RemoteEvent
    local rep = game:GetService("ReplicatedStorage")
    local growRequest = rep:FindFirstChild("GrowRequest")
    if not growRequest then
        growRequest = Instance.new("RemoteEvent")
        growRequest.Name = "GrowRequest"
        growRequest.Parent = rep
        print("Antigravity: Created GrowRequest RemoteEvent in ReplicatedStorage.")
    end

    -- 5. Create EggDropRequest RemoteEvent
    local dropRequest = rep:FindFirstChild("EggDropRequest")
    if not dropRequest then
        dropRequest = Instance.new("RemoteEvent")
        dropRequest.Name = "EggDropRequest"
        dropRequest.Parent = rep
        print("Antigravity: Created EggDropRequest RemoteEvent in ReplicatedStorage.")
    end

    -- 6. Create EggCarryController LocalScript in StarterCharacterScripts
    local starterPlayer = game:GetService("StarterPlayer")
    local scs = starterPlayer:FindFirstChild("StarterCharacterScripts")
    if scs then
        local existingCarry = scs:FindFirstChild("EggCarryController")
        if existingCarry then
            existingCarry:Destroy()
        end
        local carryScript = Instance.new("LocalScript")
        carryScript.Name = "EggCarryController"
        carryScript.Source = [==[
-- EggCarryController: Two-handed egg carry + E key drop
local RunService = game:GetService("RunService")
local UIS = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local player = game.Players.LocalPlayer
local character = script.Parent

local carrying = false
local inputConn = nil

local function startCarrying()
    if carrying then return end
    carrying = true

    RunService:BindToRenderStep("EggCarryArms", Enum.RenderPriority.Character.Value + 1, function()
        if not carrying then return end
        local upperTorso = character:FindFirstChild("UpperTorso")
        if upperTorso then
            local rs = upperTorso:FindFirstChild("RightShoulder")
            local ls = upperTorso:FindFirstChild("LeftShoulder")
            if rs then
                rs.Transform = CFrame.Angles(math.rad(-50), math.rad(-20), math.rad(15))
            end
            if ls then
                ls.Transform = CFrame.Angles(math.rad(-50), math.rad(20), math.rad(-15))
            end
            local rla = character:FindFirstChild("RightLowerArm")
            if rla then
                local re = rla:FindFirstChild("RightElbow")
                if re then re.Transform = CFrame.Angles(math.rad(-30), 0, 0) end
            end
            local lla = character:FindFirstChild("LeftLowerArm")
            if lla then
                local le = lla:FindFirstChild("LeftElbow")
                if le then le.Transform = CFrame.Angles(math.rad(-30), 0, 0) end
            end
        else
            local torso = character:FindFirstChild("Torso")
            if torso then
                local rs = torso:FindFirstChild("Right Shoulder")
                local ls = torso:FindFirstChild("Left Shoulder")
                if rs then rs.Transform = CFrame.Angles(math.rad(-50), 0, math.rad(15)) end
                if ls then ls.Transform = CFrame.Angles(math.rad(-50), 0, math.rad(-15)) end
            end
        end
    end)

    inputConn = UIS.InputBegan:Connect(function(input, gameProcessed)
        if gameProcessed then return end
        if input.KeyCode == Enum.KeyCode.E then
            local dropEvent = ReplicatedStorage:FindFirstChild("EggDropRequest")
            if dropEvent then
                dropEvent:FireServer()
            end
        end
    end)
end

local function stopCarrying()
    if not carrying then return end
    carrying = false
    pcall(function() RunService:UnbindFromRenderStep("EggCarryArms") end)
    if inputConn then inputConn:Disconnect() inputConn = nil end
end

character.ChildAdded:Connect(function(child)
    if child:IsA("Tool") and child.Name == "DragonEgg" then
        task.wait(0.1)
        startCarrying()
        child.AncestryChanged:Connect(function(_, newParent)
            if newParent ~= character then
                stopCarrying()
            end
        end)
    end
end)

for _, child in ipairs(character:GetChildren()) do
    if child:IsA("Tool") and child.Name == "DragonEgg" then
        startCarrying()
    end
end
]==]
        carryScript.Parent = scs
        print("Antigravity: Created EggCarryController LocalScript in StarterCharacterScripts.")
    else
        warn("Antigravity: Could not find StarterCharacterScripts!")
    end

    changeHistoryService:SetWaypoint("AntigravitySetupEnd")
    print("Antigravity: Setup completed successfully!")
end)
