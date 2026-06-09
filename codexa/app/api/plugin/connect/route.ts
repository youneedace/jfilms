import { NextRequest } from "next/server";
import { sessions } from "../store";

// Plugin calls this to connect and send game tree
export async function POST(req: NextRequest) {
  try {
    const { gameName, placeId, scripts } = await req.json();
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    sessions.set(sessionId, {
      sessionId,
      gameName: gameName || "Untitled Game",
      placeId: placeId || "0",
      scripts: scripts || [],
      connectedAt: Date.now(),
      lastPing: Date.now(),
      pendingInjections: [],
    });

    console.log(`[Syntro] Plugin connected: ${gameName} (${scripts?.length || 0} scripts)`);

    return Response.json({
      success: true,
      sessionId,
      message: "Connected to Syntro!",
    });
  } catch (error) {
    console.error("Connect error:", error);
    return Response.json({ error: "Failed to connect" }, { status: 500 });
  }
}

// Dashboard checks connection status
export async function GET() {
  let activeSession = null;
  for (const session of sessions.values()) {
    if (Date.now() - session.lastPing < 30000) {
      if (!activeSession || session.lastPing > activeSession.lastPing) {
        activeSession = session;
      }
    }
  }

  if (!activeSession) {
    return Response.json({ connected: false });
  }

  return Response.json({
    connected: true,
    sessionId: activeSession.sessionId,
    gameName: activeSession.gameName,
    placeId: activeSession.placeId,
    scripts: activeSession.scripts,
    connectedAt: activeSession.connectedAt,
  });
}
