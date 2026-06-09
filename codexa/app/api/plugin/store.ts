// In-memory store for plugin connection state
// In production, use Redis or a database

interface ProjectScript {
  name: string;
  className: string;
  path: string;
  source: string;
}

interface PluginSession {
  sessionId: string;
  gameName: string;
  placeId: string;
  scripts: ProjectScript[];
  connectedAt: number;
  lastPing: number;
  pendingInjections: { path: string; source: string; action: string }[];
}

// Global store (persists across hot reloads in dev)
const globalStore = globalThis as unknown as { syntroSessions?: Map<string, PluginSession> };
if (!globalStore.syntroSessions) {
  globalStore.syntroSessions = new Map();
}

export const sessions = globalStore.syntroSessions;

export function getActiveSession(): PluginSession | null {
  // Return the most recently pinged session
  let latest: PluginSession | null = null;
  for (const session of sessions.values()) {
    if (Date.now() - session.lastPing < 30000) { // 30s timeout
      if (!latest || session.lastPing > latest.lastPing) {
        latest = session;
      }
    }
  }
  return latest;
}
