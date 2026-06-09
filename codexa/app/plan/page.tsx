"use client";

import { useState, useRef } from "react";
import Link from "next/link";

function parseMarkdown(text: string): string {
  text = text.replace(/```(\w+)?\n?([\s\S]*?)```/g, (_, lang, code) => {
    const language = lang || "luau";
    const escaped = code.trim().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return `<div class="code-block-wrapper"><div class="code-block-header"><span class="code-lang">${language}</span><button class="copy-btn" onclick="navigator.clipboard.writeText(this.closest('.code-block-wrapper').querySelector('pre').innerText);this.textContent='Copied!';setTimeout(()=>this.textContent='Copy',2000)">Copy</button></div><pre><code>${escaped}</code></pre></div>`;
  });
  text = text.replace(/`([^`]+)`/g, "<code>$1</code>");
  text = text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/\*(.*?)\*/g, "<em>$1</em>");
  text = text.replace(/^## (.*$)/gm, "<h3 style='font-size:1.1rem;font-weight:700;color:var(--accent-light);margin:16px 0 8px;'>$1</h3>");
  text = text.replace(/^# (.*$)/gm, "<h2 style='font-size:1.3rem;font-weight:700;margin:20px 0 10px;'>$1</h2>");
  text = text.replace(/^- (.*$)/gm, "<li style='margin:4px 0;color:var(--text-secondary);'>$1</li>");
  text = text.replace(/\n/g, "<br>");
  return text;
}

export default function PlanPage() {
  const [prompt, setPrompt] = useState("");
  const [plan, setPlan] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const generatePlan = async () => {
    if (!prompt.trim() || isLoading) return;
    setIsLoading(true);
    setPlan("");
    abortRef.current = new AbortController();

    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
        signal: abortRef.current.signal,
      });

      if (!res.ok || !res.body) throw new Error("Failed");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        setPlan(accumulated);
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== "AbortError") {
        setPlan("⚠️ Failed to generate plan. Check your API key and try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const stop = () => {
    abortRef.current?.abort();
    setIsLoading(false);
  };

  return (
    <>
      <style>{`
        .plan-page { min-height: 100vh; background: var(--bg-primary); display: flex; flex-direction: column; }
        .plan-header { height: 56px; border-bottom: 1px solid var(--border-subtle); display: flex; align-items: center; justify-content: space-between; padding: 0 24px; background: rgba(8,8,15,0.8); backdrop-filter: blur(10px); position: sticky; top: 0; z-index: 10; }
        .plan-header-left { display: flex; align-items: center; gap: 12px; }
        .plan-logo { display: flex; align-items: center; gap: 8px; text-decoration: none; color: var(--text-primary); font-weight: 700; font-size: 18px; }
        .plan-logo-icon { width: 30px; height: 30px; background: linear-gradient(135deg, var(--accent-primary), var(--accent-secondary)); border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 14px; }
        .plan-nav-link { color: var(--text-secondary); text-decoration: none; font-size: 14px; font-weight: 500; padding: 6px 12px; border-radius: var(--radius-sm); transition: var(--transition); }
        .plan-nav-link:hover, .plan-nav-link.active { background: rgba(108,99,255,0.1); color: var(--accent-light); }
        .plan-body { flex: 1; max-width: 860px; margin: 0 auto; width: 100%; padding: 40px 24px; }
        .plan-hero { text-align: center; margin-bottom: 40px; }
        .plan-hero h1 { font-size: 2.2rem; font-weight: 800; letter-spacing: -1px; margin-bottom: 10px; }
        .plan-hero p { color: var(--text-secondary); font-size: 1rem; }
        .plan-input-card { background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: var(--radius-xl); padding: 24px; margin-bottom: 32px; }
        .plan-input-label { font-size: 13px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px; display: block; }
        .plan-textarea { width: 100%; background: rgba(0,0,0,0.3); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); color: var(--text-primary); font-family: var(--font-sans); font-size: 15px; padding: 14px 16px; resize: none; outline: none; min-height: 100px; transition: var(--transition); box-sizing: border-box; }
        .plan-textarea:focus { border-color: rgba(108,99,255,0.45); box-shadow: 0 0 0 3px rgba(108,99,255,0.1); }
        .plan-textarea::placeholder { color: var(--text-muted); }
        .plan-actions { display: flex; gap: 10px; margin-top: 14px; }
        .plan-output { background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: var(--radius-xl); padding: 28px; animation: fadeIn 0.3s ease; }
        .plan-output-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid var(--border-subtle); }
        .plan-output-title { font-size: 15px; font-weight: 600; color: var(--accent-light); display: flex; align-items: center; gap: 8px; }
        .plan-output-body { font-size: 14px; line-height: 1.8; color: var(--text-secondary); }
        .plan-output-body .code-block-wrapper { margin: 12px 0; border-radius: 10px; overflow: hidden; border: 1px solid rgba(255,255,255,0.08); }
        .plan-output-body .code-block-header { display: flex; align-items: center; justify-content: space-between; background: rgba(0,0,0,0.5); padding: 8px 14px; }
        .plan-output-body .code-lang { font-family: var(--font-mono); font-size: 11px; color: rgba(162,155,254,0.8); font-weight: 600; text-transform: uppercase; }
        .plan-output-body .copy-btn { background: rgba(108,99,255,0.2); border: 1px solid rgba(108,99,255,0.3); color: var(--accent-light); font-family: var(--font-sans); font-size: 11px; font-weight: 600; padding: 3px 10px; border-radius: 5px; cursor: pointer; transition: all 0.2s ease; }
        .plan-output-body pre { margin: 0; padding: 14px; background: rgba(0,0,0,0.4); overflow-x: auto; font-family: var(--font-mono); font-size: 12.5px; line-height: 1.7; color: var(--text-code); }
        .plan-output-body strong { color: var(--text-primary); font-weight: 600; }
        .plan-output-body em { color: var(--accent-light); }
        .examples-row { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 16px; }
        .example-chip { background: rgba(108,99,255,0.08); border: 1px solid rgba(108,99,255,0.2); border-radius: 100px; padding: 6px 14px; font-size: 12px; font-weight: 500; color: var(--accent-light); cursor: pointer; transition: var(--transition); white-space: nowrap; }
        .example-chip:hover { background: rgba(108,99,255,0.18); border-color: rgba(108,99,255,0.4); }
      `}</style>

      <div className="plan-page">
        {/* Header */}
        <header className="plan-header">
          <div className="plan-header-left">
            <Link href="/" className="plan-logo">
              <img src="/syntro-logo.png" alt="Syntro Logo" width={24} height={24} style={{ objectFit: "contain" }} />
              Syntro
            </Link>
            <div style={{ width: "1px", height: "20px", background: "var(--border-subtle)" }} />
            <nav style={{ display: "flex", gap: "4px" }}>
              <Link href="/dashboard" className="plan-nav-link">Chat</Link>
              <Link href="/plan" className="plan-nav-link active">Plan</Link>
            </nav>
          </div>
          <div className="model-badge">
            <span className="model-badge-dot" />
            Planning Mode
          </div>
        </header>

        {/* Body */}
        <div className="plan-body">
          <div className="plan-hero">
            <div className="hero-badge" style={{ margin: "0 auto 16px" }}>
              <span className="hero-badge-dot" />
              Planning Mode
            </div>
            <h1>Plan your Roblox game</h1>
            <p>Describe your game idea and Syntro will generate a full development roadmap — architecture, phases, file structure, and technical decisions.</p>
          </div>

          <div className="plan-input-card">
            <label className="plan-input-label">Describe your game or feature</label>
            <textarea
              className="plan-textarea"
              placeholder="e.g. A multiplayer survival game where players gather resources, craft items, and fight bosses. Include a DataStore for persistence, a trading system, and a day/night cycle."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={4}
            />
            <div style={{ marginTop: "8px" }}>
              <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>Try:</span>
              <div className="examples-row">
                {["Battle royale game", "Obby with checkpoints", "RPG with quests & XP", "Tycoon with upgrades"].map((ex) => (
                  <button key={ex} className="example-chip" onClick={() => setPrompt(ex)}>{ex}</button>
                ))}
              </div>
            </div>
            <div className="plan-actions">
              <button
                className="btn-primary"
                onClick={generatePlan}
                disabled={isLoading || !prompt.trim()}
                style={{ opacity: isLoading || !prompt.trim() ? 0.5 : 1, cursor: isLoading || !prompt.trim() ? "not-allowed" : "pointer" }}
              >
                {isLoading ? "Generating…" : "Generate Plan →"}
              </button>
              {isLoading && (
                <button className="btn-secondary" onClick={stop}>Stop</button>
              )}
            </div>
          </div>

          {plan && (
            <div className="plan-output">
              <div className="plan-output-header">
                <div className="plan-output-title">
                  📋 Development Roadmap
                </div>
                <button
                  className="btn-secondary"
                  style={{ fontSize: "13px", padding: "6px 14px" }}
                  onClick={() => navigator.clipboard.writeText(plan)}
                >
                  Copy All
                </button>
              </div>
              <div
                className="plan-output-body"
                dangerouslySetInnerHTML={{ __html: parseMarkdown(plan) }}
              />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
