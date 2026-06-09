"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";

// ── Types ──────────────────────────────────────────────────────────────────
interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  image?: {
    mimeType: string;
    data: string;
  };
  approvedPaths?: string[];
  selectedPaths?: string[];
}

interface Chat {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
}

// ── Helpers ────────────────────────────────────────────────────────────────
function parseMarkdown(text: string): string {
  // Split on every triple-backtick so odd-indexed segments are code blocks.
  // This is far more reliable than a regex — it can never miss a second block.
  const parts = text.split("```");
  let result = "";

  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) {
      // ── Plain text segment ───────────────────────────────────────────────
      let seg = parts[i];
      // Inline code (must run before bold/italic so backticks are consumed)
      seg = seg.replace(/`([^`]+)`/g, "<code>$1</code>");
      // Bold
      seg = seg.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
      // Italic
      seg = seg.replace(/\*(.*?)\*/g, "<em>$1</em>");
      // Horizontal rule (--- / ***) → just a divider line
      seg = seg.replace(/^[ \t]*(---|===|\*\*\*)[ \t]*$/gm, "<hr style=\"border-color:rgba(255,255,255,0.1);margin:10px 0\">");
      // Line breaks
      seg = seg.replace(/\n/g, "<br>");
      result += seg;
    } else {
      // ── Code block segment ───────────────────────────────────────────────
      // First line is the language tag (may have extra text after the lang)
      const newlineIdx = parts[i].indexOf("\n");
      let language = "luau";
      let code = parts[i];

      if (newlineIdx !== -1) {
        const firstLine = parts[i].slice(0, newlineIdx).trim();
        // Extract just the language word (e.g. "luau" from "luau -- comment")
        const langMatch = firstLine.match(/^([a-zA-Z0-9_+-]+)/);
        language = langMatch ? langMatch[1] : "luau";
        code = parts[i].slice(newlineIdx + 1);
      } else {
        // Entire segment on one line — treat whole thing as code, no lang
        const langMatch = parts[i].trim().match(/^([a-zA-Z0-9_+-]+)\s+([\s\S]+)$/);
        if (langMatch) {
          language = langMatch[1];
          code = langMatch[2];
        }
      }

      const injectBtnHtml = `<button class="inject-btn" onclick="window.injectCode(this.closest('.code-block-wrapper').querySelector('pre').innerText)">Inject</button>`;
      result += `<div class="code-block-wrapper"><div class="code-block-header"><span class="code-lang">${language}</span><div class="code-block-header-actions">${injectBtnHtml}<button class="copy-btn" onclick="navigator.clipboard.writeText(this.closest('.code-block-wrapper').querySelector('pre').innerText);this.textContent='Copied!';setTimeout(()=>this.textContent='Copy',2000)">Copy</button></div></div><pre><code>${escapeHtml(code.trim())}</code></pre></div>`;
    }
  }

  return result;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getSmartSuggestions(content: string): string[] {
  if (!content) return [];
  const match = content.match(/<suggestions>([\s\S]*?)<\/suggestions>/i);
  if (!match) return [];
  return match[1]
    .split("\n")
    .map(line => line.trim().replace(/^-\s*/, ""))
    .filter(line => line.length > 0);
}

function cleanContentOfSuggestions(content: string): string {
  if (!content) return "";
  return content.replace(/<suggestions>[\s\S]*?<\/suggestions>/gi, "").trim();
}

function generateId(): string {
  return Math.random().toString(36).slice(2, 9);
}

function getChatTitle(firstMessage: string): string {
  return firstMessage.length > 38
    ? firstMessage.slice(0, 38) + "…"
    : firstMessage;
}

interface ProjectScript {
  name: string;
  className: string;
  path: string;
  source: string;
}

interface ProposedScript {
  path: string;
  code: string;
  action: "create" | "replace";
  language: string;
}

function getProposedScripts(content: string, existingScripts: ProjectScript[]): ProposedScript[] {
  if (!content) return [];
  const parts = content.split("```");
  const list: ProposedScript[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const segment = parts[i];
    const newlineIdx = segment.indexOf("\n");
    let language = "luau";
    let code = segment;

    if (newlineIdx !== -1) {
      const firstLine = segment.slice(0, newlineIdx).trim();
      const langMatch = firstLine.match(/^([a-zA-Z0-9_+-]+)/);
      language = langMatch ? langMatch[1] : "luau";
      code = segment.slice(newlineIdx + 1);
    }

    if (language !== "luau" && language !== "lua" && language !== "script") continue;

    const trimmedCode = code.trim();
    if (!trimmedCode) continue;

    // Extract script path from comment e.g. "-- ServerScriptService.CoinSystem"
    let path = "";
    const lines = trimmedCode.split("\n").slice(0, 5);
    for (const line of lines) {
      const m = line.trim().match(/^--\s*([A-Z][a-zA-Z]+(?:[./][A-Za-z_][A-Za-z0-9_]*)+)/);
      if (m) {
        path = m[1].replace(/\//g, ".");
        break;
      }
    }

    if (!path) continue;

    const alreadyExists = existingScripts.some(
      (s) => s.path === path || s.path.toLowerCase() === path.toLowerCase()
    );

    list.push({
      path,
      code: trimmedCode,
      action: alreadyExists ? "replace" : "create",
      language,
    });
  }
  return list;
}

interface ProposedChangesListProps {
  msg: Message;
  pluginSession: {
    connected: boolean;
    sessionId?: string;
    gameName?: string;
    placeId?: string;
    scripts?: ProjectScript[];
  };
  setChats: (value: Chat[] | ((prev: Chat[]) => Chat[])) => void;
  chatId: string;
  showToast: (msg: string, type: "success" | "error") => void;
}

function ProposedChangesList({
  msg,
  pluginSession,
  setChats,
  chatId,
  showToast,
}: ProposedChangesListProps) {
  const proposed = getProposedScripts(msg.content, pluginSession.scripts ?? []);
  
  // default all to selected
  const [selectedPaths, setSelectedPaths] = useState<string[]>(() => {
    return msg.selectedPaths ?? proposed.map(p => p.path);
  });

  const [injectingPaths, setInjectingPaths] = useState<Record<string, boolean>>({});
  const [isInjectingAll, setIsInjectingAll] = useState(false);

  if (proposed.length === 0) return null;

  const approvedPaths = msg.approvedPaths ?? [];
  const isAllInjected = proposed.every(p => approvedPaths.includes(p.path));

  const handleToggle = (path: string) => {
    if (approvedPaths.includes(path)) return;
    setSelectedPaths(prev =>
      prev.includes(path) ? prev.filter(p => p !== path) : [...prev, path]
    );
  };

  const handleApproveAndInject = async () => {
    if (!pluginSession.connected) {
      showToast("Roblox Studio is not connected!", "error");
      return;
    }

    const toInject = proposed.filter(
      (p) => selectedPaths.includes(p.path) && !approvedPaths.includes(p.path)
    );
    if (toInject.length === 0) return;

    setIsInjectingAll(true);
    const newlyApproved = [...approvedPaths];

    for (const p of toInject) {
      setInjectingPaths((prev) => ({ ...prev, [p.path]: true }));
      try {
        const res = await fetch("/api/plugin/inject", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: p.path, source: p.code, action: p.action }),
        });
        if (res.ok) {
          newlyApproved.push(p.path);
        } else {
          showToast(`Failed to inject ${p.path}`, "error");
        }
      } catch {
        showToast(`Error injecting ${p.path}`, "error");
      }
      setInjectingPaths((prev) => ({ ...prev, [p.path]: false }));
    }

    setIsInjectingAll(false);

    // Save this back to the message object in our chats state
    setChats((prevChats) =>
      prevChats.map((c) =>
        c.id === chatId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === msg.id
                  ? { ...m, approvedPaths: newlyApproved, selectedPaths }
                  : m
              ),
            }
          : c
      )
    );

    const successCount = newlyApproved.length - approvedPaths.length;
    if (successCount === toInject.length) {
      showToast("Successfully approved and injected all scripts! ✅", "success");
    }
  };

  const handleFeedback = (happy: boolean) => {
    const promptInput = document.querySelector("textarea") as HTMLTextAreaElement;
    if (promptInput) {
      promptInput.value = happy
        ? "Yes, this works perfectly! I'm happy with these changes. 👍"
        : "The scripts need some changes. Here is the issue: ";
      promptInput.focus();
      promptInput.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div
      className="proposed-changes-pane"
      style={{
        marginTop: "14px",
        marginBottom: "6px",
        background: "rgba(255,255,255,0.02)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: "12px",
        padding: "16px",
        backdropFilter: "blur(10px)",
        boxShadow: "0 8px 32px rgba(0,0,0,0.25)",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              background: isAllInjected ? "#22c55e" : "#f97316",
              boxShadow: isAllInjected ? "0 0 10px #22c55e" : "0 0 10px #f97316",
            }}
          />
          <span style={{ fontSize: "12.5px", fontWeight: "600", color: "rgba(255,255,255,0.9)", letterSpacing: "-0.2px" }}>
            {isAllInjected ? "Approved Script Changes" : "Collaborative Script Approval"}
          </span>
        </div>
        <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.4)", fontWeight: "500" }}>
          {proposed.length} script{proposed.length > 1 ? "s" : ""} proposed
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        {proposed.map((p) => {
          const isApproved = approvedPaths.includes(p.path);
          const isSelected = selectedPaths.includes(p.path);
          const isInjecting = injectingPaths[p.path];

          return (
            <div
              key={p.path}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "12px 14px",
                background: isApproved ? "rgba(34,197,94,0.04)" : "rgba(255,255,255,0.01)",
                border: `1px solid ${isApproved ? "rgba(34,197,94,0.18)" : "rgba(255,255,255,0.06)"}`,
                borderRadius: "8px",
                transition: "all 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "12px", width: "80%" }}>
                <input
                  type="checkbox"
                  checked={isApproved ? true : isSelected}
                  disabled={isApproved || isInjecting || isInjectingAll}
                  onChange={() => handleToggle(p.path)}
                  style={{
                    cursor: isApproved ? "default" : "pointer",
                    accentColor: "#f97316",
                    width: "15px",
                    height: "15px",
                    borderRadius: "4px",
                  }}
                />
                <div style={{ display: "flex", flexDirection: "column", gap: "3px", overflow: "hidden" }}>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "500",
                      color: isApproved ? "#4ade80" : "rgba(255,255,255,0.85)",
                      fontFamily: "var(--font-mono)",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                    }}
                  >
                    {p.path}
                  </span>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <span
                      style={{
                        fontSize: "9px",
                        padding: "2px 6px",
                        borderRadius: "4px",
                        background: p.action === "create" ? "rgba(34,197,94,0.1)" : "rgba(249,115,22,0.1)",
                        color: p.action === "create" ? "#4ade80" : "#fb923c",
                        fontWeight: "700",
                        letterSpacing: "0.2px",
                      }}
                    >
                      {p.action === "create" ? "NEW SCRIPT" : "MODIFY"}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                {isInjecting ? (
                  <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.4)" }}>Injecting...</span>
                ) : isApproved ? (
                  <span
                    style={{
                      fontSize: "11px",
                      color: "#4ade80",
                      fontWeight: "700",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    Applied
                  </span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          display: "flex",
          gap: "10px",
          alignItems: "center",
          borderTop: "1px solid rgba(255,255,255,0.06)",
          paddingTop: "12px",
          marginTop: "4px",
        }}
      >
        {isAllInjected ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              background: "rgba(34,197,94,0.08)",
              border: "1px solid rgba(34,197,94,0.18)",
              color: "#4ade80",
              padding: "8px 16px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: "600",
              width: "100%",
              justifyContent: "center",
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
            Injected & Connected successfully
          </div>
        ) : (
          <button
            onClick={handleApproveAndInject}
            disabled={selectedPaths.length === 0 || isInjectingAll || !pluginSession.connected}
            style={{
              flex: "1",
              background:
                selectedPaths.length === 0 || !pluginSession.connected
                  ? "rgba(255,255,255,0.04)"
                  : "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
              border:
                selectedPaths.length === 0 || !pluginSession.connected
                  ? "1px solid rgba(255,255,255,0.06)"
                  : "none",
              color:
                selectedPaths.length === 0 || !pluginSession.connected
                  ? "rgba(255,255,255,0.25)"
                  : "white",
              padding: "9px 16px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: "600",
              cursor:
                selectedPaths.length === 0 || isInjectingAll || !pluginSession.connected
                  ? "not-allowed"
                  : "pointer",
              transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
              boxShadow:
                selectedPaths.length === 0 || !pluginSession.connected
                  ? "none"
                  : "0 4px 14px rgba(249,115,22,0.25)",
            }}
          >
            {!pluginSession.connected
              ? "Roblox Studio Disconnected"
              : isInjectingAll
              ? "Injecting..."
              : `Approve & Inject Selected (${
                  selectedPaths.filter((path) => !approvedPaths.includes(path)).length
                })`}
          </button>
        )}
      </div>

      {isAllInjected && (
        <div
          className="collab-feedback-actions"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            marginTop: "4px",
            background: "rgba(255,255,255,0.01)",
            border: "1px solid rgba(255,255,255,0.04)",
            borderRadius: "8px",
            padding: "12px",
            alignItems: "center",
          }}
        >
          <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.45)", fontWeight: "500", marginBottom: "4px" }}>
            Are you happy with the result in Roblox Studio?
          </span>
          <div style={{ display: "flex", gap: "8px", width: "100%" }}>
            <button
              onClick={() => handleFeedback(true)}
              style={{
                flex: "1",
                background: "rgba(34,197,94,0.08)",
                border: "1px solid rgba(34,197,94,0.15)",
                color: "#4ade80",
                padding: "6px 12px",
                borderRadius: "6px",
                fontSize: "11.5px",
                fontWeight: "600",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
              onMouseOver={(e) => (e.currentTarget.style.background = "rgba(34,197,94,0.15)")}
              onMouseOut={(e) => (e.currentTarget.style.background = "rgba(34,197,94,0.08)")}
            >
              Yes, I'm happy! 👍
            </button>
            <button
              onClick={() => handleFeedback(false)}
              style={{
                flex: "1",
                background: "rgba(239,68,68,0.08)",
                border: "1px solid rgba(239,68,68,0.15)",
                color: "#f87171",
                padding: "6px 12px",
                borderRadius: "6px",
                fontSize: "11.5px",
                fontWeight: "600",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
              onMouseOver={(e) => (e.currentTarget.style.background = "rgba(239,68,68,0.15)")}
              onMouseOut={(e) => (e.currentTarget.style.background = "rgba(239,68,68,0.08)")}
            >
              Needs changes ❌
            </button>
          </div>
        </div>
      )}
    </div>
  );
}


interface FileTreeNode {
  name: string;
  fullName: string;
  isFolder: boolean;
  className?: string;
  children: { [key: string]: FileTreeNode };
}

function buildFileTree(scripts: ProjectScript[], filter: string): FileTreeNode {
  const root: FileTreeNode = { name: "game", fullName: "game", isFolder: true, children: {} };
  
  scripts.forEach(script => {
    if (filter && !script.path.toLowerCase().includes(filter.toLowerCase()) && !script.name.toLowerCase().includes(filter.toLowerCase())) {
      return;
    }
    // Clean up game. prefix
    let cleanPath = script.path;
    if (cleanPath.startsWith("game.")) {
      cleanPath = cleanPath.substring(5);
    }
    
    const parts = cleanPath.split(".");
    let current = root;
    
    parts.forEach((part, index) => {
      const isLast = index === parts.length - 1;
      const currentPath = parts.slice(0, index + 1).join(".");
      
      if (!current.children[part]) {
        current.children[part] = {
          name: part,
          fullName: currentPath,
          isFolder: !isLast,
          className: isLast ? script.className : undefined,
          children: {}
        };
      }
      current = current.children[part];
    });
  });
  
  return root;
}

// ── Example prompts ────────────────────────────────────────────────────────
const EXAMPLE_PROMPTS = [
  {
    icon: "⚔️",
    label: "Combat System",
    prompt: "Write a complete sword combat system with animations, damage, knockback, and a cooldown for Roblox Studio.",
  },
  {
    icon: "💾",
    label: "DataStore Save/Load",
    prompt: "Create a DataStore system to save and load player stats: coins, level, XP, and inventory items.",
  },
  {
    icon: "🏪",
    label: "Shop System",
    prompt: "Build a shop GUI system where players can buy items with coins. Include ServerScript, LocalScript, and RemoteEvents.",
  },
  {
    icon: "🌾",
    label: "Farming Game",
    prompt: "Design a farming system with seed planting, growth timers, watering, and harvesting mechanics.",
  },
];

// ── Models list ────────────────────────────────────────────────────────────
const MODELS_LIST = [
  // Text-out models (real Gemini API model IDs)
  { id: "gemini-2.5-flash-preview-05-20", name: "Gemini 2.5 Flash", category: "Text-out models" },
  { id: "gemini-2.5-pro-preview-05-06", name: "Gemini 2.5 Pro", category: "Text-out models" },
  { id: "gemini-2.0-flash", name: "Gemini 2.0 Flash", category: "Text-out models" },
  { id: "gemini-2.0-flash-lite", name: "Gemini 2.0 Flash Lite", category: "Text-out models" },
  { id: "gemini-1.5-flash", name: "Gemini 1.5 Flash", category: "Text-out models" },
  { id: "gemini-1.5-flash-8b", name: "Gemini 1.5 Flash 8B", category: "Text-out models" },
  { id: "gemini-1.5-pro", name: "Gemini 1.5 Pro", category: "Text-out models" },
];

const THEMES_LIST = [
  { id: "Stud UI", name: "Stud UI 🔵🟡", colors: "Blue Header, Dark Body, Stark Outline", preview: ["#00a2ff", "#1e2026", "#000000"] },
  { id: "Dracula", name: "Dracula 🟣🔴", colors: "Purple Header, Dark Purple Body, Dark Outline", preview: ["#a050dc", "#181420", "#201c2c"] },
  { id: "Zap", name: "Zap 🔴🟢", colors: "Orange Header, Muted Gray Body, Lime Action", preview: ["#ff6400", "#141414", "#78ff00"] },
  { id: "Custom", name: "Custom ⚪⚫", colors: "Fully Customizable style", preview: ["#555555", "#1c1c1c", "#aaaaaa"] },
];

// ── Main Dashboard ─────────────────────────────────────────────────────────
export default function Dashboard() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [username, setUsername] = useState("Builder");
  const [totalSpentUsd, setTotalSpentUsd] = useState(0); // cumulative real $ spent
  const [streamingCostUsd, setStreamingCostUsd] = useState(0); // live estimate during current stream
  const [sessionMessages, setSessionMessages] = useState(0); // messages sent this session
  const [lastMsgCost, setLastMsgCost] = useState(0); // cost of last message
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Roblox Studio integration state
  const [pluginSession, setPluginSession] = useState<{
    connected: boolean;
    sessionId?: string;
    gameName?: string;
    placeId?: string;
    scripts?: ProjectScript[];
    connectedAt?: number;
  }>({ connected: false });
  const [selectedScriptPath, setSelectedScriptPath] = useState<string | null>(null);
  const [searchScriptQuery, setSearchScriptQuery] = useState("");
  const [showSyncPane, setShowSyncPane] = useState(true);
  const [isInjecting, setIsInjecting] = useState(false);
  
  // Injection modal state
  const [injectionModalOpen, setInjectionModalOpen] = useState(false);
  const [codeToInject, setCodeToInject] = useState("");
  const [injectionPath, setInjectionPath] = useState("");
  const [injectionAction, setInjectionAction] = useState<"create" | "replace" | "append">("create");
  
  // Toast notifications
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);
  
  // Credits popover state and ref
  const [showCreditsPopover, setShowCreditsPopover] = useState(false);
  const creditsRef = useRef<HTMLDivElement>(null);

  // Image upload state and ref
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showImageTooltip, setShowImageTooltip] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragCounter = useRef(0);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [selectedModel, setSelectedModel] = useState<string>("gemini-2.5-flash-preview-05-20");
  const [showModelDropdown, setShowModelDropdown] = useState<boolean>(false);
  const modelRef = useRef<HTMLDivElement>(null);
  const [selectedTheme, setSelectedTheme] = useState<string>("Stud UI");
  const [showThemeDropdown, setShowThemeDropdown] = useState<boolean>(false);
  const themeRef = useRef<HTMLDivElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (creditsRef.current && !creditsRef.current.contains(event.target as any)) {
        setShowCreditsPopover(false);
      }
      if (modelRef.current && !modelRef.current.contains(event.target as any)) {
        setShowModelDropdown(false);
      }
      if (themeRef.current && !themeRef.current.contains(event.target as any)) {
        setShowThemeDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  
  const showToast = useCallback((message: string, type: "success" | "error" | "info" = "info") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  // Poll plugin connection
  useEffect(() => {
    const fetchSession = async () => {
      try {
        const res = await fetch("/api/plugin/connect");
        if (res.ok) {
          const data = await res.json();
          setPluginSession(data);
        }
      } catch (err) {
        console.error("Plugin connection poll failed:", err);
      }
    };
    fetchSession();
    const timer = setInterval(fetchSession, 3000);
    return () => clearInterval(timer);
  }, []);

  // Set up global inject callback
  useEffect(() => {
    (window as any).injectCode = (code: string) => {
      setCodeToInject(code);
      setInjectionModalOpen(true);
      if (selectedScriptPath) {
        setInjectionPath(selectedScriptPath);
        setInjectionAction("replace");
      } else {
        setInjectionPath("ServerScriptService.NewScript");
        setInjectionAction("create");
      }
    };
    return () => {
      delete (window as any).injectCode;
    };
  }, [selectedScriptPath]);

  // Load user + chats from localStorage
  useEffect(() => {
    try {
      const user = localStorage.getItem("syntro_user") || localStorage.getItem("codexa_user");
      if (user) {
        const parsed = JSON.parse(user);
        setUsername(parsed.username ?? "Builder");
      }
      const savedSpent = parseFloat(localStorage.getItem("syntro_spent_usd") || "0");
      setTotalSpentUsd(savedSpent);
    } catch {}
    try {
      const saved = localStorage.getItem("syntro_chats") || localStorage.getItem("codexa_chats");
      if (saved) {
        const parsed = JSON.parse(saved);
        const parsedChats = parsed.map((c: Chat) => ({
          ...c,
          createdAt: new Date(c.createdAt),
          messages: c.messages.map((m: Message) => ({
            ...m,
            timestamp: new Date(m.timestamp),
          })),
        }));
        setChats(parsedChats);
        
        const savedActiveChatId = localStorage.getItem("syntro_active_chat_id");
        if (savedActiveChatId && parsedChats.some((c: Chat) => c.id === savedActiveChatId)) {
          setActiveChatId(savedActiveChatId);
        } else if (parsedChats.length > 0) {
          setActiveChatId(parsedChats[0].id);
        }
      }
    } catch {}
    setIsLoaded(true);
  }, []);

  // Save chats to localStorage
  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem("syntro_chats", JSON.stringify(chats));
      } catch (err) {
        console.warn("Storage write failed, attempting to clean up image data from history to save space...", err);
        try {
          // Self-healing: Strip image base64 data from older chats / messages to fit under quota
          const cleanedChats = chats.map((chat) => {
            const isLatestChat = chat.id === activeChatId;
            return {
              ...chat,
              messages: chat.messages.map((msg, mIdx) => {
                // Keep images only for the last 2 messages in the active chat, strip everything else
                const isRecent = isLatestChat && mIdx >= chat.messages.length - 2;
                if (msg.image && !isRecent) {
                  return {
                    ...msg,
                    image: {
                      mimeType: msg.image.mimeType,
                      data: "", // strip base64 data to save space
                    }
                  };
                }
                return msg;
              })
            };
          });
          localStorage.setItem("syntro_chats", JSON.stringify(cleanedChats));
        } catch (innerErr) {
          console.error("Critical: Failed to save chats to localStorage even after image cleanup:", innerErr);
          showToast("Browser storage full. History might not be saved.", "error");
        }
      }
    }
  }, [chats, activeChatId, showToast, isLoaded]);

  // Save activeChatId to localStorage
  useEffect(() => {
    if (isLoaded) {
      if (activeChatId) {
        localStorage.setItem("syntro_active_chat_id", activeChatId);
      } else {
        localStorage.removeItem("syntro_active_chat_id");
      }
    }
  }, [activeChatId, isLoaded]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chats, streamingText]);

  const activeChat = chats.find((c) => c.id === activeChatId) ?? null;
  const messages = activeChat?.messages ?? [];

  // Auto-resize textarea
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 160) + "px";
  };

  const newChat = () => {
    const chat: Chat = {
      id: generateId(),
      title: "New Chat",
      messages: [],
      createdAt: new Date(),
    };
    setChats((prev) => [chat, ...prev]);
    setActiveChatId(chat.id);
    setSidebarOpen(false);
  };

  const selectedScript = pluginSession.scripts?.find(
    (s) => s.path === selectedScriptPath || "game." + s.path === selectedScriptPath || s.path === "game." + selectedScriptPath
  ) ?? null;

  const referenceSelectedScript = useCallback(() => {
    if (!selectedScriptPath) return;
    setInput((prev) => {
      const tag = `-- Regarding script: ${selectedScriptPath}\n`;
      if (prev.includes(tag)) return prev;
      return tag + prev;
    });
    showToast(`Referenced ${selectedScriptPath} in prompt`, "info");
  }, [selectedScriptPath, showToast]);

  const handleInject = async () => {
    if (!codeToInject) return;
    setIsInjecting(true);
    try {
      const res = await fetch("/api/plugin/inject", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: injectionPath,
          source: codeToInject,
          action: injectionAction,
        }),
      });
      if (res.ok) {
        showToast(`Successfully queued injection into ${injectionPath}!`, "success");
        setInjectionModalOpen(false);
      } else {
        const err = await res.json();
        showToast(`Failed to inject: ${err.error || "Unknown error"}`, "error");
      }
    } catch (err) {
      showToast("Error sending injection request", "error");
    } finally {
      setIsInjecting(false);
    }
  };

  // ── Auto-inject all code blocks from an AI response ──────────────────────
  const autoInjectCode = useCallback(async (
    responseText: string,
    activeScriptPath: string | null,
    isPluginConnected: boolean,
    existingScripts: ProjectScript[]
  ) => {
    if (!isPluginConnected) return;

    // Use the same split approach as parseMarkdown — 100% reliable
    const parts = responseText.split("```");
    const codeBlocks: Array<{ code: string }> = [];
    for (let i = 1; i < parts.length; i += 2) {
      const newlineIdx = parts[i].indexOf("\n");
      if (newlineIdx === -1) continue;
      const code = parts[i].slice(newlineIdx + 1).trim();
      if (code) codeBlocks.push({ code });
    }

    if (codeBlocks.length === 0) return;

    // Helper: extract path from first comment line, e.g. "-- ServerScriptService.FloorVent"
    const extractPathFromComment = (code: string): string | null => {
      const lines = code.split("\n").slice(0, 5);
      for (const line of lines) {
        const m = line.trim().match(/^--\s*([A-Z][a-zA-Z]+(?:[./][A-Za-z_][A-Za-z0-9_]*)+)/);
        if (m) return m[1].replace(/\//g, ".");
      }
      return null;
    };

    // Helper: derive a topic-based name from code content
    const deriveScriptName = (code: string, idx: number): string => {
      // Detect which service this belongs to based on code patterns
      let service = "ServerScriptService";
      const lc = code.toLowerCase();
      if (lc.includes('startergui') || lc.includes('localplayer') || lc.includes('userinputservice')) {
        service = "StarterGui";
      } else if (lc.includes('starterplayer')) {
        service = "StarterPlayer.StarterPlayerScripts";
      } else if (lc.includes('replicatedstorage') && !lc.includes('game:getservice("serverscrip')) {
        service = "ReplicatedStorage";
      }

      // Try to get a meaningful name: look for named functions, modules, or key variables
      const patterns = [
        /--\s*([A-Za-z][A-Za-z0-9_]+)(?:\s|$)/,    // any comment word
        /local function (\w+)/,
        /local (\w+) = \{/,
        /module\.(\w+)/i,
      ];
      for (const p of patterns) {
        const m = code.match(p);
        if (m && m[1] && m[1].length > 2 && m[1] !== "true" && m[1] !== "false") {
          const name = m[1].replace(/\s+/g, "");
          const suffix = idx > 0 ? `_${idx + 1}` : "";
          return `${service}.${name}${suffix}`;
        }
      }
      const suffix = idx > 0 ? `_${idx + 1}` : "";
      return `${service}.SyntroScript${suffix}`;
    };

    let injected = 0;
    const injectedNames: string[] = [];

    for (let i = 0; i < codeBlocks.length; i++) {
      const { code } = codeBlocks[i];
      if (!code) continue;

      // 1️⃣ Try to extract path from first-line comment
      let path = extractPathFromComment(code);

      // 2️⃣ Fall back to the actively selected script (first block only)
      if (!path && i === 0 && activeScriptPath) {
        path = activeScriptPath;
      }

      // 3️⃣ Fall back to derived name
      if (!path) {
        path = deriveScriptName(code, i);
      }

      // 4️⃣ If a script with this path already exists → replace it, not create a new one
      const alreadyExists = existingScripts.some(
        (s) => s.path === path || s.path.toLowerCase() === path!.toLowerCase()
      );
      const action: "replace" | "create" = alreadyExists ? "replace" : "create";

      try {
        const res = await fetch("/api/plugin/inject", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path, source: code, action }),
        });
        if (res.ok) {
          injected++;
          injectedNames.push(path.split(".").pop() || path);
        }
      } catch { /* ignore individual errors */ }
    }

    if (injected > 0) {
      const label = injectedNames.join(", ");
      showToast(
        injected === 1
          ? `✅ Injected: ${label}`
          : `✅ ${injected} scripts injected: ${label}`,
        "success"
      );
    }
  }, [showToast]);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isLoading) return;

      let imgData: { mimeType: string; data: string } | undefined;
      if (selectedImage) {
        const parts = selectedImage.split(",");
        const mimeMatch = parts[0].match(/data:(.*?);base64/);
        if (mimeMatch && parts[1]) {
          imgData = {
            mimeType: mimeMatch[1],
            data: parts[1],
          };
        }
      }

      const userMsg: Message = {
        id: generateId(),
        role: "user",
        content: text.trim(),
        timestamp: new Date(),
        image: imgData,
      };

      // Create new chat if none active
      let chatId = activeChatId;
      if (!chatId) {
        const newChatObj: Chat = {
          id: generateId(),
          title: getChatTitle(text.trim()),
          messages: [userMsg],
          createdAt: new Date(),
        };
        setChats((prev) => [newChatObj, ...prev]);
        setActiveChatId(newChatObj.id);
        chatId = newChatObj.id;
      } else {
        setChats((prev) =>
          prev.map((c) => {
            if (c.id !== chatId) return c;
            const updated = [...c.messages, userMsg];
            return {
              ...c,
              title: c.messages.length === 0 ? getChatTitle(text.trim()) : c.title,
              messages: updated,
            };
          })
        );
      }

      setInput("");
      setSelectedImage(null);
      if (textareaRef.current) textareaRef.current.style.height = "auto";
      setIsLoading(true);
      setStreamingText("");

      // Estimate input token cost upfront (~4 chars per token)
      const inputHistory = [
        ...(chats.find((c) => c.id === chatId)?.messages ?? []),
        userMsg,
      ].map((m) => m.content).join(" ");
      const estInputTokens = Math.ceil(inputHistory.length / 4);
      const estInputCost = (estInputTokens / 1_000_000) * 0.15;
      setStreamingCostUsd(estInputCost);

      try {
        // Build message history for context
        const history = [
          ...(chats.find((c) => c.id === chatId)?.messages ?? []),
          userMsg,
        ].map((m) => ({ role: m.role, content: m.content, image: m.image }));

        const activeScriptCtx = selectedScript ? {
          path: selectedScript.path,
          source: selectedScript.source,
        } : null;

        const gameContextCtx = pluginSession.connected ? {
          gameName: pluginSession.gameName,
          placeId: pluginSession.placeId,
          // Send source code so AI can intelligently read and modify scripts
          scripts: pluginSession.scripts?.map((s) => ({
            path: s.path,
            className: s.className,
            // Truncate long scripts to avoid blowing the context window
            source: s.source && s.source.length > 2000
              ? s.source.slice(0, 2000) + "\n-- [... truncated, full source available in Studio ...]"
              : (s.source || ""),
          })),
        } : null;

        let res: Response | null = null;
        let lastError = "";
        const maxAttempts = 3;

        for (let attempt = 0; attempt < maxAttempts; attempt++) {
          if (attempt > 0) {
            // Brief pause before retry so user doesn't notice
            await new Promise((r) => setTimeout(r, 1200 * attempt));
          }
          res = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              messages: history,
              model: selectedModel,
              activeScript: activeScriptCtx,
              gameContext: gameContextCtx,
              selectedTheme,
            }),
          });
          if (res.ok) break;

          const errData = await res.json().catch(() => ({}));
          const rawMsg = errData.details || errData.error || "API error";
          try {
            const parsed = JSON.parse(rawMsg);
            lastError = parsed.error?.message || rawMsg;
          } catch {
            lastError = rawMsg;
          }

          console.warn(`[Syntro] Attempt ${attempt + 1} failed: ${lastError}`);
        }

        if (!res || !res.ok) {
          showToast(`Something went wrong — retrying automatically...`, "error");
          setIsLoading(false);
          setStreamingCostUsd(0);
          return;
        }
        if (!res.body) throw new Error("No stream");

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let accumulated = "";

        let outputCharCount = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          accumulated += chunk;
          outputCharCount += chunk.length;
          // Strip __USAGE__ sentinel from live display
          const displayText = accumulated.replace(/\n__USAGE__:\{.*?\}$/, "");
          setStreamingText(displayText);
          // Update live cost estimate: input (already set) + output so far (~4 chars/token, $0.60/M)
          const estOutputCost = (Math.ceil(outputCharCount / 4) / 1_000_000) * 0.60;
          setStreamingCostUsd(estInputCost + estOutputCost);
        }

        // Extract exact token counts from __USAGE__ sentinel
        const usageMatch = accumulated.match(/\n__USAGE__:(\{.*?\})$/);
        if (usageMatch) {
          try {
            const { inputTokens, outputTokens } = JSON.parse(usageMatch[1]);
            // Gemini 2.5 Flash: $0.15/M input, $0.60/M output
            const exactCost = (inputTokens / 1_000_000) * 0.15 + (outputTokens / 1_000_000) * 0.60;
            setLastMsgCost(exactCost);
            // Commit exact cost to persistent total, clear the live estimate
            setTotalSpentUsd((prev) => {
              const next = prev + exactCost;
              localStorage.setItem("syntro_spent_usd", String(next));
              return next;
            });
          } catch { /* ignore parse errors */ }
          accumulated = accumulated.replace(/\n__USAGE__:\{.*?\}$/, "");
        }
        // Clear live streaming estimate — now baked into totalSpentUsd
        setStreamingCostUsd(0);
        setSessionMessages((p) => p + 1);

        // Auto-inject any lua/luau code blocks into Roblox Studio (DISABLED - Lemonade.gg manual collaborative approval mode enabled)
        // await autoInjectCode(accumulated, selectedScriptPath, pluginSession.connected, pluginSession.scripts ?? []);

        // Finalize message
        const proposed = getProposedScripts(accumulated, pluginSession.scripts ?? []);
        const assistantMsg: Message = {
          id: generateId(),
          role: "assistant",
          content: accumulated,
          timestamp: new Date(),
          approvedPaths: [],
          selectedPaths: proposed.map(p => p.path),
        };

        setChats((prev) =>
          prev.map((c) =>
            c.id === chatId
              ? { ...c, messages: [...c.messages, assistantMsg] }
              : c
          )
        );
        setStreamingText("");
      } catch (err) {
        console.error(err);
        showToast("Something went wrong. Please try again.", "error");
        setStreamingText("");
      } finally {
        setIsLoading(false);
      }
    },
    [activeChatId, chats, isLoading, selectedModel, autoInjectCode, selectedScriptPath, pluginSession]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.types.includes("Files")) {
      dragCounter.current++;
      setIsDraggingOver(true);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current--;
    if (dragCounter.current === 0) {
      setIsDraggingOver(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    dragCounter.current = 0;

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = (event) => {
          setSelectedImage(event.target?.result as string);
        };
        reader.readAsDataURL(file);
        showToast("Image loaded successfully", "success");
      } else {
        showToast("Only image files are supported", "error");
      }
    }
  }, [showToast]);

  const deleteChat = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setChats((prev) => prev.filter((c) => c.id !== id));
    if (activeChatId === id) setActiveChatId(null);
  };

  // Recursive file tree node renderer
  const renderFileNode = (node: FileTreeNode, depth = 0) => {
    const isFolder = node.isFolder;
    const hasChildren = Object.keys(node.children).length > 0;
    
    // If it's root, just render its children
    if (node.fullName === "game") {
      return (
        <div key="game" className="tree-root">
          {Object.values(node.children).map(child => renderFileNode(child, depth))}
        </div>
      );
    }
    
    const isSelected = selectedScriptPath === node.fullName || selectedScriptPath === "game." + node.fullName || "game." + selectedScriptPath === node.fullName;
    const icon = isFolder ? "📁" : (node.className === "LocalScript" ? "📱" : (node.className === "ModuleScript" ? "🔌" : "📜"));
    
    return (
      <div key={node.fullName} className="tree-node-wrapper">
        <div 
          className={`tree-node ${isSelected ? "selected" : ""}`}
          style={{ paddingLeft: `${depth * 12 + 6}px` }}
          onClick={() => {
            if (!isFolder) {
              setSelectedScriptPath(node.fullName);
            }
          }}
        >
          <span className="tree-node-icon">{icon}</span>
          <span className="tree-node-name" title={node.name}>{node.name}</span>
        </div>
        {isFolder && hasChildren && (
          <div className="tree-node-children">
            {Object.values(node.children).map(child => renderFileNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <style>{`
        /* Model selector dropdown styles */
        .model-selector-container {
          position: relative;
          display: inline-flex;
        }
        .toolbar-model-chip {
          cursor: pointer;
          user-select: none;
          transition: all 0.2s ease;
        }
        .toolbar-model-chip:hover {
          background: rgba(255, 255, 255, 0.08) !important;
          border-color: rgba(255, 255, 255, 0.15) !important;
        }
        .model-dropdown-card {
          position: absolute;
          bottom: 38px;
          right: 0;
          width: 280px;
          max-height: 260px;
          background: #242426;
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 12px;
          padding: 8px 4px;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
          z-index: 210;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .model-dropdown-list {
          flex: 1;
          overflow-y: auto;
          padding: 0 4px;
        }
        .model-dropdown-list::-webkit-scrollbar {
          width: 4px;
        }
        .model-dropdown-list::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 2px;
        }
        .model-category-header {
          font-family: var(--font-sans);
          font-size: 10px;
          font-weight: 700;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.8px;
          padding: 8px 10px 4px;
        }
        .model-option-btn {
          width: 100%;
          text-align: left;
          background: none;
          border: none;
          color: var(--text-secondary);
          font-family: var(--font-sans);
          font-size: 13px;
          padding: 7px 10px;
          border-radius: 6px;
          cursor: pointer;
          transition: all 0.15s ease;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .model-option-btn:hover {
          background: rgba(255, 255, 255, 0.04);
          color: var(--text-primary);
        }
        .model-option-btn.active {
          background: rgba(108, 99, 255, 0.12);
          color: var(--accent-light);
          font-weight: 600;
        }

        .code-block-wrapper { margin: 12px 0; border-radius: 10px; overflow: hidden; border: 1px solid rgba(255,255,255,0.08); }
        .code-block-header { display: flex; align-items: center; justify-content: space-between; background: rgba(0,0,0,0.5); padding: 8px 14px; }
        .code-lang { font-family: var(--font-mono); font-size: 11px; color: rgba(162,155,254,0.8); font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
        .copy-btn { background: rgba(108,99,255,0.2); border: 1px solid rgba(108,99,255,0.3); color: var(--accent-light); font-family: var(--font-sans); font-size: 11px; font-weight: 600; padding: 3px 10px; border-radius: 5px; cursor: pointer; transition: all 0.2s ease; }
        .copy-btn:hover { background: rgba(108,99,255,0.4); }
        .message-bubble pre { margin: 0; padding: 14px; background: rgba(0,0,0,0.4); overflow-x: auto; font-family: var(--font-mono); font-size: 12.5px; line-height: 1.7; }
        .message-bubble strong { color: white; font-weight: 600; }
        .message-bubble em { color: var(--accent-light); font-style: italic; }
        .overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.6); z-index: 150; display: none; }
        .overlay.active { display: block; }

        /* Sync panel specific styles */
        .sync-pane-toggle-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          background: rgba(255,255,255,0.05);
          border: 1px solid var(--border-subtle);
          color: var(--text-secondary);
          font-family: var(--font-sans);
          font-size: 13px;
          font-weight: 600;
          padding: 6px 14px;
          border-radius: var(--radius-sm);
          cursor: pointer;
          transition: all 0.2s ease;
          position: relative;
        }
        .sync-pane-toggle-btn:hover {
          background: rgba(255,255,255,0.08);
          color: var(--text-primary);
        }
        .sync-pane-toggle-btn.active {
          background: rgba(108,99,255,0.15);
          border-color: rgba(108,99,255,0.35);
          color: var(--accent-light);
        }
        .sync-badge-dot {
          width: 6px;
          height: 6px;
          background: var(--success);
          border-radius: 50%;
          display: inline-block;
          animation: pulse-glow 2s infinite;
        }
        .sync-pane {
          width: 350px;
          flex-shrink: 0;
          background: var(--bg-secondary);
          border-left: 1px solid var(--border-subtle);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          animation: fadeIn 0.2s ease;
        }
        @media (max-width: 1024px) {
          .sync-pane {
            position: fixed;
            top: 56px;
            right: 0;
            bottom: 0;
            z-index: 100;
            width: 320px;
            box-shadow: -4px 0 24px rgba(0,0,0,0.5);
          }
        }
        .sync-pane-header {
          padding: 16px 20px;
          border-bottom: 1px solid var(--border-subtle);
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .sync-pane-title {
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.8px;
          text-transform: uppercase;
          color: var(--text-muted);
        }
        .sync-close-btn {
          background: none;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          display: flex;
          align-items: center;
        }
        .sync-close-btn:hover { color: var(--text-primary); }
        
        .sync-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          padding: 16px;
          gap: 16px;
          overflow-y: auto;
        }
        .sync-card {
          padding: 14px;
          border-radius: var(--radius-md);
          border: 1px solid var(--border-subtle);
          background: var(--bg-card);
        }
        .sync-card.connected {
          background: linear-gradient(135deg, rgba(108,99,255,0.06), rgba(52,211,153,0.06));
          border-color: rgba(52,211,153,0.2);
        }
        .sync-card-status {
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 700;
          font-size: 13px;
          margin-bottom: 8px;
        }
        .sync-card-game {
          font-size: 14px;
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: 4px;
        }
        .sync-card-info {
          font-size: 11px;
          color: var(--text-muted);
        }
        .sync-instructions {
          font-size: 12px;
          color: var(--text-secondary);
          line-height: 1.6;
        }
        .sync-instructions ol {
          padding-left: 16px;
          margin-top: 6px;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        
        .search-container {
          position: relative;
        }
        .sync-search-input {
          width: 100%;
          background: var(--bg-primary);
          border: 1px solid var(--border-subtle);
          border-radius: var(--radius-sm);
          padding: 8px 12px;
          font-family: var(--font-sans);
          font-size: 13px;
          color: var(--text-primary);
          outline: none;
        }
        .sync-search-input:focus {
          border-color: rgba(108,99,255,0.4);
        }
        
        .tree-explorer {
          flex: 1;
          min-height: 150px;
          overflow-y: auto;
          background: var(--bg-primary);
          border: 1px solid var(--border-subtle);
          border-radius: var(--radius-md);
          padding: 10px;
        }
        .tree-node-wrapper {
          display: flex;
          flex-direction: column;
        }
        .tree-node {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 8px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 12.5px;
          color: var(--text-secondary);
          transition: all 0.15s ease;
          user-select: none;
        }
        .tree-node:hover {
          background: rgba(255,255,255,0.04);
          color: var(--text-primary);
        }
        .tree-node.selected {
          background: rgba(108,99,255,0.12);
          color: var(--accent-light);
          font-weight: 600;
        }
        .tree-node-icon {
          font-size: 14px;
          flex-shrink: 0;
        }
        .tree-node-name {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .tree-node-children {
          display: flex;
          flex-direction: column;
        }
        
        .active-script-pane {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .active-script-title {
          font-size: 12px;
          font-weight: 600;
          color: var(--text-secondary);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .active-script-actions {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }
        .pane-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 8px 12px;
          background: rgba(255,255,255,0.05);
          border: 1px solid var(--border-subtle);
          border-radius: var(--radius-sm);
          color: var(--text-secondary);
          font-family: var(--font-sans);
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .pane-btn:hover {
          background: rgba(255,255,255,0.08);
          color: var(--text-primary);
        }
        .pane-btn.primary {
          background: linear-gradient(135deg, var(--accent-primary), var(--accent-secondary));
          border: none;
          color: white;
          box-shadow: 0 0 10px var(--accent-glow);
        }
        .pane-btn.primary:hover {
          opacity: 0.9;
        }
        .script-source-preview {
          background: var(--bg-primary);
          border: 1px solid var(--border-subtle);
          border-radius: var(--radius-sm);
          padding: 10px;
          max-height: 140px;
          overflow-y: auto;
          font-family: var(--font-mono);
          font-size: 11px;
          color: rgba(255,255,255,0.5);
          white-space: pre-wrap;
          line-height: 1.5;
        }
        
        .code-block-header-actions {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .inject-btn {
          background: rgba(249,115,22,0.15);
          border: 1px solid rgba(249,115,22,0.3);
          color: #fb923c;
          font-family: var(--font-sans);
          font-size: 11px;
          font-weight: 600;
          padding: 3px 10px;
          border-radius: 5px;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .inject-btn:hover {
          background: rgba(249,115,22,0.3);
        }
        
        /* Modal styles */
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.7);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 300;
          animation: fadeIn 0.2s ease;
        }
        .modal-card {
          width: 90%;
          max-width: 480px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-subtle);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-card), 0 0 50px rgba(108,99,255,0.15);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          animation: fadeInUp 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .modal-header {
          padding: 16px 20px;
          border-bottom: 1px solid var(--border-subtle);
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .modal-title {
          font-size: 15px;
          font-weight: 700;
          color: var(--text-primary);
        }
        .modal-body {
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .form-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .form-label {
          font-size: 12px;
          font-weight: 600;
          color: var(--text-secondary);
        }
        .form-input {
          background: var(--bg-primary);
          border: 1px solid var(--border-subtle);
          border-radius: var(--radius-sm);
          padding: 10px 12px;
          font-family: var(--font-mono);
          font-size: 13px;
          color: var(--text-primary);
          outline: none;
        }
        .form-input:focus {
          border-color: rgba(108,99,255,0.4);
        }
        .radio-group {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
        }
        .radio-option {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          padding: 10px;
          border: 1px solid var(--border-subtle);
          border-radius: var(--radius-sm);
          cursor: pointer;
          background: var(--bg-card);
          transition: all 0.2s ease;
        }
        .radio-option:hover {
          background: var(--bg-card-hover);
          border-color: rgba(108,99,255,0.25);
        }
        .radio-option.selected {
          border-color: var(--accent-primary);
          background: rgba(108,99,255,0.08);
          color: var(--accent-light);
        }
        .radio-option-title {
          font-size: 13px;
          font-weight: 600;
        }
        .radio-option-desc {
          font-size: 10px;
          color: var(--text-muted);
          text-align: center;
        }
        .modal-footer {
          padding: 16px 20px;
          border-top: 1px solid var(--border-subtle);
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 10px;
          background: rgba(0,0,0,0.2);
        }
        
        /* Toast notification styles */
        .toast-container {
          position: fixed;
          bottom: 24px;
          right: 24px;
          z-index: 400;
          display: flex;
          flex-direction: column;
          gap: 8px;
          animation: fadeInUp 0.25s ease;
        }
        .toast-card {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 18px;
          background: var(--bg-card);
          border: 1px solid var(--border-subtle);
          border-radius: var(--radius-md);
          box-shadow: var(--shadow-card);
          color: var(--text-primary);
          font-size: 13.5px;
          font-weight: 500;
        }
        .toast-card.success {
          border-left: 4px solid var(--success);
        }
        .toast-card.error {
          border-left: 4px solid #f87171;
        }
        .toast-card.info {
          border-left: 4px solid var(--accent-primary);
        }
      `}</style>

      <div className="dashboard-layout">
        {/* History panel overlay backdrop */}
        {sidebarOpen && (
          <div
            style={{ position: "fixed", inset: 0, zIndex: 150 }}
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Floating history panel */}
        {sidebarOpen && (
          <div className="history-panel">
            <div className="history-panel-header">
              <span className="history-panel-title">Chats</span>
              <button className="history-panel-close" onClick={() => setSidebarOpen(false)}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <button className="history-panel-new-btn" onClick={() => { newChat(); setSidebarOpen(false); }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              New Chat
            </button>
            <div className="history-panel-list">
              {chats.length === 0 && (
                <div style={{ color: "rgba(255,255,255,0.25)", fontSize: "12px", textAlign: "center", padding: "20px 10px" }}>
                  No chats yet
                </div>
              )}
              {chats.map((chat) => (
                <div
                  key={chat.id}
                  className={`history-item ${activeChatId === chat.id ? "active" : ""}`}
                  onClick={() => { setActiveChatId(chat.id); setSidebarOpen(false); }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      setActiveChatId(chat.id);
                      setSidebarOpen(false);
                    }
                  }}
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                  <span className="history-item-title">{chat.title}</span>
                  <button
                    className="history-item-del"
                    onClick={(e) => deleteChat(chat.id, e)}
                    title="Delete"
                  >✕</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Left icon bar */}
        <nav className="left-icon-bar">
          <a href="/" className="icon-bar-logo" title="Syntro Home">
            <img src="/syntro-logo.png" alt="Syntro" width={28} height={28} style={{ objectFit: "contain" }} />
          </a>

          {/* Chat history toggle */}
          <button
            className={`icon-bar-btn ${sidebarOpen ? "active" : ""}`}
            onClick={() => setSidebarOpen(!sidebarOpen)}
            title="Chat history"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            {chats.length > 0 && <span className="badge" />}
          </button>

          {/* Plan mode */}
          <Link href="/plan" className="icon-bar-btn" title="Plan mode">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" />
            </svg>
          </Link>

          <div className="icon-bar-spacer" />

          {/* Roblox sync toggle */}
          <button
            className={`icon-bar-btn ${showSyncPane ? "active" : ""}`}
            onClick={() => setShowSyncPane(!showSyncPane)}
            title="Roblox Sync"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            </svg>
            {pluginSession.connected && <span className="badge" />}
          </button>

          {/* User avatar */}
          <button
            className="icon-bar-btn"
            title={username}
            style={{ fontSize: "15px", borderRadius: "50%" }}
          >
            🎮
          </button>
        </nav>

        {/* Main */}
        <main 
          className="chat-main"
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {/* Minimal top bar */}
          <div className="chat-topbar">
            <div className="chat-topbar-left">
              {pluginSession.connected && (
                <div className="topbar-game-badge">
                  <span className="sync-badge-dot" style={{ width: 7, height: 7, background: "#34d399" }} />
                  {pluginSession.gameName}
                </div>
              )}
              {activeChat && (
                <span className="topbar-title">{activeChat.title}</span>
              )}
            </div>
            <div className="chat-topbar-right">
              <div className="model-badge">
                <span className="model-badge-dot" />
                {MODELS_LIST.find(m => m.id === selectedModel)?.name ?? selectedModel}
              </div>
            </div>
          </div>

          {/* Messages or Welcome */}
          {messages.length === 0 && !streamingText ? (
            <div className="welcome-screen">
              <img
                src="/syntro-logo.png"
                alt="Syntro"
                className="welcome-logo"
                style={{ width: "96px", height: "96px" }}
              />
              <h1 className="welcome-title">Syntro</h1>
              <p className="welcome-subtitle">
                describe your vision, build Roblox games
              </p>
              
              <div className="explore-pill">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ marginRight: "6px" }}>
                  <circle cx="12" cy="12" r="10" />
                  <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
                </svg>
                Explore
                <kbd className="explore-kbd">⌘2</kbd>
              </div>
            </div>
          ) : (
            <div className="messages-area">
              {messages.map((msg) => {
                const cleanedContent = cleanContentOfSuggestions(msg.content);
                const suggestions = msg.role === "assistant" ? getSmartSuggestions(msg.content) : [];
                return (
                  <div key={msg.id} className={`message ${msg.role}`}>
                    <div className="message-avatar">
                      {msg.role === "user" ? username[0]?.toUpperCase() || "U" : ""}
                    </div>
                    <div className="message-bubble">
                      {msg.image && msg.image.data && (
                        <img
                          src={`data:${msg.image.mimeType};base64,${msg.image.data}`}
                          alt="Uploaded reference"
                          style={{ maxWidth: "100%", maxHeight: "200px", borderRadius: "8px", marginBottom: "8px", display: "block" }}
                        />
                      )}
                      {msg.role === "assistant" && suggestions.length > 0 && (
                        <div style={{ marginBottom: "14px", display: "flex", flexDirection: "column", gap: "6px" }}>
                          <div style={{ fontSize: "10.5px", fontWeight: "700", color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                            Smart Suggestions:
                          </div>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                            {suggestions.map((sug, idx) => (
                              <button
                                key={idx}
                                onClick={() => sendMessage(sug)}
                                className="smart-suggestion-pill"
                              >
                                {sug}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      <div dangerouslySetInnerHTML={{ __html: parseMarkdown(cleanedContent) }} />
                    {msg.role === "assistant" && (
                      <ProposedChangesList 
                        msg={msg}
                        pluginSession={pluginSession}
                        setChats={setChats}
                        chatId={activeChatId!}
                        showToast={showToast}
                      />
                    )}
                    {msg.role === "assistant" && (() => {
                      const hasCodeBlocks = /```(?:[a-zA-Z0-9_+-]+)?(?:[^\r\n]*)[\r\n]+([\s\S]*?)[\r\n]*```/gi.test(msg.content);
                      return (
                        <div className="message-bubble-actions" style={{ display: "flex", gap: "8px", marginTop: "10px", borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "8px" }}>
                          <button 
                            className="msg-action-btn copy-msg-btn"
                            onClick={() => {
                              const codeBlockRegex = /```(?:[a-zA-Z0-9_+-]+)?(?:[^\r\n]*)[\r\n]+([\s\S]*?)[\r\n]*```/gi;
                              const matches = [...msg.content.matchAll(codeBlockRegex)];
                              let textToCopy = "";
                              if (matches.length > 0) {
                                textToCopy = matches.map(m => m[1].trim()).join("\n\n");
                              } else {
                                textToCopy = msg.content.trim();
                              }
                              navigator.clipboard.writeText(textToCopy);
                              showToast(matches.length > 0 ? "Copied script to clipboard!" : "Copied response to clipboard!", "success");
                            }}
                            style={{
                              background: "rgba(255,255,255,0.05)",
                              border: "1px solid rgba(255,255,255,0.1)",
                              color: "rgba(255,255,255,0.6)",
                              fontSize: "11px",
                              padding: "3px 8px",
                              borderRadius: "4px",
                              cursor: "pointer",
                              fontWeight: "500",
                              transition: "all 0.2s ease"
                            }}
                            onMouseOver={(e) => {
                              (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.1)";
                              (e.currentTarget as HTMLButtonElement).style.color = "white";
                            }}
                            onMouseOut={(e) => {
                              (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.05)";
                              (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.6)";
                            }}
                          >
                            {hasCodeBlocks ? "Copy Script" : "Copy Response"}
                          </button>
                          <button 
                            className="msg-action-btn inject-msg-btn"
                            onClick={() => {
                              const codeBlockRegex = /```(?:[a-zA-Z0-9_+-]+)?(?:[^\r\n]*)[\r\n]+([\s\S]*?)[\r\n]*```/gi;
                              const matches = [...msg.content.matchAll(codeBlockRegex)];
                              let codeToInject = "";
                              if (matches.length > 0) {
                                codeToInject = matches.map(m => m[1].trim()).join("\n\n");
                              } else {
                                codeToInject = msg.content.trim();
                              }
                              if (codeToInject) {
                                (window as any).injectCode?.(codeToInject);
                              }
                            }}
                            style={{
                              background: "rgba(249,115,22,0.1)",
                              border: "1px solid rgba(249,115,22,0.25)",
                              color: "#fb923c",
                              fontSize: "11px",
                              padding: "3px 8px",
                              borderRadius: "4px",
                              cursor: "pointer",
                              fontWeight: "600",
                              transition: "all 0.2s ease"
                            }}
                            onMouseOver={(e) => {
                              (e.currentTarget as HTMLButtonElement).style.background = "rgba(249,115,22,0.2)";
                            }}
                            onMouseOut={(e) => {
                              (e.currentTarget as HTMLButtonElement).style.background = "rgba(249,115,22,0.1)";
                            }}
                          >
                            {hasCodeBlocks ? "Inject Script" : "Inject Code"}
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              );
            })}

              {/* Streaming message */}
              {streamingText && (
                <div className="message assistant">
                  <div className="message-avatar"></div>
                  <div
                    className="message-bubble"
                    dangerouslySetInnerHTML={{ __html: parseMarkdown(streamingText) }}
                  />
                </div>
              )}

              {/* Typing indicator */}
              {isLoading && !streamingText && (
                <div className="message assistant">
                  <div className="message-avatar"></div>
                  <div className="message-bubble">
                    <div className="typing-indicator">
                      <div className="typing-dot" />
                      <div className="typing-dot" />
                      <div className="typing-dot" />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} style={{ height: "20px" }} />
            </div>
          )}

          {/* Floating Input */}
          <div className="input-area">
            <div className="input-container">
              {selectedImage && (
                <div style={{ padding: "14px 18px 0 18px", display: "flex" }}>
                  <div style={{ position: "relative", width: "52px", height: "52px" }}>
                    <img src={selectedImage} alt="Selected reference" style={{ width: "100%", height: "100%", borderRadius: "8px", objectFit: "cover", border: "1px solid rgba(255,255,255,0.12)" }} />
                    <button
                      onClick={() => setSelectedImage(null)}
                      style={{ position: "absolute", top: "-6px", right: "-6px", width: "18px", height: "18px", borderRadius: "50%", background: "#ef4444", border: "none", color: "white", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: "10px", fontWeight: "bold" }}
                    >
                      ×
                    </button>
                  </div>
                </div>
              )}
              <textarea
                ref={textareaRef}
                className="chat-input"
                placeholder={pluginSession.connected
                  ? `Ask Syntro anything about ${pluginSession.gameName}...`
                  : "Connect the Syntro plugin in Roblox Studio first"}
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                rows={1}
                disabled={isLoading}
              />
              <div className="input-toolbar">
                <div className="input-toolbar-left">
                  {/* Mention / context btn */}
                  <button className="toolbar-icon-btn" title="Mention context" tabIndex={-1}>@</button>
                  
                  {/* Upload Image button and popover tooltip */}
                  <div
                    style={{ position: "relative" }}
                    onMouseEnter={() => setShowImageTooltip(true)}
                    onMouseLeave={() => setShowImageTooltip(false)}
                  >
                    <button
                      className="toolbar-icon-btn"
                      onClick={() => fileInputRef.current?.click()}
                      title="Upload Image"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                        <circle cx="8.5" cy="8.5" r="1.5"/>
                        <polyline points="21 15 16 10 5 21"/>
                      </svg>
                    </button>
                    <input
                      type="file"
                      ref={fileInputRef}
                      style={{ display: "none" }}
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            setSelectedImage(event.target?.result as string);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                    
                    {showImageTooltip && (
                      <div className="image-upload-tooltip">
                        <div className="image-tooltip-title">Upload Image</div>
                        <div className="image-tooltip-subtitle">
                          Upload screenshots or reference images to help the AI understand what you want to build. Max 10MB.
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {/* Roblox sync shortcut */}
                  <button
                    className={`toolbar-icon-btn roblox-hexagon-btn ${pluginSession.connected ? "" : "disconnected"}`}
                    title={pluginSession.connected ? "Connected to Roblox Studio" : "Disconnected from Roblox Studio"}
                    onClick={() => setShowSyncPane(!showSyncPane)}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 2l8.66 5v10L12 22l-8.66-5V7z"/>
                    </svg>
                  </button>
                  
                  {/* Plan mode chip */}
                  <Link href="/plan" className="plan-mode-btn" title="Plan mode">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16h16V8z"/>
                      <polyline points="14 2 14 8 20 8"/>
                      <line x1="9" y1="13" x2="15" y2="13"/>
                      <line x1="9" y1="17" x2="15" y2="17"/>
                    </svg>
                    Plan
                  </Link>
                </div>
                <div className="input-toolbar-right" style={{ position: "relative" }} ref={creditsRef}>
                  {/* Model Selector Dropdown Pill */}
                  <div className="model-selector-container" ref={modelRef}>
                    <div 
                      className="toolbar-model-chip" 
                      title="Model Selector" 
                      onClick={() => setShowModelDropdown(!showModelDropdown)}
                      style={{ border: "1px solid rgba(255, 255, 255, 0.08)", background: "rgba(255, 255, 255, 0.02)", borderRadius: "10px", padding: "6px 12px", display: "inline-flex", alignItems: "center" }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" style={{ marginRight: "6px", display: "block" }}>
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
                      </svg>
                      <span style={{ color: "rgba(255,255,255,0.65)" }}>{MODELS_LIST.find(m => m.id === selectedModel)?.name ?? selectedModel}</span>
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ marginLeft: "6px", opacity: 0.5 }}>
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </div>

                    {showModelDropdown && (
                      <div className="model-dropdown-card">
                        <div className="model-dropdown-list">
                          {Array.from(new Set(MODELS_LIST.map(m => m.category))).map(category => (
                            <div key={category}>
                              <div className="model-category-header">{category}</div>
                              {MODELS_LIST.filter(m => m.category === category).map(model => (
                                <button
                                  key={model.id}
                                  className={`model-option-btn ${selectedModel === model.id ? "active" : ""}`}
                                  onClick={() => {
                                    setSelectedModel(model.id);
                                    setShowModelDropdown(false);
                                  }}
                                >
                                  <span>{model.name}</span>
                                  {selectedModel === model.id && (
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                      <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                  )}
                                </button>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Theme Selector Dropdown Pill */}
                  <div className="theme-selector-container" ref={themeRef} style={{ marginLeft: "10px", position: "relative" }}>
                    <div 
                      className="toolbar-theme-chip" 
                      title="UI Theme Selector" 
                      onClick={() => setShowThemeDropdown(!showThemeDropdown)}
                      style={{ border: "1px solid rgba(255, 255, 255, 0.08)", background: "rgba(255, 255, 255, 0.02)", borderRadius: "10px", padding: "6px 12px", display: "inline-flex", alignItems: "center", cursor: "pointer", userSelect: "none" }}
                    >
                      <div style={{ display: "flex", gap: "3px", marginRight: "6px" }}>
                        {THEMES_LIST.find(t => t.id === selectedTheme)?.preview.map((color, idx) => (
                          <div key={idx} style={{ width: "6px", height: "6px", borderRadius: "50%", background: color }} />
                        ))}
                      </div>
                      <span style={{ color: "rgba(255,255,255,0.65)", fontSize: "12px", fontWeight: "500" }}>{THEMES_LIST.find(t => t.id === selectedTheme)?.name || selectedTheme}</span>
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ marginLeft: "6px", opacity: 0.5 }}>
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </div>

                    {showThemeDropdown && (
                      <div className="model-dropdown-card" style={{ right: 0, left: "auto" }}>
                        <div className="model-dropdown-list">
                          <div className="model-category-header">UI Themes</div>
                          {THEMES_LIST.map(theme => (
                            <button
                              key={theme.id}
                              className={`model-option-btn ${selectedTheme === theme.id ? "active" : ""}`}
                              onClick={() => {
                                setSelectedTheme(theme.id);
                                setShowThemeDropdown(false);
                              }}
                            >
                              <div style={{ display: "flex", alignItems: "center", gap: "8px", width: "100%" }}>
                                <div style={{ display: "flex", gap: "2px" }}>
                                  {theme.preview.map((color, idx) => (
                                    <div key={idx} style={{ width: "6px", height: "6px", borderRadius: "50%", background: color }} />
                                  ))}
                                </div>
                                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "1px" }}>
                                  <span style={{ fontSize: "12px" }}>{theme.name}</span>
                                  <span style={{ fontSize: "9px", color: "rgba(255,255,255,0.4)" }}>{theme.colors}</span>
                                </div>
                              </div>
                              {selectedTheme === theme.id && (
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                  <polyline points="20 6 9 17 4 12" />
                                </svg>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Credits Pill — shows live spent $ ticking in real-time */}
                  {(() => {
                    const GCP_BUDGET = 300;
                    const liveSpent = totalSpentUsd + streamingCostUsd;
                    const remaining = Math.max(0, GCP_BUDGET - liveSpent);
                    const pct = Math.min(100, (liveSpent / GCP_BUDGET) * 100);
                    const pillColor = remaining > 50 ? "#4ade80" : remaining > 10 ? "#facc15" : "#f87171";
                    // Format spent: show enough decimals to see change
                    const fmtSpent = (v: number) => {
                      if (v === 0) return "$0.000000";
                      if (v < 0.0001) return `$${v.toFixed(8)}`;
                      if (v < 0.01) return `$${v.toFixed(6)}`;
                      return `$${v.toFixed(4)}`;
                    };
                    const avgCostPerMsg = sessionMessages > 0 ? liveSpent / sessionMessages : lastMsgCost || 0.00008;
                    const estMsgsRemaining = avgCostPerMsg > 0 ? Math.floor(remaining / avgCostPerMsg) : 3_750_000;
                    return (
                      <>
                        {/* Pill shows spent amount so the number visibly changes */}
                        <div
                          className="toolbar-credits-pill"
                          title={`${fmtSpent(liveSpent)} spent · $${remaining.toFixed(2)} remaining`}
                          onClick={() => setShowCreditsPopover(!showCreditsPopover)}
                          style={{ cursor: "pointer", userSelect: "none", border: `1px solid ${pillColor}33`, background: `${pillColor}11`, borderRadius: "10px", padding: "6px 12px", display: "flex", alignItems: "center", gap: "6px" }}
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={pillColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <ellipse cx="12" cy="5" rx="9" ry="3" />
                            <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
                            <path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3" />
                          </svg>
                          <span style={{ color: pillColor, fontWeight: 600, fontSize: "12px", fontVariantNumeric: "tabular-nums" }}>
                            {liveSpent === 0 ? "$300.00" : `$${remaining.toFixed(2)}`}
                          </span>
                          {streamingCostUsd > 0 && (
                            <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#facc15", display: "inline-block", animation: "pulse 0.8s ease-in-out infinite", flexShrink: 0 }} />
                          )}
                        </div>

                        {/* Credits popover */}
                        {showCreditsPopover && (
                          <div className="credits-popover-card" style={{ minWidth: 260 }}>
                            {/* Header */}
                            <div className="credits-popover-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                              <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                GCP Credits
                                {streamingCostUsd > 0 && (
                                  <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 9, color: "#facc15", background: "rgba(250,204,21,0.12)", border: "1px solid rgba(250,204,21,0.3)", borderRadius: 4, padding: "1px 5px" }}>
                                    <span style={{ width: 4, height: 4, borderRadius: "50%", background: "#facc15", display: "inline-block", animation: "pulse 0.8s ease-in-out infinite" }} />
                                    LIVE
                                  </span>
                                )}
                              </span>
                              <span style={{ color: pillColor, fontWeight: 700, fontSize: "14px", fontVariantNumeric: "tabular-nums" }}>${remaining.toFixed(2)} left</span>
                            </div>

                            {/* Progress bar */}
                            <div style={{ background: "rgba(255,255,255,0.08)", borderRadius: 4, height: 5, overflow: "hidden", marginBottom: 12 }}>
                              <div style={{ width: `${Math.max(pct, 0.02)}%`, height: "100%", background: pillColor, borderRadius: 4, transition: "width 0.4s ease", minWidth: liveSpent > 0 ? 3 : 0 }} />
                            </div>

                            {/* Key stats */}
                            <div className="credits-popover-row">
                              <span className="credits-popover-label">Total budget:</span>
                              <span className="credits-popover-value">$300.00</span>
                            </div>
                            <div className="credits-popover-row">
                              <span className="credits-popover-label">Spent (precise):</span>
                              <span className="credits-popover-value" style={{ color: "#f87171", fontVariantNumeric: "tabular-nums" }}>{fmtSpent(liveSpent)}</span>
                            </div>
                            <div className="credits-popover-row" style={{ borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: 6, marginTop: 4 }}>
                              <span className="credits-popover-label" style={{ fontWeight: 600 }}>Remaining:</span>
                              <span className="credits-popover-value" style={{ color: pillColor, fontWeight: 700 }}>${remaining.toFixed(2)}</span>
                            </div>

                            {/* Session stats */}
                            <div style={{ margin: "10px 0 0", padding: "8px 0 0", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                              <div className="credits-popover-row">
                                <span className="credits-popover-label">Messages sent:</span>
                                <span className="credits-popover-value">{sessionMessages}</span>
                              </div>
                              {lastMsgCost > 0 && (
                                <div className="credits-popover-row">
                                  <span className="credits-popover-label">Last msg cost:</span>
                                  <span className="credits-popover-value" style={{ fontVariantNumeric: "tabular-nums" }}>{fmtSpent(lastMsgCost)}</span>
                                </div>
                              )}
                              <div className="credits-popover-row">
                                <span className="credits-popover-label">Est. msgs left:</span>
                                <span className="credits-popover-value" style={{ color: pillColor }}>~{estMsgsRemaining.toLocaleString()}</span>
                              </div>
                            </div>

                            {/* Pricing note */}
                            <div className="credits-popover-footer" style={{ marginTop: 8, fontSize: "10px", lineHeight: 1.6 }}>
                              Vertex AI · Gemini 2.5 Flash<br />
                              $0.15/M input · $0.60/M output
                            </div>

                            <button className="credits-popover-btn" style={{ marginTop: 8 }} onClick={() => window.open("https://console.cloud.google.com/billing", "_blank")}>
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ marginRight: 4 }}>
                                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                <polyline points="15 3 21 3 21 9" />
                                <line x1="10" y1="14" x2="21" y2="3" />
                              </svg>
                              View Billing Console
                            </button>
                          </div>
                        )}
                      </>
                    );
                  })()}

                  {/* Submit Send Button */}
                  <button
                    className={`send-btn ${input.trim() ? "active" : ""}`}
                    onClick={() => sendMessage(input)}
                    disabled={!input.trim() || isLoading}
                    title="Send"
                  >
                    {isLoading ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ animation: "spin 1s linear infinite", width: 14, height: 14 }}>
                        <circle cx="12" cy="12" r="10" strokeOpacity="0.3" />
                        <path d="M12 2a10 10 0 0 1 10 10" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12 5 19 12 12 19" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            </div>
            <p className="input-hint">↵ send · Shift+↵ new line</p>
          </div>

          {isDraggingOver && (
            <div className="drag-drop-overlay">
              <div className="drag-drop-card">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: "12px", color: "var(--accent-light)" }}>
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                  <circle cx="8.5" cy="8.5" r="1.5"/>
                  <polyline points="21 15 16 10 5 21"/>
                </svg>
                <h3>Drop image to upload</h3>
                <p>Supports PNG, JPG, GIF up to 10MB</p>
              </div>
            </div>
          )}
        </main>

        {/* Roblox Sync Panel */}
        {showSyncPane && (
          <aside className="sync-pane">
            <div className="sync-pane-header">
              <span className="sync-pane-title">Roblox Sync</span>
              <button className="sync-close-btn" onClick={() => setShowSyncPane(false)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            
            <div className="sync-content">
              {pluginSession.connected ? (
                <div className="sync-card connected">
                  <div className="sync-card-status" style={{ color: "var(--success)" }}>
                    <span className="sync-badge-dot" /> Connected to Studio
                  </div>
                  <div className="sync-card-game">{pluginSession.gameName}</div>
                  <div className="sync-card-info">Place ID: {pluginSession.placeId}</div>
                  <div className="sync-card-info" style={{ marginTop: "4px" }}>
                    📁 {pluginSession.scripts?.length || 0} scripts synced
                  </div>
                </div>
              ) : (
                <div className="sync-card">
                  <div className="sync-card-status" style={{ color: "#f87171" }}>
                    <span className="sync-badge-dot" style={{ background: "#f87171" }} /> Disconnected
                  </div>
                  <div className="sync-instructions">
                    To link Roblox Studio with Syntro:
                    <ol>
                      <li>Install the Syntro plugin in Roblox Studio</li>
                      <li>Click the **Connect** button in the plugin panel</li>
                      <li>Sync will establish automatically</li>
                    </ol>
                  </div>
                </div>
              )}
              
              {pluginSession.connected && (
                <>
                  <div className="search-container">
                    <input 
                      type="text" 
                      placeholder="Search scripts..." 
                      className="sync-search-input"
                      value={searchScriptQuery}
                      onChange={(e) => setSearchScriptQuery(e.target.value)}
                    />
                  </div>
                  
                  <div className="tree-explorer">
                    {pluginSession.scripts && pluginSession.scripts.length > 0 ? (
                      renderFileNode(buildFileTree(pluginSession.scripts, searchScriptQuery))
                    ) : (
                      <div style={{ color: "var(--text-muted)", fontSize: "12px", padding: "10px", textAlign: "center" }}>
                        No scripts found matching search criteria.
                      </div>
                    )}
                  </div>
                  
                  {selectedScript ? (
                    <div className="active-script-pane">
                      <div className="active-script-title" title={selectedScript.path}>
                        Selected: 📜 {selectedScript.name}
                      </div>
                      <div className="active-script-actions">
                        <button className="pane-btn" onClick={referenceSelectedScript}>
                          💬 Reference
                        </button>
                        <button 
                          className="pane-btn primary"
                          onClick={() => {
                            setCodeToInject(selectedScript.source);
                            setInjectionPath(selectedScript.path);
                            setInjectionAction("replace");
                            setInjectionModalOpen(true);
                          }}
                        >
                          ✏️ Overwrite
                        </button>
                      </div>
                      <div className="script-source-preview">
                        {selectedScript.source ? selectedScript.source : "-- (Empty script)"}
                      </div>
                    </div>
                  ) : (
                    <div style={{ color: "var(--text-muted)", fontSize: "11px", textAlign: "center", padding: "10px" }}>
                      Select a script in the tree to edit or reference it
                    </div>
                  )}
                </>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Code Injection Modal */}
      {injectionModalOpen && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <span className="modal-title">Inject Code into Roblox Studio</span>
              <button className="sync-close-btn" onClick={() => setInjectionModalOpen(false)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Target Script Path</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={injectionPath}
                  onChange={(e) => setInjectionPath(e.target.value)}
                  placeholder="e.g. ServerScriptService.MyFolder.Script"
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Injection Strategy</label>
                <div className="radio-group">
                  <div 
                    className={`radio-option ${injectionAction === "replace" ? "selected" : ""}`}
                    onClick={() => setInjectionAction("replace")}
                  >
                    <span className="radio-option-title">Replace</span>
                    <span className="radio-option-desc">Overwrite existing code</span>
                  </div>
                  <div 
                    className={`radio-option ${injectionAction === "append" ? "selected" : ""}`}
                    onClick={() => setInjectionAction("append")}
                  >
                    <span className="radio-option-title">Append</span>
                    <span className="radio-option-desc">Add to end of script</span>
                  </div>
                  <div 
                    className={`radio-option ${injectionAction === "create" ? "selected" : ""}`}
                    onClick={() => setInjectionAction("create")}
                  >
                    <span className="radio-option-title">Create</span>
                    <span className="radio-option-desc">Create new script</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="pane-btn" onClick={() => setInjectionModalOpen(false)} disabled={isInjecting}>
                Cancel
              </button>
              <button className="pane-btn primary" onClick={handleInject} disabled={isInjecting || !injectionPath.trim()}>
                {isInjecting ? "Injecting..." : "Inject ⚡"}
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Toast Notification */}
      {toast && (
        <div className="toast-container">
          <div className={`toast-card ${toast.type}`}>
            <span>{toast.type === "success" ? "✅" : toast.type === "error" ? "⚠️" : "ℹ️"}</span>
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </>
  );
}
