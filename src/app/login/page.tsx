"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    document.body.classList.add("theme-light");
    return () => document.body.classList.remove("theme-light");
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    const res = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
    if (res.ok) { router.push("/sessions"); } else { setError("Incorrect password."); setLoading(false); }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.1fr_1fr]">
      {/* Brand panel — navy */}
      <aside className="relative hidden lg:flex flex-col justify-between px-14 py-12 text-white overflow-hidden"
        style={{ background: "linear-gradient(155deg, #002661 0%, #001A47 45%, #00509D 120%)" }}>
        {/* Subtle geometric overlay */}
        <div aria-hidden className="absolute inset-0 opacity-[0.07] pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }} />
        <div aria-hidden className="absolute -top-40 -right-40 w-[480px] h-[480px] rounded-full pointer-events-none"
          style={{ background: "radial-gradient(circle, rgba(184,79,60,0.22) 0%, transparent 65%)" }} />

        <div className="relative">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[5px] flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #B84F3C, #9C4032)", boxShadow: "0 4px 14px rgba(184,79,60,0.35)" }}>
              <span className="text-white text-[13px] font-bold tracking-tight">A</span>
            </div>
            <span className="text-[15px] font-bold tracking-tight">AIAS Builder</span>
          </div>
        </div>

        <div className="relative max-w-md animate-fade-up">
          <div className="eyebrow" style={{ color: "#8FAED6" }}>Oracle Fusion · AI Agent Studio</div>
          <h1 className="mt-4 text-[44px] leading-[1.05] font-bold tracking-tight">
            Ship production-ready <span style={{ color: "#E8A380" }}>AIAS agents</span> without the copy-paste.
          </h1>
          <p className="mt-5 text-[15px] leading-relaxed" style={{ color: "rgba(255,255,255,0.78)" }}>
            A focused workspace for Oracle Fusion consultants. Ideate, build, debug, and ship importable workflow JSON — grounded in confirmed REST APIs and real exports.
          </p>

          <div className="mt-10 grid grid-cols-3 gap-6 border-t pt-6"
            style={{ borderColor: "rgba(255,255,255,0.12)" }}>
            {[
              { n: "15+", l: "node types" },
              { n: "516", l: "SCM APIs" },
              { n: "6", l: "golden examples" },
            ].map((s) => (
              <div key={s.l}>
                <div className="text-[26px] font-bold tabular tracking-tight">{s.n}</div>
                <div className="text-[11px] uppercase tracking-widest mt-1" style={{ color: "rgba(255,255,255,0.55)" }}>{s.l}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative text-[11px] uppercase tracking-[0.18em]" style={{ color: "rgba(255,255,255,0.45)" }}>
          Built for Oracle ERP & SCM practitioners
        </div>
      </aside>

      {/* Sign-in panel */}
      <main className="flex items-center justify-center px-6 py-12"
        style={{ background: "var(--color-surface-950)" }}>
        <div className="w-full max-w-[360px] animate-fade-up">
          {/* Mobile brand mark */}
          <div className="lg:hidden flex items-center gap-2.5 mb-10">
            <div className="w-8 h-8 rounded-[5px] flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #B84F3C, #9C4032)" }}>
              <span className="text-white text-[13px] font-bold">A</span>
            </div>
            <span className="text-[15px] font-bold tracking-tight" style={{ color: "var(--color-text-primary)" }}>AIAS Builder</span>
          </div>

          <div className="eyebrow">Sign in</div>
          <h2 className="mt-2 text-[26px] font-bold tracking-tight" style={{ color: "var(--color-text-primary)" }}>
            Welcome back
          </h2>
          <p className="mt-2 text-[13.5px]" style={{ color: "var(--color-text-muted)" }}>
            Enter the workspace password to continue.
          </p>

          <form onSubmit={handleSubmit} className="mt-8">
            <label htmlFor="pw" className="text-[12px] font-medium" style={{ color: "var(--color-text-secondary)" }}>
              Workspace password
            </label>
            <input
              id="pw"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full mt-1.5 px-3.5 py-2.5 bg-white border rounded-[5px] text-[14px] transition-all"
              style={{
                borderColor: error ? "var(--color-error)" : "var(--color-border-strong)",
                color: "var(--color-text-primary)",
                boxShadow: "inset 0 1px 2px rgba(0,38,97,0.04)",
              }}
              onFocus={(e) => { e.currentTarget.style.borderColor = "var(--color-brand)"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(0,80,157,0.12)"; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = error ? "var(--color-error)" : "var(--color-border-strong)"; e.currentTarget.style.boxShadow = "inset 0 1px 2px rgba(0,38,97,0.04)"; }}
              autoFocus
            />
            {error && <p className="text-[12px] mt-2" style={{ color: "var(--color-error)" }}>{error}</p>}

            <button type="submit" disabled={loading || !password}
              className="btn-primary w-full mt-5 py-2.5 text-[14px] disabled:opacity-40 disabled:cursor-not-allowed">
              {loading ? "Signing in…" : "Sign in →"}
            </button>
          </form>

          <div className="mt-10 pt-6 border-t text-[11px] leading-relaxed"
            style={{ borderColor: "var(--color-border)", color: "var(--color-text-faint)" }}>
            Private workspace. Activity is stored per-session in Redis; no telemetry.
          </div>
        </div>
      </main>
    </div>
  );
}
