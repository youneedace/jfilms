import { NextRequest } from "next/server";

const PLAN_SYSTEM_PROMPT = `You are Syntro's Planning Mode AI — an expert Roblox game architect. 

When given a game idea or feature request, generate a detailed, structured development roadmap.

Format your response as follows:
1. **Project Overview** — Brief summary of what's being built
2. **Architecture** — How the game is structured (client/server split, key scripts)
3. **Phase 1: Foundation** — Core systems to build first (list each with file path + purpose)
4. **Phase 2: Core Features** — Main gameplay systems (list each)
5. **Phase 3: Polish** — UI, effects, sounds, optimization
6. **Key Technical Decisions** — Important choices (DataStore structure, RemoteEvent naming, etc.)
7. **Estimated Complexity** — Simple / Medium / Complex with reasoning

Always be specific to Roblox Studio structure. Include actual file paths like:
- ServerScriptService/GameService (Script)
- StarterPlayerScripts/ClientController (LocalScript)  
- ReplicatedStorage/Modules/ItemData (ModuleScript)

Be thorough, practical, and Roblox-specific.`;

const API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:streamGenerateContent?alt=sse";

export async function POST(req: NextRequest) {
  try {
    const { prompt } = await req.json();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return new Response(JSON.stringify({ error: "API key not configured" }), { status: 500 });
    }

    const body = {
      system_instruction: { parts: [{ text: PLAN_SYSTEM_PROMPT }] },
      contents: [{ role: "user", parts: [{ text: `Create a detailed Roblox development plan for: ${prompt}` }] }],
      generationConfig: { temperature: 0.6, maxOutputTokens: 8192 },
    };

    const geminiRes = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-goog-api-key": apiKey,
      },
      body: JSON.stringify(body),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return new Response(JSON.stringify({ error: "Gemini error", details: errText }), { status: 500 });
    }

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
              } catch { /* skip */ }
            }
          }
        } catch (err) {
          console.error("Stream error:", err);
        }
        controller.close();
      },
    });

    return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  } catch {
    return new Response(JSON.stringify({ error: "Failed to generate plan" }), { status: 500 });
  }
}
