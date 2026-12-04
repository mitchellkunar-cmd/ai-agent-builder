"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

interface Session { id: string; name: string; createdBy: string; createdAt: number; buildCount: number; }

export default function SessionsPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [search, setSearch] = useState("");
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    document.body.classList.add("theme-light");
    return () => document.body.classList.remove("theme-light");
  }, []);

  const fetchSessions = useCallback(async () => {
    try {
      const res = await fetch("/api/sessions");
      if (res.ok) {
        setSessions(await res.json());
        setError("");
      } else {
        const body = await res.json().catch(() => ({}));
        setError(body.error || `Couldn't load sessions (HTTP ${res.status}).`);
      }
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSessions(); }, [fetchSessions]);

  async function handleCreate() {
    if (!newName.trim()) return;
    setCreating(true);
    setError("");
    try {
      const res = await fetch("/api/sessions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newName.trim(), createdBy: "User" }) });
      if (res.ok) {
        const session = await res.json();
        localStorage.setItem("aias-session-id", session.id);
        localStorage.setItem("aias-session-name", session.name);
        router.push("/");
        return;
      }
      const body = await res.json().catch(() => ({}));
      setError(body.error || `Couldn't create the session (HTTP ${res.status}).`);
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setCreating(false);
    }
  }

  function handleSelect(session: Session) {
    localStorage.setItem("aias-session-id", session.id); localStorage.setItem("aias-session-name", session.name); router.push("/");
  }

  async function handleDelete(e: React.MouseEvent, id: string) {
    e.stopPropagation();
    if (!confirm("Delete this session and all its builds?")) return;
    await fetch("/api/sessions", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    fetchSessions();
  }

  const filtered = search.trim() ? sessions.filter((s) => s.name.toLowerCase().includes(search.toLowerCase())) : sessions;
  const totalBuilds = sessions.reduce((sum, s) => sum + (s.buildCount || 0), 0);

  return (
    <div className="min-h-screen">
      {/* Top bar */}
      <header className="border-b" style={{ borderColor: "var(--color-border)", background: "rgba(255,255,255,0.85)", backdropFilter: "blur(8px)" }}>
        <div className="max-w-5xl mx-auto px-6 h-[68px] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[5px] flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #B84F3C, #9C4032)", boxShadow: "0 2px 8px rgba(184,79,60,0.25)" }}>
              <span className="text-white text-[13px] font-bold">A</span>
            </div>
            <div>
              <div className="text-[14px] font-bold tracking-tight" style={{ color: "var(--color-text-primary)" }}>AIAS Builder</div>
              <div className="text-[11px] -mt-0.5" style={{ color: "var(--color-text-muted)" }}>Oracle Fusion · AI Agent Studio</div>
            </div>
          </div>
          <div className="flex items-center gap-6 text-[12px]" style={{ color: "var(--color-text-muted)" }}>
            <span className="tabular">{sessions.length} {sessions.length === 1 ? "session" : "sessions"}</span>
            <span className="tabular">{totalBuilds} {totalBuilds === 1 ? "build" : "builds"}</span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12 animate-fade-up">
        {/* Hero */}
        <div className="mb-10">
          <div className="eyebrow">Workspace</div>
          <h1 className="mt-2 text-[34px] font-bold tracking-tight leading-tight" style={{ color: "var(--color-text-primary)" }}>
            Pick up where you left off.
          </h1>
          <p className="mt-2 text-[15px] max-w-xl" style={{ color: "var(--color-text-muted)" }}>
            Each session keeps its own build history, chat context, and generated JSON. Start fresh or jump back in.
          </p>
        </div>

        {/* New session card */}
        <div className="rounded-[8px] p-5 mb-10 border transition-all"
          style={{
            background: "#FFFFFF",
            borderColor: "var(--color-border)",
            boxShadow: "0 1px 3px rgba(0,38,97,0.04), 0 8px 24px -10px rgba(0,38,97,0.06)",
          }}>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-1 h-4 rounded-full" style={{ background: "var(--color-accent)" }} />
            <span className="text-[12px] font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-primary)" }}>Start a new session</span>
          </div>
          <div className="flex gap-2">
            <input
              type="text" value={newName} onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              placeholder="e.g. MPS Workflows — Kunar"
              className="flex-1 px-3.5 py-2.5 bg-white border rounded-[5px] text-[14px] focus:outline-none transition-all"
              style={{ borderColor: "var(--color-border-strong)", color: "var(--color-text-primary)" }}
              onFocus={(e) => { e.currentTarget.style.borderColor = "var(--color-brand)"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(0,80,157,0.12)"; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = "var(--color-border-strong)"; e.currentTarget.style.boxShadow = "none"; }}
              autoFocus
            />
            <button onClick={handleCreate} disabled={creating || !newName.trim()}
              className="btn-primary px-5 py-2.5 text-[13px] disabled:opacity-40 disabled:cursor-not-allowed shrink-0">
              {creating ? "Creating…" : "Create session"}
            </button>
          </div>
        </div>

        {/* Error banner */}
        {error && (
          <div className="mb-6 rounded-[8px] px-4 py-3 border text-[13px] flex items-start gap-2"
            style={{ borderColor: "var(--color-error)", background: "rgba(192,57,43,0.06)", color: "var(--color-error)" }}>
            <span className="font-semibold shrink-0">Storage unavailable</span>
            <span style={{ color: "var(--color-text-secondary)" }}>{error}</span>
          </div>
        )}

        {/* Search */}
        {sessions.length > 3 && (
          <div className="mb-4 relative">
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search sessions…"
              className="w-full px-3.5 py-2 bg-white border rounded-[5px] text-[13px] focus:outline-none transition-all"
              style={{ borderColor: "var(--color-border)", color: "var(--color-text-primary)" }} />
          </div>
        )}

        {/* Sessions grid */}
        <div className="flex items-center justify-between mb-3">
          <span className="eyebrow">Sessions</span>
          {filtered.length > 0 && <span className="text-[11px] tabular" style={{ color: "var(--color-text-faint)" }}>{filtered.length} shown</span>}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[0,1,2,3].map((i) => (
              <div key={i} className="h-[92px] rounded-[8px] border animate-pulse"
                style={{ borderColor: "var(--color-border)", background: "var(--color-surface-900)" }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 rounded-[8px] border-2 border-dashed" style={{ borderColor: "var(--color-border)" }}>
            <div className="text-[13px]" style={{ color: "var(--color-text-muted)" }}>
              {sessions.length === 0 ? "No sessions yet. Create one above to get started." : "No sessions match that search."}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filtered.map((session) => (
              <button key={session.id} onClick={() => handleSelect(session)}
                className="group relative text-left rounded-[8px] p-4 border transition-all hover:border-[color:var(--color-brand)] hover:-translate-y-px"
                style={{
                  background: "#FFFFFF",
                  borderColor: "var(--color-border)",
                  boxShadow: "0 1px 2px rgba(0,38,97,0.03)",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,38,97,0.06), 0 12px 28px -12px rgba(0,38,97,0.14)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.boxShadow = "0 1px 2px rgba(0,38,97,0.03)"; }}>
                {/* Left accent strip on hover */}
                <div aria-hidden className="absolute left-0 top-4 bottom-4 w-[3px] rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ background: "var(--color-accent)" }} />

                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-semibold truncate" style={{ color: "var(--color-text-primary)" }}>{session.name}</div>
                    <div className="text-[11px] mt-1 flex items-center gap-2 tabular" style={{ color: "var(--color-text-muted)" }}>
                      <span>{session.buildCount || 0} {session.buildCount === 1 ? "build" : "builds"}</span>
                      <span style={{ color: "var(--color-text-faint)" }}>·</span>
                      <span>{new Date(session.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                    </div>
                  </div>
                  <span onClick={(e) => handleDelete(e, session.id)}
                    className="text-[11px] font-medium opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shrink-0"
                    style={{ color: "var(--color-text-faint)" }}
                    onMouseEnter={(e) => { e.currentTarget.style.color = "var(--color-error)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = "var(--color-text-faint)"; }}>
                    Delete
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <div className="text-[11px] uppercase tracking-wider font-medium transition-colors"
                    style={{ color: "var(--color-text-muted)" }}>
                    <span className="group-hover:text-[color:var(--color-brand)]">Open workspace →</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="mt-16 pt-6 border-t text-[11px] flex items-center justify-between"
          style={{ borderColor: "var(--color-border)", color: "var(--color-text-faint)" }}>
          <span>AIAS Builder · Oracle Fusion Workflow Studio</span>
          <span className="uppercase tracking-[0.18em]">Private workspace</span>
        </div>
      </main>
    </div>
  );
}
