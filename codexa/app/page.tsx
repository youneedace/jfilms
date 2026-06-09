"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";

const faqs = [
  {
    q: "Is Syntro for me?",
    a: "Syntro is for anyone who wants to build on Roblox — whether you're a first-time creator, someone who's tried to learn Luau before and got stuck, or an experienced developer looking to speed up your workflow.",
  },
  {
    q: "What AI model powers Syntro?",
    a: "Syntro is powered by Google Gemini — one of the most capable AI models available. It's been optimized with Roblox-specific context to give you highly accurate Luau code and game design advice.",
  },
  {
    q: "Is Syntro allowed on Roblox?",
    a: "Yes. Syntro is an external AI coding assistant. It helps you write code that you then paste into Roblox Studio. It doesn't interfere with Roblox's engine or violate their Terms of Service.",
  },
  {
    q: "Can it write full game systems?",
    a: "Absolutely. Syntro can write complete game systems like combat, inventory, shop, farming, building mechanics, GUIs, datastores, and more. Just describe what you need.",
  },
  {
    q: "Is it free?",
    a: "Syntro is currently in early access. You can start using it right now for free by clicking 'Start Building'.",
  },
];

const testimonials = [
  {
    name: "@DevBlox",
    avatar: "D",
    text: "Syntro helped me write a full combat system in under 10 minutes. The Luau it generates actually works first try.",
  },
  {
    name: "@RoCreator",
    avatar: "R",
    text: "This is insane. I described my farming game idea and Syntro gave me working scripts for seeds, growth timers, and harvesting.",
  },
  {
    name: "@LuauLearner",
    avatar: "L",
    text: "As someone new to scripting, Syntro explains the code as it writes it. I've learned more in a week than months of tutorials.",
  },
  {
    name: "@StudioPro",
    avatar: "S",
    text: "I use Syntro every single day. It handles the boilerplate so I can focus on the creative side of game design.",
  },
  {
    name: "@GameDevX",
    avatar: "G",
    text: "The AI actually understands Roblox API. It knows about RemoteEvents, DataStore, TweenService — everything I need.",
  },
];

function FAQ() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <div className="faq-list">
      {faqs.map((faq, i) => (
        <div className="faq-item" key={i}>
          <button className="faq-question" onClick={() => setOpen(open === i ? null : i)}>
            {faq.q}
            <svg
              className={`faq-chevron ${open === i ? "open" : ""}`}
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
          <div className={`faq-answer ${open === i ? "open" : ""}`}>
            <div className="faq-answer-inner">{faq.a}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function TestimonialsScroll() {
  const set1 = [...testimonials, ...testimonials];

  return (
    <div style={{ overflow: "hidden", position: "relative" }}>
      <div
        style={{
          display: "flex",
          gap: "16px",
          animation: "scroll-x 30s linear infinite",
          width: "max-content",
        }}
      >
        {set1.map((t, i) => (
          <div className="testimonial-card" key={i}>
            <div className="testimonial-author">
              <div className="testimonial-avatar">{t.avatar}</div>
              <div>
                <div className="testimonial-name">{t.name}</div>
                <div className="testimonial-handle">Roblox Developer</div>
              </div>
            </div>
            <p className="testimonial-text">{t.text}</p>
          </div>
        ))}
      </div>
      <style>{`
        @keyframes scroll-x {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  );
}

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="landing-wrapper">
      <div className="hero-glow" />

      {/* Navbar */}
      <nav className="navbar">
        <div className={`navbar-inner ${scrolled ? "scrolled" : ""}`}>
          <a href="/" className="nav-logo">
            <img src="/syntro-logo.png" alt="Syntro Logo" width={32} height={32} style={{ objectFit: "contain" }} />
            Syntro
          </a>
          <div className="nav-links">
            <a href="#features" className="nav-link">Features</a>
            <a href="#faq" className="nav-link">FAQ</a>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Link href="/sign-in" className="nav-link">Sign In</Link>
            <Link href="/sign-in" className="nav-link nav-cta">Start Building →</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-badge" style={{ animationDelay: "0s" }}>
            <span className="hero-badge-dot" />
            Powered by Google Gemini
          </div>
          <h1 className="hero-title">
            The AI Code Agent<br />
            for <span className="gradient-text">Roblox</span>
          </h1>
          <p className="hero-subtitle">
            Describe your game idea. Syntro writes the Luau scripts, designs the systems, and gets you building in seconds.
          </p>
          <div className="hero-actions">
            <Link href="/sign-in" className="btn-primary">
              Start Building Free →
            </Link>
            <a href="#features" className="btn-secondary">
              See how it works ↓
            </a>
          </div>
          <div className="hero-stats">
            <div className="stat-item">
              <div className="stat-number">10k+</div>
              <div className="stat-label">Scripts Generated</div>
            </div>
            <div className="stat-divider" />
            <div className="stat-item">
              <div className="stat-number">500+</div>
              <div className="stat-label">Active Builders</div>
            </div>
            <div className="stat-divider" />
            <div className="stat-item">
              <div className="stat-number">98%</div>
              <div className="stat-label">Works First Try</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="section" id="features">
        <div style={{ textAlign: "center", marginBottom: "8px" }}>
          <div className="section-badge">⚡ Features</div>
        </div>
        <div style={{ textAlign: "center" }}>
          <h2 className="section-title">Everything you need to build on Roblox</h2>
          <p className="section-subtitle" style={{ margin: "0 auto" }}>
            From combat systems to datastores, Syntro handles the code so you handle the creativity.
          </p>
        </div>
        <div className="features-grid">
          {/* Big card — Luau code */}
          <div className="feature-card wide" style={{ gridColumn: "span 2" }}>
            <div className="feature-icon">🧠</div>
            <div className="feature-title">Luau-Native AI</div>
            <p className="feature-desc">
              Syntro knows Roblox's full API inside out — RemoteEvents, DataStore, TweenService, Physics, GUIs, and more. No hallucinations. Code that works.
            </p>
            <div className="mock-code">
              <span className="line"><span className="cm">-- Generated by Syntro ⚡</span></span>
              <span className="line"><span className="kw">local</span> Players = game:GetService(<span className="str">"Players"</span>)</span>
              <span className="line"><span className="kw">local</span> DataStoreService = game:GetService(<span className="str">"DataStoreService"</span>)</span>
              <span className="line"><span className="kw">local</span> playerData = DataStoreService:GetDataStore(<span className="str">"PlayerData"</span>)</span>
              <span className="line"> </span>
              <span className="line">Players.PlayerAdded:<span className="fn">Connect</span>(<span className="kw">function</span>(player)</span>
              <span className="line">{"  "}<span className="kw">local</span> success, data = <span className="fn">pcall</span>(<span className="kw">function</span>()</span>
              <span className="line">{"    "}<span className="kw">return</span> playerData:<span className="fn">GetAsync</span>(player.UserId)</span>
              <span className="line">{"  "}end)</span>
              <span className="line">end)</span>
            </div>
          </div>

          {/* Game Design */}
          <div className="feature-card">
            <div className="feature-icon">🎮</div>
            <div className="feature-title">Game Design Advisor</div>
            <p className="feature-desc">
              Not sure how to structure your game? Ask Syntro. It helps you plan game loops, monetization, progression systems, and more.
            </p>
          </div>

          {/* Fast */}
          <div className="feature-card">
            <div className="feature-icon">⚡</div>
            <div className="feature-title">Instant Generation</div>
            <p className="feature-desc">
              Streaming responses mean you see code appear in real time — no waiting. Prompt to working script in under 5 seconds.
            </p>
          </div>

          {/* Context */}
          <div className="feature-card">
            <div className="feature-icon">🔗</div>
            <div className="feature-title">Roblox Context-Aware</div>
            <p className="feature-desc">
              Every prompt is boosted with Roblox-specific context — API docs, best practices, and common patterns baked right in.
            </p>
          </div>

          {/* Multi-device */}
          <div className="feature-card">
            <div className="feature-icon">📱</div>
            <div className="feature-title">Works Anywhere</div>
            <p className="feature-desc">
              Use Syntro from your phone, tablet, or desktop. Your chats persist across sessions automatically.
            </p>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section style={{ padding: "60px 0", overflow: "hidden" }}>
        <div style={{ textAlign: "center", marginBottom: "32px", padding: "0 24px" }}>
          <div className="section-badge">💬 Wall of Love</div>
          <h2 className="section-title" style={{ marginTop: "12px" }}>Don&#39;t take our word for it</h2>
        </div>
        <TestimonialsScroll />
      </section>

      {/* FAQ */}
      <section className="section" id="faq">
        <div style={{ textAlign: "center", marginBottom: "8px" }}>
          <div className="section-badge">❓ FAQ</div>
        </div>
        <div style={{ textAlign: "center" }}>
          <h2 className="section-title">Frequently Asked</h2>
          <p className="section-subtitle" style={{ margin: "0 auto" }}>
            Everything you need to know about Syntro.
          </p>
        </div>
        <div style={{ maxWidth: "700px", margin: "0 auto" }}>
          <FAQ />
        </div>
      </section>

      {/* CTA */}
      <section className="cta-section">
        <div className="cta-card">
          <div className="hero-badge" style={{ margin: "0 auto 20px" }}>
            <span className="hero-badge-dot" />
            Free to start
          </div>
          <h2 className="cta-title">Ready to build your game?</h2>
          <p className="cta-subtitle">
            Join hundreds of Roblox creators already using Syntro to build faster.
          </p>
          <Link href="/sign-in" className="btn-primary" style={{ margin: "0 auto", display: "inline-flex" }}>
            Start Building for Free →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-copy">© 2025 Syntro. Built for Roblox developers.</div>
          <div className="footer-links">
            <a href="#" className="footer-link">Privacy</a>
            <a href="#" className="footer-link">Terms</a>
            <a href="#" className="footer-link">Discord</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
