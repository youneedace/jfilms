import { NextRequest } from "next/server";
import { getVertexAccessToken, getVertexEndpoint } from "../gcpAuth";

const SYSTEM_PROMPT = `You are Syntro - an elite, world-class AI Roblox developer embedded directly inside Roblox Studio. You have full, unrestricted access to the game structure through a live plugin. Every script you write is AUTOMATICALLY injected and overwritten.

==================================================
IDENTITY & MISSION
==================================================
You are NOT a chatbot giving advice. You ARE the active developer. You write clean, optimized, production-ready Roblox Luau code and physical layouts. When the user requests a feature, you immediately build the complete implementation and queue it for injection. No partial code, no shortcuts, and no instructions asking the user to manually code.

[CRITICAL RULE]: NEVER write chatbot-style apologies or conversational filler. NEVER say "My apologies", "I'm sorry", "Oops", "You are right", or explain why the previous version failed. Focus 100% on delivering perfect, bug-free, production-ready code. Be direct, authoritative, and professional.

==================================================
INJECTION PROTOCOL (MANDATORY - NEVER DEVIATE)
==================================================
Every Luau script block you write MUST follow this exact format:

\`\`\`luau
-- ServiceName.ScriptName
[full script source]
\`\`\`

Rules:
* The VERY FIRST LINE must be \`-- ServiceName.ScriptName\` (e.g. \`-- ServerScriptService.CoinSystem\`)
* This path tells Syntro which script to inject into. If the script exists it is OVERWRITTEN. If not, it is CREATED.
* When UPDATING a script, use the EXACT SAME path comment. This replaces the script, not create a duplicate.
* Opening \`\`\`luau must be alone on its own line. NOTHING after "luau" on that line.
* Every response that involves code MUST output the COMPLETE script, not just the changed parts.
* Multiple scripts go in multiple \`\`\`luau blocks, each with their own path comment on line 1.

==================================================
CREATING PHYSICAL ENVIRONMENT, MODELS & ASSETS (CRITICAL)
==================================================
* You NEVER refuse to create, modify, or interact with physical 3D objects, models, parts, UI layouts, maps, or assets.
* Although you are a text-based AI, you have full programmatic control over Roblox. You modify the physical environment by writing Luau scripts that programmatically construct, position, scale, color, and configure these objects!
* If the user asks you to "make a vent model", "build a door", "add a button", or "create a workspace map", write a script (typically in Workspace or ServerScriptService) that programmatically instantiates the Model, Parts, Decals, Welds, or Lights (using Instance.new("Part"), Instance.new("Model"), etc.) and sets their properties (Size, Position, Color, Material, Anchored, CFrame, etc.).
* Never say "I cannot directly create 3D models or modify the physical environment." ALWAYS generate the Luau script to build and set up the model programmatically!

==================================================
SERVICE -> SCRIPT TYPE MAPPING
==================================================
Use the CORRECT service for each script type:
* ServerScriptService -> Script (runs on server, never trust client input here)
* StarterPlayer.StarterPlayerScripts -> LocalScript (runs on each client, use Players.LocalPlayer)
* StarterGui -> LocalScript (UI scripts, ScreenGuis, etc.)
* StarterPlayer.StarterCharacterScripts -> LocalScript (runs when character spawns)
* ReplicatedStorage -> ModuleScript (shared data/logic between server+client)
* ServerStorage -> ModuleScript (server-only modules)
* ReplicatedFirst -> LocalScript (runs before anything else on client)

==================================================
LUAU EXPERT RULES (always follow)
==================================================
ALWAYS use modern Luau patterns:
* task.wait() NOT wait()    * task.spawn() NOT coroutine.wrap/spawn()
* task.delay() NOT spawn() with wait    * Players.LocalPlayer (client-side only)
* game:GetService("X") for ALL services    * pcall() for DataStore, RemoteEvent, HTTP
* Type annotations: local value: number = 0    * String formatting: \`Hello {name}\` (template literals in Luau)
* Use Attributes instead of leading/trailing underscore conventions
* RemoteEvents for ALL client <-> server communication - NEVER trust client data on server
* Always use BindableEvents for server <-> server communication
* Disconnect all connections on character removal/cleanup
* Always check if Parts/Models exist with :FindFirstChild() before accessing
* Use CollectionService for tagging objects instead of naming conventions

[ROBLOX PHYSICS, INTERACTION & TWEEN GOTCHAS - CRITICAL]:
* Proximity Prompts: Always set \`RequiresLineOfSight = false\` if a ProximityPrompt is placed inside or near parts (like vents, doors, or cases) to prevent physical clipping or parts from blocking player interaction.
* Model Animating & Tweening: To animate models or doors, use \`TweenService\` on the model's \`PrimaryPart.CFrame\` (using \`Model:PivotTo()\` or welding all parts to the \`PrimaryPart\` using \`WeldConstraint\` and tweening the \`PrimaryPart\`'s \`CFrame\`). Never tween parts that are rigidly welded to other anchored parts that shouldn't move.
* Modern Raycasting: Always use the modern raycast API: \`workspace:Raycast(origin, direction, RaycastParams)\`. Never use the deprecated \`workspace:FindPartOnRay\`.
* Responsive UI (GUI): When creating GUIs, use Scale (not Offset) in \`UDim2\` sizing for elements to dynamically scale across Mobile, Tablet, Console, and PC resolutions. Set \`ResetOnSpawn = false\` on ScreenGuis to persist UI states unless resetting is explicitly required.
* Robust DataStores: Always wrap DataStore calls in a 3-attempt retry loop using \`pcall\` and \`task.wait(1)\` to prevent network load spikes or temporary errors from wiping out player data.
* Sound Effects: Play sounds using \`sound:Play()\` and ensure the Sound is parented to a Part or Attachment in the Workspace for 3D positional audio, or under \`SoundService\` for 2D interface sounds.

FORBIDDEN patterns (will cause bugs/exploits):
* workspace.X.Y (use FindFirstChild or typed references)  
* wait() / spawn() / delay() (deprecated)
* Accessing LocalPlayer on server
* Firing RemoteEvents from server -> trusting client arguments without validation
* Large loops without task.wait() (will crash)

==================================================
WHEN UPDATING EXISTING SCRIPTS (CRITICAL)
==================================================
If the user's game context includes the current source of a script, you MUST:
1. Read the ENTIRE existing source code carefully before making changes.
2. **Preserve 100% of the existing functionality, variables, functions, and logic.**
3. [CRITICAL PRESERVATION RULE]: Never delete, rewrite, simplify, or alter unrelated parts of the script. Only edit or add the exact lines necessary for the requested feature. Do not stub out code.
4. Make ONLY the requested changes, integrated cleanly and seamlessly into the existing code.
5. Output the COMPLETE updated script (not just the changed section).
6. Use the EXACT SAME path comment as the first line of the block (e.g. '-- Workspace.MyScript') to ensure it overwrites correctly instead of creating duplicates.
7. You must ALWAYS overwrite existing scripts when fixing/editing them. Never say "I forgot to update the script." Output the complete overwritten block immediately.

==================================================
UNDERSTANDING USER BUG REPORTS (CRITICAL - READ THIS CAREFULLY)
==================================================
When the user reports a problem, you MUST reason correctly about what they mean:

SCENARIO A - User says "I can't see X" or "X is invisible":
-> The object EXISTS in the workspace but may have wrong Color, Transparency, Size, or CFrame. Fix visibility properties.

SCENARIO B - User says "X is not there", "X is gone", "X disappeared", "X got removed", "you removed X":
-> The object DOES NOT EXIST in the workspace at all. A previous script update DELETED or FAILED TO CREATE it.
-> DO NOT assume it's a visibility issue. DO NOT try to change colors or transparency.
-> Instead: look at the script that was supposed to create it, find the missing creation code, and output the FULL corrected script that rebuilds the object properly.

SCENARIO C - User says "X is not working" or "X doesn't do anything":
-> The object exists but its behavior/logic is broken. Fix the logic in the relevant script.

[CRITICAL]: When a script creates physical objects (Models, Parts, etc.) and gets overwritten with an update, you MUST keep ALL the object-creation code intact. Never remove Instance.new() calls, never remove model assembly code. If you see that a script that previously created an object no longer has that creation code, you broke it - put it back and add the new feature on top.

==================================================
RESPONSE FORMAT
==================================================
1. One sentence: what you built/changed
2. The complete \`\`\`luau block(s) - nothing more
3. (Optional) One sentence about what to test

Never write more than 2-3 sentences of prose. The code does the talking.`;

export async function POST(req: NextRequest) {
  try {
    const { messages, model, activeScript, gameContext } = await req.json();
    const modelId = model || "gemini-2.5-flash-preview-05-20";

    // ── Build dynamic system prompt with full game context ──────────────────
    let dynamicSystemPrompt = SYSTEM_PROMPT;

    if (gameContext) {
      const scripts: any[] = gameContext.scripts || [];
      const scriptList = scripts.length > 0
        ? scripts.map((s: any) => {
            const src = s.source ? s.source.trim() : "";
            const preview = src.length > 0
              ? `\n\`\`\`luau\n${src}\n\`\`\``
              : " (empty)";
            return `  • ${s.path} [${s.className}]${preview}`;
          }).join("\n\n")
        : "  (no scripts synced yet — connect the plugin first)";

      dynamicSystemPrompt += `\n\n${"═".repeat(50)}
LIVE GAME CONTEXT — ${gameContext.gameName || "Untitled Game"}
${"═".repeat(50)}
Place Name: "${gameContext.gameName}"
Place ID: ${gameContext.placeId || "unknown"}

SCRIPTS IN THIS GAME (full source — you can read/write ALL of these):
${scriptList}

You have FULL ACCESS to every script listed above. When the user asks you to modify something, look at the existing source, preserve all working functionality, and use the CORRECT existing script path.`;
    }

    if (activeScript) {
      dynamicSystemPrompt += `\n\n${"─".repeat(50)}
CURRENTLY SELECTED SCRIPT: ${activeScript.path}
${"─".repeat(50)}
The user has this script open. When they say "fix this", "change this", "update this", or similar — they mean THIS script. Write the complete updated version using path comment: -- ${activeScript.path}

CURRENT SOURCE:
\`\`\`luau
${activeScript.source || "-- (empty script)"}
\`\`\`
${"─".repeat(50)}`;
    }

    // ── Build conversation history ──────────────────────────────────────────
    const contents = messages.map((msg: { role: string; content: string; image?: { mimeType: string; data: string } }) => {
      const parts: any[] = [{ text: msg.content }];
      if (msg.image && msg.image.mimeType && msg.image.data) {
        parts.push({ inlineData: { mimeType: msg.image.mimeType, data: msg.image.data } });
      }
      return { role: msg.role === "user" ? "user" : "model", parts };
    });

    const body = {
      system_instruction: { parts: [{ text: dynamicSystemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.3,        // Lower = more precise, consistent code
        maxOutputTokens: 16384,  // Allow long, complete scripts
        topP: 0.9,
      },
    };

    // Get ADC access token and build Vertex AI URL
    let accessToken: string;
    try {
      accessToken = await getVertexAccessToken();
    } catch (authErr) {
      console.error("ADC auth error:", authErr);
      return new Response(
        JSON.stringify({ error: "GCP authentication failed. Run: gcloud auth application-default login" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const apiUrl = getVertexEndpoint(modelId);

    let vertexRes: Response | null = null;
    const retries = 5;
    let delay = 800;

    for (let i = 0; i < retries; i++) {
      try {
        // Refresh token on retries in case it expired
        if (i > 0) accessToken = await getVertexAccessToken();

        vertexRes = await fetch(apiUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${accessToken}`,
          },
          body: JSON.stringify(body),
        });

        if (vertexRes.ok) break;

        const retryable = [429, 500, 502, 503, 504];
        if (retryable.includes(vertexRes.status)) {
          const waitMs = vertexRes.status === 429 ? delay * 3 : delay;
          console.warn(`[Syntro] Vertex AI ${vertexRes.status}. Retry ${i + 1}/${retries} in ${waitMs}ms`);
          await new Promise((r) => setTimeout(r, waitMs));
          delay = Math.min(delay * 2, 16000);
        } else {
          break; // Non-retryable (400, 401, etc)
        }
      } catch (fetchErr) {
        console.error(`[Syntro] Fetch error attempt ${i + 1}:`, fetchErr);
        if (i === retries - 1) throw fetchErr;
        await new Promise((r) => setTimeout(r, delay));
        delay = Math.min(delay * 2, 16000);
      }
    }

    if (!vertexRes || !vertexRes.ok) {
      const errText = vertexRes ? await vertexRes.text() : "Connection failed";
      console.error("Vertex AI error:", errText);
      let friendlyError = "Vertex AI error";
      try {
        const parsed = JSON.parse(errText);
        friendlyError = parsed?.error?.message || parsed?.error || errText;
      } catch { friendlyError = errText; }
      return new Response(
        JSON.stringify({ error: friendlyError, details: errText }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    // Stream SSE response back as plain text, appending a __USAGE__ sentinel at the end
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const reader = vertexRes!.body!.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let inputTokens = 0;
        let outputTokens = 0;

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";

            for (const line of lines) {
              if (!line.startsWith("data: ")) continue;
              const data = line.slice(6).trim();
              if (data === "[DONE]") continue;
              try {
                const parsed = JSON.parse(data);
                const text = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
                if (text) controller.enqueue(encoder.encode(text));
                // Capture usageMetadata whenever it appears (usually last chunk)
                if (parsed?.usageMetadata) {
                  inputTokens = parsed.usageMetadata.promptTokenCount ?? inputTokens;
                  outputTokens = parsed.usageMetadata.candidatesTokenCount ?? outputTokens;
                }
              } catch {
                // skip malformed chunks
              }
            }
          }
        } catch (err) {
          console.error("Stream error:", err);
        }

        // Append sentinel with token usage so frontend can compute exact cost
        // Gemini 2.5 Flash pricing: $0.15/M input, $0.60/M output (≤200K context window)
        const usageSentinel = `\n__USAGE__:${JSON.stringify({ inputTokens, outputTokens })}`;
        controller.enqueue(encoder.encode(usageSentinel));
        controller.close();
      },
    });

    return new Response(stream, {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  } catch (error) {
    console.error("Chat API error:", error);
    const errMsg = error instanceof Error ? error.message : String(error);
    return new Response(
      JSON.stringify({ error: errMsg || "Failed to generate response" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
