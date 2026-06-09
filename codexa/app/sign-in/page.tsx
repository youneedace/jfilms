"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SignInPage() {
  const [username, setUsername] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;
    setIsLoading(true);
    localStorage.setItem("syntro_user", JSON.stringify({ username: username.trim(), joinedAt: new Date().toISOString() }));
    setTimeout(() => router.push("/dashboard"), 600);
  };

  return (
    <>
      <style>{`
        .auth-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--bg-primary);
          padding: 24px;
          position: relative;
          overflow: hidden;
        }
        .auth-glow {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          pointer-events: none;
          background: radial-gradient(ellipse 60% 50% at 50% 0%, rgba(108, 99, 255, 0.4), transparent);
          z-index: 0;
        }
        .auth-card {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 400px;
          background: var(--bg-card);
          border: 1px solid var(--border-subtle);
          border-radius: var(--radius-xl);
          padding: 40px 36px;
          box-shadow: 0 0 60px rgba(108,99,255,0.1), 0 24px 48px rgba(0,0,0,0.4);
        }
        .auth-logo {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 32px;
          text-decoration: none;
        }
        .auth-logo-icon {
          width: 40px;
          height: 40px;
          background: linear-gradient(135deg, var(--accent-primary), var(--accent-secondary));
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
          box-shadow: 0 0 20px var(--accent-glow);
        }
        .auth-logo-text {
          font-size: 22px;
          font-weight: 700;
          color: var(--text-primary);
          letter-spacing: -0.5px;
        }
        .auth-title {
          font-size: 1.6rem;
          font-weight: 700;
          letter-spacing: -0.5px;
          margin-bottom: 8px;
        }
        .auth-subtitle {
          color: var(--text-secondary);
          font-size: 14px;
          margin-bottom: 28px;
          line-height: 1.6;
        }
        .auth-label {
          display: block;
          font-size: 13px;
          font-weight: 600;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 8px;
        }
        .auth-input {
          width: 100%;
          background: rgba(0,0,0,0.3);
          border: 1px solid var(--border-subtle);
          border-radius: var(--radius-sm);
          color: var(--text-primary);
          font-family: var(--font-sans);
          font-size: 15px;
          padding: 12px 14px;
          outline: none;
          transition: var(--transition);
          box-sizing: border-box;
          margin-bottom: 20px;
        }
        .auth-input:focus {
          border-color: rgba(108,99,255,0.5);
          box-shadow: 0 0 0 3px rgba(108,99,255,0.12);
        }
        .auth-input::placeholder { color: var(--text-muted); }
        .auth-divider {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 20px 0;
          color: var(--text-muted);
          font-size: 12px;
        }
        .auth-divider::before, .auth-divider::after {
          content: '';
          flex: 1;
          height: 1px;
          background: var(--border-subtle);
        }
        .auth-free-badge {
          display: flex;
          align-items: center;
          gap: 8px;
          background: rgba(52, 211, 153, 0.08);
          border: 1px solid rgba(52, 211, 153, 0.2);
          border-radius: var(--radius-sm);
          padding: 10px 14px;
          font-size: 13px;
          color: var(--success);
          margin-top: 20px;
          font-weight: 500;
        }
        .auth-back {
          display: block;
          text-align: center;
          margin-top: 20px;
          font-size: 13px;
          color: var(--text-muted);
          text-decoration: none;
          transition: var(--transition);
        }
        .auth-back:hover { color: var(--text-secondary); }
      `}</style>

      <div className="auth-page">
        <div className="auth-glow" />
        <div className="auth-card">
          <a href="/" className="auth-logo">
            <img src="/syntro-logo.png" alt="Syntro Logo" width={32} height={32} style={{ objectFit: "contain" }} />
            <span className="auth-logo-text">Syntro</span>
          </a>

          <h1 className="auth-title">Start building</h1>
          <p className="auth-subtitle">
            Enter a username to get started. No password needed — your chats are saved locally.
          </p>

          <form onSubmit={handleSignIn}>
            <label className="auth-label">Your username</label>
            <input
              className="auth-input"
              type="text"
              placeholder="e.g. RobloxDev2025"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
              maxLength={32}
            />
            <button
              type="submit"
              className="btn-primary"
              style={{
                width: "100%",
                justifyContent: "center",
                opacity: !username.trim() || isLoading ? 0.5 : 1,
                cursor: !username.trim() || isLoading ? "not-allowed" : "pointer",
              }}
              disabled={!username.trim() || isLoading}
            >
              {isLoading ? "Entering…" : "Enter Syntro →"}
            </button>
          </form>

          <div className="auth-divider">included free</div>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {["1,500 AI requests/day", "Luau code generation", "Game design advisor", "Planning mode"].map((f) => (
              <div key={f} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "var(--text-secondary)" }}>
                <span style={{ color: "var(--success)", fontSize: "15px" }}>✓</span> {f}
              </div>
            ))}
          </div>

          <div className="auth-free-badge">
            <span>🎮</span> Powered by Google Gemini — 1,500 requests/day free
          </div>

          <a href="/" className="auth-back">← Back to homepage</a>
        </div>
      </div>
    </>
  );
}
