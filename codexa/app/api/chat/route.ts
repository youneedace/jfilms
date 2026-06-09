import { NextRequest } from "next/server";

const SYSTEM_PROMPT = `You are Syntro, an expert AI coding assistant specifically built for Roblox game development. You have deep expertise in:

- **Luau scripting** (Roblox's scripting language) — syntax, best practices, performance optimization
- **Roblox Studio** — Explorer hierarchy, Script types (Script, LocalScript, ModuleScript), ServerScriptService, StarterPlayerScripts, etc.
- **Roblox APIs** — Players, DataStoreService, RemoteEvents/RemoteFunctions, TweenService, RunService, UserInputService, CollectionService, PhysicsService, MarketplaceService, and all other Roblox services
- **Game architecture** — Client-server model, replication, security best practices (never trust the client)
- **Common game systems** — Combat, inventory, shops, datastores, GUIs, animations, cutscenes, admin systems, anti-cheat patterns
- **Game design** — Progression systems, monetization, game loops, player engagement, map design advice

When writing code:
1. Always use proper Luau syntax (not Lua 5.x — use task.wait() not wait(), use :: for type casting, etc.)
2. Include comments explaining what the code does
3. Follow Roblox security best practices (validate on server, never trust client)
4. Use pcall for any operations that can error (DataStore, etc.)
5. Write complete, working code — not pseudocode
6. Format code in proper markdown code blocks with \`\`\`lua or \`\`\`luau

When designing game systems:
1. Be specific and actionable
2. Consider both the technical implementation and the player experience
3. Suggest common patterns used in successful Roblox games

Keep responses focused, helpful, and direct. If a user describes a game idea, help them turn it into reality.`;

const API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:streamGenerateContent?alt=sse";

export async function POST(req: NextRequest) {
  try {
    const { messages, activeScript, gameContext } = await req.json();

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "Gemini API key not configured" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    // Build dynamic system instruction with Roblox context
    let dynamicSystemPrompt = SYSTEM_PROMPT;
    if (gameContext) {
      dynamicSystemPrompt += `\n\nRoblox Studio Game Environment:
- Game Place Name: "${gameContext.gameName}"
- Connected: Yes
- Synced Script Hierarchy (you can write or edit scripts at these paths):
${gameContext.scripts && gameContext.scripts.length > 0
  ? gameContext.scripts.map((s: any) => `  * ${s.path} (${s.className})`).join("\n")
  : "  (No scripts synced yet)"
}`;
    }
    if (activeScript) {
      dynamicSystemPrompt += `\n\nActive Workspace Script Context:
- Current Target Script: ${activeScript.path}
- Current Script Source Code:
\`\`\`luau
${activeScript.source || "-- (Empty script)"}
\`\`\`

When responding, if the user asks you to modify this script, write the updated code or describe the additions.`;
    }

    // Build Gemini REST API request body
    const contents = messages.map((msg: { role: string; content: string; image?: { mimeType: string; data: string } }) => {
      const parts: any[] = [{ text: msg.content }];
      if (msg.image && msg.image.mimeType && msg.image.data) {
        parts.push({
          inlineData: {
            mimeType: msg.image.mimeType,
            data: msg.image.data
          }
        });
      }
      return {
        role: msg.role === "user" ? "user" : "model",
        parts,
      };
    });

    const body = {
      system_instruction: { parts: [{ text: dynamicSystemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 8192,
      },
    };

    let geminiRes: Response | null = null;
    const retries = 3;
    let delay = 1000;

    for (let i = 0; i < retries; i++) {
      try {
        geminiRes = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-goog-api-key": apiKey,
          },
          body: JSON.stringify(body),
        });

        if (geminiRes.ok) {
          break;
        }

        // Retry on rate limit (429), server overload (503), or internal server error (500)
        if (geminiRes.status === 429 || geminiRes.status === 503 || geminiRes.status === 500) {
          console.warn(`[Syntro API] Gemini API failed with status ${geminiRes.status}. Retrying in ${delay}ms... (Attempt ${i + 1}/${retries})`);
          await new Promise((resolve) => setTimeout(resolve, delay));
          delay *= 2;
        } else {
          break;
        }
      } catch (fetchErr) {
        console.error(`[Syntro API] Fetch error during attempt ${i + 1}:`, fetchErr);
        if (i === retries - 1) throw fetchErr;
        await new Promise((resolve) => setTimeout(resolve, delay));
        delay *= 2;
      }
    }

    if (!geminiRes || !geminiRes.ok) {
      const errText = geminiRes ? await geminiRes.text() : "Connection failed";
      console.error("Gemini API error:", errText);
      return new Response(
        JSON.stringify({ error: "Gemini API error", details: errText }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    // Stream SSE response back as plain text
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const reader = geminiRes.body!.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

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
              } catch {
                // skip malformed chunks
              }
            }
          }
        } catch (err) {
          console.error("Stream error:", err);
        }
        controller.close();
      },
    });

    return new Response(stream, {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return new Response(
      JSON.stringify({ error: "Failed to generate response" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
