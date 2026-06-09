import { NextRequest } from "next/server";
import { getActiveSession } from "../store";

// Dashboard calls this to queue code for injection into Studio
export async function POST(req: NextRequest) {
  try {
    const { path, source, action } = await req.json();
    const session = getActiveSession();

    if (!session) {
      return Response.json({ error: "No plugin connected" }, { status: 400 });
    }

    session.pendingInjections.push({
      path: path || "ServerScriptService/SyntroGenerated",
      source: source || "",
      action: action || "create", // "create" | "replace" | "append"
    });

    return Response.json({ success: true, message: "Code queued for injection" });
  } catch {
    return Response.json({ error: "Inject failed" }, { status: 500 });
  }
}
