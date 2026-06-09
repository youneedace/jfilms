"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";

// ── Types ──────────────────────────────────────────────────────────────────
interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface Chat {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
}

// ── Helpers ────────────────────────────────────────────────────────────────
function parseMarkdown(text: string): string {
  // Code blocks with language
  text = text.replace(/```(\w+)?\n?([\s\S]*?)```/g, (_, lang, code) => {
    const language = lang || "luau";
    const isRoblox = language.toLowerCase() === "lua" || language.toLowerCase() === "luau";
    
    const injectBtnHtml = isRoblox 
      ? `<button class="inject-btn" onclick="window.injectCode(this.closest('.code-block-wrapper').querySelector('pre').innerText)">Inject</button>`
      : "";
      
    return `<div class="code-block-wrapper"><div class="code-block-header"><span class="code-lang">${language}</span><div class="code-block-header-actions">${injectBtnHtml}<button class="copy-btn" onclick="navigator.clipboard.writeText(this.closest('.code-block-wrapper').querySelector('pre').innerText);this.textContent='Copied!';setTimeout(()=>this.textContent='Copy',2000)">Copy</button></div></div><pre><code>${escapeHtml(code.trim())}</code></pre></div>`;
  });
  // Inline code
  text = text.replace(/`([^`]+)`/g, "<code>$1</code>");
  // Bold
  text = text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  // Italic
  text = text.replace(/\*(.*?)\*/g, "<em>$1</em>");
  // Line breaks
  text = text.replace(/\n/g, "<br>");
  return text;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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

// ── Main Dashboard ─────────────────────────────────────────────────────────
export default function Dashboard() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [username, setUsername] = useState("Builder");
  const [usedCredits, setUsedCredits] = useState(0);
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
      const savedUsed = parseInt(localStorage.getItem("syntro_used_credits") || localStorage.getItem("codexa_used_credits") || "0");
      setUsedCredits(savedUsed);
    } catch {}
    try {
      const saved = localStorage.getItem("syntro_chats") || localStorage.getItem("codexa_chats");
      if (saved) {
        const parsed = JSON.parse(saved);
        setChats(parsed.map((c: Chat) => ({
          ...c,
          createdAt: new Date(c.createdAt),
          messages: c.messages.map((m: Message) => ({
            ...m,
            timestamp: new Date(m.timestamp),
          })),
        })));
      }
    } catch {}
  }, []);

  // Save chats to localStorage
  useEffect(() => {
    if (chats.length > 0) {
      localStorage.setItem("syntro_chats", JSON.stringify(chats));
    }
  }, [chats]);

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

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isLoading) return;

      const userMsg: Message = {
        id: generateId(),
        role: "user",
        content: text.trim(),
        timestamp: new Date(),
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
      if (textareaRef.current) textareaRef.current.style.height = "auto";
      setIsLoading(true);
      setStreamingText("");

      try {
        // Build message history for context
        const history = [
          ...(chats.find((c) => c.id === chatId)?.messages ?? []),
          userMsg,
        ].map((m) => ({ role: m.role, content: m.content }));

        const activeScriptCtx = selectedScript ? {
          path: selectedScript.path,
          source: selectedScript.source,
        } : null;

        const gameContextCtx = pluginSession.connected ? {
          gameName: pluginSession.gameName,
          scripts: pluginSession.scripts?.map((s) => ({ path: s.path, className: s.className })),
        } : null;

        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: history,
            activeScript: activeScriptCtx,
            gameContext: gameContextCtx,
          }),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          const errMsgText = errData.details || errData.error || "API error";
          
          let parsedMsg = "API error";
          try {
            const parsedDetails = JSON.parse(errMsgText);
            parsedMsg = parsedDetails.error?.message || errMsgText;
          } catch {
            parsedMsg = errMsgText;
          }
          
          const errorMsg: Message = {
            id: generateId(),
            role: "assistant",
            content: `⚠️ API Error: ${parsedMsg}. (Gemini is experiencing high demand under free-tier quota, please retry in a few seconds).`,
            timestamp: new Date(),
          };
          setChats((prev) =>
            prev.map((c) =>
              c.id === chatId
                ? { ...c, messages: [...c.messages, errorMsg] }
                : c
            )
          );
          setIsLoading(false);
          return;
        }
        if (!res.body) throw new Error("No stream");

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let accumulated = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          accumulated += decoder.decode(value, { stream: true });
          setStreamingText(accumulated);
        }

        // Finalize message
        const assistantMsg: Message = {
          id: generateId(),
          role: "assistant",
          content: accumulated,
          timestamp: new Date(),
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
        const errorMsg: Message = {
          id: generateId(),
          role: "assistant",
          content: "⚠️ Sorry, something went wrong. Please check your API key and try again.",
          timestamp: new Date(),
        };
        setChats((prev) =>
          prev.map((c) =>
            c.id === chatId
              ? { ...c, messages: [...c.messages, errorMsg] }
              : c
          )
        );
        setStreamingText("");
      } finally {
        // Track credit usage
        setUsedCredits((prev) => {
          const next = prev + 1;
          localStorage.setItem("syntro_used_credits", String(next));
          return next;
        });
        setIsLoading(false);
      }
    },
    [activeChatId, chats, isLoading]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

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
                <button
                  key={chat.id}
                  className={`history-item ${activeChatId === chat.id ? "active" : ""}`}
                  onClick={() => { setActiveChatId(chat.id); setSidebarOpen(false); }}
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                  {chat.title}
                  <button
                    className="history-item-del"
                    onClick={(e) => deleteChat(chat.id, e)}
                    title="Delete"
                  >✕</button>
                </button>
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
        <main className="chat-main">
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
                Gemini Flash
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
              />
              <h1 className="welcome-title">Syntro</h1>
              <p className="welcome-subtitle">
                AI code agent for Roblox — turn words into games
              </p>
              <div className="example-prompts">
                {EXAMPLE_PROMPTS.map((p, i) => (
                  <button
                    key={i}
                    className="example-prompt"
                    onClick={() => sendMessage(p.prompt)}
                  >
                    <span className="example-prompt-icon">{p.icon}</span>
                    <strong style={{ color: "rgba(255,255,255,0.7)", fontSize: "12.5px" }}>{p.label}</strong>
                    <br />
                    <span style={{ fontSize: "11.5px", opacity: 0.6 }}>{p.prompt.slice(0, 55)}…</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="messages-area">
              {messages.map((msg) => (
                <div key={msg.id} className={`message ${msg.role}`}>
                  <div className="message-avatar">
                    {msg.role === "user" ? username[0]?.toUpperCase() || "U" : ""}
                  </div>
                  <div
                    className="message-bubble"
                    dangerouslySetInnerHTML={{ __html: parseMarkdown(msg.content) }}
                  />
                </div>
              ))}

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

              <div ref={messagesEndRef} style={{ height: "120px" }} />
            </div>
          )}

          {/* Floating Input */}
          <div className="input-area">
            <div className="input-container">
              <textarea
                ref={textareaRef}
                className="chat-input"
                placeholder={pluginSession.connected
                  ? `Ask Syntro anything about ${pluginSession.gameName}…`
                  : "Describe a system, ask for Luau code, or ask anything Roblox…"}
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
                  {/* Roblox sync shortcut */}
                  <button
                    className="toolbar-icon-btn"
                    title="Roblox Sync"
                    onClick={() => setShowSyncPane(!showSyncPane)}
                    style={pluginSession.connected ? { color: "#34d399" } : {}}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                    </svg>
                  </button>
                  {/* Plan mode chip */}
                  <Link href="/plan" className="toolbar-icon-btn" title="Plan mode" style={{ textDecoration: "none", fontSize: "12px", fontWeight: 600, color: "rgba(255,255,255,0.35)", gap: "3px", display: "flex", alignItems: "center", width: "auto", padding: "0 8px" }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M14 2H6a2 2 0 0 0-2 2v16h16V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                    Plan
                  </Link>
                </div>
                <div className="input-toolbar-right">
                  <span className="toolbar-model-chip">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" style={{ color: "#4285F4" }}>
                      <path d="M12 2L2 7l10 5 10-5-10-5z" fill="currentColor" />
                    </svg>
                    Gemini Flash
                  </span>
                  <span className="toolbar-credits" title="Credits remaining">
                    🎮 {1500 - usedCredits}
                  </span>
                  <button
                    className="send-btn"
                    onClick={() => sendMessage(input)}
                    disabled={!input.trim() || isLoading}
                    title="Send"
                  >
                    {isLoading ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ animation: "spin 1s linear infinite", width: 15, height: 15 }}>
                        <circle cx="12" cy="12" r="10" strokeOpacity="0.3" />
                        <path d="M12 2a10 10 0 0 1 10 10" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <line x1="22" y1="2" x2="11" y2="13" />
                        <polygon points="22 2 15 22 11 13 2 9 22 2" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            </div>
            <p className="input-hint">↵ send · Shift+↵ new line</p>
          </div>
        </main>

        {/* Roblox Sync Panel */}
        {showSyncPane && (
          <aside className="sync-pane">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              </button>
              <span className="chat-header-title">
                {activeChat?.title ?? "Syntro AI"}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div style={{ fontSize: "12px", color: "var(--text-muted)", textAlign: "right" }}>
                <span style={{ color: usedCredits > 1400 ? "#f87171" : "var(--success)" }}>{1500 - usedCredits}</span>
                <span> / 1,500 credits left</span>
              </div>
              <div className="model-badge">
                <span className="model-badge-dot" />
                Gemini 3.5 Flash
              </div>
              <button 
                className={`sync-pane-toggle-btn ${showSyncPane ? "active" : ""}`}
                onClick={() => setShowSyncPane(!showSyncPane)}
                title="Toggle Roblox Sync Panel"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                </svg>
                Roblox Sync
                {pluginSession.connected && <span className="sync-badge-dot" style={{ marginLeft: "6px" }} />}
              </button>
            </div>
          </div>

          {/* Messages or Welcome */}
          {messages.length === 0 && !streamingText ? (
            <div className="welcome-screen">
              <img src="/syntro-logo.png" alt="Syntro Logo" width={48} height={48} style={{ objectFit: "contain", marginBottom: "16px" }} />
              <h1 className="welcome-title">What are we building?</h1>
              <p className="welcome-subtitle">
                Describe a Roblox game system, ask for Luau code, or get game design advice. Syntro is ready.
              </p>
              <div className="example-prompts">
                {EXAMPLE_PROMPTS.map((p, i) => (
                  <button
                    key={i}
                    className="example-prompt"
                    onClick={() => sendMessage(p.prompt)}
                  >
                    <span className="example-prompt-icon">{p.icon}</span>
                    <strong style={{ color: "var(--text-primary)", fontSize: "13px" }}>{p.label}</strong>
                    <br />
                    <span style={{ fontSize: "12px", opacity: 0.75 }}>{p.prompt.slice(0, 60)}…</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="messages-area">
              {messages.map((msg) => (
                <div key={msg.id} className={`message ${msg.role}`}>
                  <div className="message-avatar">
                    {msg.role === "user" ? "U" : "⚡"}
                  </div>
                  <div
                    className="message-bubble"
                    dangerouslySetInnerHTML={{ __html: parseMarkdown(msg.content) }}
                  />
                </div>
              ))}

              {/* Streaming message */}
              {streamingText && (
                <div className="message assistant">
                  <div className="message-avatar">⚡</div>
                  <div
                    className="message-bubble"
                    dangerouslySetInnerHTML={{ __html: parseMarkdown(streamingText) }}
                  />
                </div>
              )}

              {/* Typing indicator */}
              {isLoading && !streamingText && (
                <div className="message assistant">
                  <div className="message-avatar">⚡</div>
                  <div className="message-bubble">
                    <div className="typing-indicator">
                      <div className="typing-dot" />
                      <div className="typing-dot" />
                      <div className="typing-dot" />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}

          {/* Input */}
          <div className="input-area">
            <div className="input-container">
              <textarea
                ref={textareaRef}
                className="chat-input"
                placeholder="Describe a system, ask for Luau code, or ask anything Roblox…"
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                rows={1}
                disabled={isLoading}
              />
              <button
                className="send-btn"
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || isLoading}
                title="Send message"
              >
                {isLoading ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: "spin 1s linear infinite" }}>
                    <circle cx="12" cy="12" r="10" strokeOpacity="0.3" />
                    <path d="M12 2a10 10 0 0 1 10 10" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                )}
              </button>
            </div>
            <p className="input-hint">
              Press <kbd style={{ background: "rgba(255,255,255,0.08)", padding: "1px 6px", borderRadius: "4px", fontSize: "10px" }}>Enter</kbd> to send · <kbd style={{ background: "rgba(255,255,255,0.08)", padding: "1px 6px", borderRadius: "4px", fontSize: "10px" }}>Shift+Enter</kbd> for new line
            </p>
          </div>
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
