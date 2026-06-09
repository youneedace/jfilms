import { NextRequest } from "next/server";
import { sessions } from "../store";

// Plugin polls this for pending code injections + sends heartbeat
export async function POST(req: NextRequest) {
  try {
    const { sessionId, scripts } = await req.json();
    const session = sessions.get(sessionId);

    if (!session) {
      return Response.json({ error: "Session not found", reconnect: true }, { status: 404 });
    }

    // Update heartbeat + scripts
    session.lastPing = Date.now();
    if (scripts) {
      session.scripts = scripts;
    }

    // Return pending injections and clear them
    const pending = [...session.pendingInjections];
    session.pendingInjections = [];

    return Response.json({
      success: true,
      injections: pending,
    });
  } catch {
    return Response.json({ error: "Poll failed" }, { status: 500 });
  }
}
