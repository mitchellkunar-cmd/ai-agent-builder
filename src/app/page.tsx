"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import ChatPanel, { Message } from "@/components/ChatPanel";
import JsonPanel from "@/components/JsonPanel";
import HistoryPanel from "@/components/HistoryPanel";
import RulesManager from "@/components/RulesManager";
import CommandPalette from "@/components/CommandPalette";
import { useToast } from "@/components/Toast";
import { saveState, loadState } from "@/lib/persist";
import { AgentContext, parseAgentFromJson } from "@/lib/agent-context";
import { validateWorkflowJson, ValidationResult } from "@/lib/validate-workflow";
import { fixWorkflowJson } from "@/lib/fix-workflow";

function extractJsonFromText(text: string): string | null {
  const fenced = text.match(/```(?:json)?\s*\n?([\s\S]*?)```/g);
  if (fenced) {
    for (let i = fenced.length - 1; i >= 0; i--) {
      const content = fenced[i].replace(/^```(?:json)?\s*\n?/, "").replace(/\n?```$/, "").trim();
      try {
        const parsed = JSON.parse(content);
        if (parsed.Specification || parsed.WorkflowCode) return JSON.stringify(parsed, null, 2);
      } catch { /* */ }
    }
  }
  for (const prefix of ['{"Specification"', '{\n  "Specification"']) {
    const start = text.indexOf(prefix);
    if (start === -1) continue;
    let depth = 0;
    for (let i = start; i < text.length; i++) {
      if (text[i] === "{") depth++;
      else if (text[i] === "}") { depth--; if (depth === 0) {
        try { const p = JSON.parse(text.slice(start, i + 1)); if (p.Specification) return JSON.stringify(p, null, 2); } catch { /* */ }
        break;
      }}
    }
  }
  return null;
}

type Mode = "ideate" | "build" | "debug" | "chat" | "history" | "rules";

export default function Home() {
  const [mode, setMode] = useState<Mode>("ideate");
  const [sessionId, setSessionId] = useState("");
  const [sessionName, setSessionName] = useState("");
  const router = useRouter();
  const { toast } = useToast();
  const initialized = useRef(false);

  const [agent, setAgent] = useState<AgentContext | null>(null);

  const [buildMessages, setBuildMessages] = useState<Message[]>([]);
  const [buildInput, setBuildInput] = useState("");
  const [buildLoading, setBuildLoading] = useState(false);
  const [buildStreaming, setBuildStreaming] = useState("");
  const [currentJson, setCurrentJson] = useState<string | null>(null);
  const [buildModel, setBuildModel] = useState("claude-sonnet-5");
  const [lastUsage, setLastUsage] = useState<{ inputTokens: number; outputTokens: number; model: string; inputCost: string; outputCost: string; totalCost: string; } | null>(null);

  const [debugMessages, setDebugMessages] = useState<Message[]>([]);
  const [debugInput, setDebugInput] = useState("");
  const [debugLoading, setDebugLoading] = useState(false);
  const [debugStreaming, setDebugStreaming] = useState("");

  const [ideateMessages, setIdeateMessages] = useState<Message[]>([]);
  const [ideateInput, setIdeateInput] = useState("");
  const [ideateLoading, setIdeateLoading] = useState(false);
  const [ideateStreaming, setIdeateStreaming] = useState("");

  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatStreaming, setChatStreaming] = useState("");

  const [historyKey, setHistoryKey] = useState(0);
  const [autoValidation, setAutoValidation] = useState<ValidationResult | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const id = localStorage.getItem("aias-session-id");
    const name = localStorage.getItem("aias-session-name");
    if (!id || !name) { router.push("/sessions"); return; }
    setSessionId(id); setSessionName(name);
  }, [router]);

  useEffect(() => {
    if (!sessionId || initialized.current) return;
    initialized.current = true;
    setBuildMessages(loadState(sessionId, "buildMessages", []));
    setDebugMessages(loadState(sessionId, "debugMessages", []));
    setIdeateMessages(loadState(sessionId, "ideateMessages", []));
    setChatMessages(loadState(sessionId, "chatMessages", []));
    setCurrentJson(loadState(sessionId, "currentJson", null));
    setAgent(loadState(sessionId, "agent", null));
    setMode(loadState(sessionId, "mode", "ideate"));
  }, [sessionId]);

  useEffect(() => { if (sessionId) saveState(sessionId, "buildMessages", buildMessages); }, [sessionId, buildMessages]);
  useEffect(() => { if (sessionId) saveState(sessionId, "debugMessages", debugMessages); }, [sessionId, debugMessages]);
  useEffect(() => { if (sessionId) saveState(sessionId, "ideateMessages", ideateMessages); }, [sessionId, ideateMessages]);
  useEffect(() => { if (sessionId) saveState(sessionId, "chatMessages", chatMessages); }, [sessionId, chatMessages]);
  useEffect(() => { if (sessionId) saveState(sessionId, "currentJson", currentJson); }, [sessionId, currentJson]);
  useEffect(() => { if (sessionId) saveState(sessionId, "agent", agent); }, [sessionId, agent]);
  useEffect(() => { if (sessionId) saveState(sessionId, "mode", mode); }, [sessionId, mode]);

  useEffect(() => {
    if (currentJson) {
      const info = parseAgentFromJson(currentJson);
      if (info) setAgent((prev) => ({ name: info.name || prev?.name || "Unnamed", description: info.description || prev?.description || "", workflowCode: info.workflowCode || prev?.workflowCode || "", nodeCount: info.nodeCount || 0, boCount: info.boCount || 0, json: currentJson, status: prev?.status || "building", ideaPrompt: prev?.ideaPrompt }));
      setAutoValidation(validateWorkflowJson(currentJson));
    } else {
      setAutoValidation(null);
    }
  }, [currentJson]);

  const streamChat = useCallback(async (endpoint: string, messages: Message[], setMessages: React.Dispatch<React.SetStateAction<Message[]>>, setStreaming: React.Dispatch<React.SetStateAction<string>>, setLoading: React.Dispatch<React.SetStateAction<boolean>>, onComplete?: (text: string) => void, extraBody?: Record<string, unknown>) => {
    setLoading(true); setStreaming("");
    try {
      const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages, ...extraBody }) });
      if (!res.ok) throw new Error(`API error: ${res.status}`);
      const reader = res.body?.getReader();
      if (!reader) throw new Error("No reader");
      const decoder = new TextDecoder();
      let fullText = "";
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        // Buffer across reads: a `data:` frame can be split across TCP chunks.
        // Only whole lines (terminated by \n) are safe to parse; keep the remainder.
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6);
          if (data === "[DONE]") continue;
          try { const p = JSON.parse(data); if (p.reset) { fullText = ""; } else if (p.usage) setLastUsage(p.usage); else if (p.error) fullText += `\n\nError: ${p.error}`; else if (p.text) fullText += p.text; setStreaming(fullText); } catch { /* */ }
        }
      }
      setMessages((prev) => [...prev, { role: "assistant", content: fullText }]);
      setStreaming(""); onComplete?.(fullText);
    } catch (error) { const msg = error instanceof Error ? error.message : "Unknown error"; setMessages((prev) => [...prev, { role: "assistant", content: `Error: ${msg}` }]); setStreaming(""); }
    finally { setLoading(false); }
  }, []);

  const handleBuildSend = useCallback((images?: string[]) => {
    if ((!buildInput.trim() && (!images || images.length === 0)) || buildLoading) return;
    const userMsg: Message = { role: "user", content: buildInput.trim(), images };
    setBuildMessages((prev) => [...prev, userMsg]);
    const msgs = [...buildMessages, userMsg];
    setBuildInput("");
    streamChat("/api/generate", msgs, setBuildMessages, setBuildStreaming, setBuildLoading, async (text) => {
      const raw = extractJsonFromText(text);
      if (raw) {
        const fixed = fixWorkflowJson(raw);
        setCurrentJson(fixed);
        await fetch("/api/builds", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId, json: fixed }) });
        setHistoryKey((k) => k + 1);
        toast("Build saved");
      }
    }, { model: buildModel });
  }, [buildInput, buildLoading, buildMessages, streamChat, sessionId, buildModel, toast]);

  const handleDebugSend = useCallback((images?: string[]) => {
    if ((!debugInput.trim() && (!images || images.length === 0)) || debugLoading) return;
    const userMsg: Message = { role: "user", content: debugInput.trim(), images };
    setDebugMessages((prev) => [...prev, userMsg]);
    const msgs = [...debugMessages, userMsg];
    setDebugInput("");
    streamChat("/api/debug", msgs, setDebugMessages, setDebugStreaming, setDebugLoading, undefined, { agentJson: agent?.json || null });
  }, [debugInput, debugLoading, debugMessages, streamChat, agent]);

  const handleIdeateSend = useCallback((images?: string[]) => {
    if ((!ideateInput.trim() && (!images || images.length === 0)) || ideateLoading) return;
    const userMsg: Message = { role: "user", content: ideateInput.trim(), images };
    setIdeateMessages((prev) => [...prev, userMsg]);
    const msgs = [...ideateMessages, userMsg];
    setIdeateInput("");
    streamChat("/api/ideate", msgs, setIdeateMessages, setIdeateStreaming, setIdeateLoading);
  }, [ideateInput, ideateLoading, ideateMessages, streamChat]);

  const handleChatSend = useCallback((images?: string[]) => {
    if ((!chatInput.trim() && (!images || images.length === 0)) || chatLoading) return;
    const userMsg: Message = { role: "user", content: chatInput.trim(), images };
    setChatMessages((prev) => [...prev, userMsg]);
    const msgs = [...chatMessages, userMsg];
    setChatInput("");
    streamChat("/api/chat", msgs, setChatMessages, setChatStreaming, setChatLoading, undefined, { agentContext: agent ? { name: agent.name, workflowCode: agent.workflowCode, description: agent.description, status: agent.status, nodeCount: agent.nodeCount, boCount: agent.boCount } : null });
  }, [chatInput, chatLoading, chatMessages, streamChat, agent]);

  const handleLoadFromHistory = useCallback((json: string) => { setCurrentJson(json); setMode("build"); toast("Loaded into builder"); }, [toast]);
  const handleSendToBuild = useCallback((prompt: string) => { setBuildInput(prompt); setMode("build"); toast("Prompt sent to builder"); }, [toast]);

  const handleUpdateMessage = useCallback((index: number, content: string) => {
    const setters: Record<string, React.Dispatch<React.SetStateAction<Message[]>>> = { ideate: setIdeateMessages, build: setBuildMessages, debug: setDebugMessages, chat: setChatMessages };
    const setter = setters[mode];
    if (setter) setter((prev) => prev.map((m, i) => i === index ? { ...m, content } : m));
  }, [mode]);

  const stateMap = {
    ideate: { msgs: ideateMessages, input: ideateInput, setInput: setIdeateInput, send: handleIdeateSend, loading: ideateLoading, streaming: ideateStreaming },
    build: { msgs: buildMessages, input: buildInput, setInput: setBuildInput, send: handleBuildSend, loading: buildLoading, streaming: buildStreaming },
    debug: { msgs: debugMessages, input: debugInput, setInput: setDebugInput, send: handleDebugSend, loading: debugLoading, streaming: debugStreaming },
    chat: { msgs: chatMessages, input: chatInput, setInput: setChatInput, send: handleChatSend, loading: chatLoading, streaming: chatStreaming },
    history: { msgs: [] as Message[], input: "", setInput: (() => {}) as (v: string) => void, send: () => {}, loading: false, streaming: "" },
    rules: { msgs: [] as Message[], input: "", setInput: (() => {}) as (v: string) => void, send: () => {}, loading: false, streaming: "" },
  };
  const s = stateMap[mode];

  if (!sessionId) return null;

  const navItems: { key: Mode; label: string }[] = [
    { key: "ideate", label: "Ideate" },
    { key: "build", label: "Build" },
    { key: "debug", label: "Debug" },
    { key: "chat", label: "Chat" },
    { key: "history", label: "History" },
    { key: "rules", label: "Rules" },
  ];

  return (
    <div className="h-screen flex bg-surface-950">
      {/* Sidebar */}
      <aside className={`${sidebarCollapsed ? "w-14" : "w-56"} shrink-0 border-r border-border-subtle flex flex-col transition-all duration-200`}
        style={{ background: "linear-gradient(180deg, #0B1430 0%, #0F1A30 60%, #08101F 100%)" }}>
        {/* Brand */}
        <div className={`${sidebarCollapsed ? "px-2 pt-4 pb-3" : "px-4 pt-5 pb-4"} flex items-center justify-between border-b border-border-subtle`}>
          {!sidebarCollapsed ? (
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-[5px] flex items-center justify-center shrink-0"
                style={{ background: "linear-gradient(135deg, #B84F3C, #9C4032)", boxShadow: "0 2px 8px rgba(184,79,60,0.35)" }}>
                <span className="text-white text-[12px] font-bold">A</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-bold text-text-primary tracking-tight leading-none">AIAS Builder</div>
                <div className="text-[10.5px] text-text-muted mt-1 truncate">{sessionName}</div>
              </div>
            </div>
          ) : (
            <div className="w-7 h-7 rounded-[5px] flex items-center justify-center mx-auto"
              style={{ background: "linear-gradient(135deg, #B84F3C, #9C4032)" }}>
              <span className="text-white text-[12px] font-bold">A</span>
            </div>
          )}
          <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className={`text-text-faint hover:text-text-secondary transition-colors text-[11px] ${sidebarCollapsed ? "absolute top-2 right-2" : ""}`}>
            {sidebarCollapsed ? "→" : "←"}
          </button>
        </div>

        {/* Nav */}
        <div className={`${sidebarCollapsed ? "px-1" : "px-3"} pt-4`}>
          {!sidebarCollapsed && <div className="eyebrow px-1 mb-2" style={{ fontSize: "10px" }}>Workspace</div>}
        </div>
        <nav className={`flex-1 ${sidebarCollapsed ? "px-1" : "px-3"} space-y-0.5`}>
          {navItems.map((item) => {
            const active = mode === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setMode(item.key)}
                title={sidebarCollapsed ? item.label : undefined}
                className={`group relative w-full text-left ${sidebarCollapsed ? "px-2 py-2 text-center" : "px-3 py-[7px]"} text-[13px] rounded-[5px] transition-all ${
                  active
                    ? "text-text-primary font-semibold"
                    : "text-text-secondary hover:text-text-primary"
                }`}
                style={active
                  ? { background: "var(--color-brand-subtle)", boxShadow: "inset 0 0 0 1px rgba(0,80,157,0.28)" }
                  : undefined}
                onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = "rgba(255,255,255,0.03)"; }}
                onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = "transparent"; }}
              >
                {active && !sidebarCollapsed && (
                  <span aria-hidden className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full" style={{ background: "var(--color-brand)" }} />
                )}
                {sidebarCollapsed ? item.label[0] : item.label}
              </button>
            );
          })}
        </nav>

        {/* Agent context card */}
        {agent && agent.workflowCode && !sidebarCollapsed && (
          <div className="mx-3 mb-3 mt-2 rounded-[6px] p-3 border"
            style={{ background: "rgba(0,80,157,0.08)", borderColor: "rgba(0,80,157,0.22)" }}>
            <div className="flex items-center gap-1.5 mb-2">
              <span className="w-1 h-3 rounded-full" style={{ background: "var(--color-accent)" }} />
              <span className="text-[10px] uppercase tracking-widest font-semibold text-text-muted">Agent</span>
            </div>
            <div className="text-[12px] font-semibold text-text-primary leading-tight truncate">{agent.name}</div>
            <div className="text-[10.5px] font-mono text-text-muted mt-1 truncate">{agent.workflowCode}</div>
            <div className="flex gap-3 mt-2.5 text-[10.5px] text-text-muted tabular">
              <span><span className="text-text-secondary font-medium">{agent.nodeCount}</span> nodes</span>
              <span><span className="text-text-secondary font-medium">{agent.boCount}</span> BOs</span>
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full" style={{
                background: agent.status === "done" ? "var(--color-success)"
                  : agent.status === "testing" ? "var(--color-warning)"
                  : agent.status === "building" ? "var(--color-brand)"
                  : "var(--color-text-faint)"
              }} />
              <span className={`text-[10.5px] font-medium uppercase tracking-wider ${
                agent.status === "done" ? "text-success" : agent.status === "testing" ? "text-warning" : agent.status === "building" ? "text-text-secondary" : "text-text-muted"
              }`}>
                {agent.status}
              </span>
            </div>
          </div>
        )}

        <div className={`${sidebarCollapsed ? "px-2" : "px-4"} py-3 border-t border-border-subtle`}>
          <button
            onClick={() => router.push("/sessions")}
            className="text-[11.5px] text-text-muted hover:text-text-primary transition-colors flex items-center gap-1"
          >
            <span>←</span>
            {!sidebarCollapsed && <span>All sessions</span>}
          </button>
        </div>
      </aside>

      {/* Main area */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        {mode !== "history" && (
          <div className="h-11 px-5 border-b border-border-subtle flex items-center justify-between shrink-0"
            style={{ background: "rgba(15, 26, 48, 0.4)", backdropFilter: "blur(6px)" }}>
            <div className="flex items-center gap-3 text-[12px] text-text-muted">
              <span className="eyebrow" style={{ fontSize: "10px", color: "var(--color-text-faint)" }}>
                {mode}
              </span>
              <span className="w-px h-3.5" style={{ background: "var(--color-border)" }} />
              {mode === "build" && (
                <>
                  <select
                    value={buildModel}
                    onChange={(e) => setBuildModel(e.target.value)}
                    className="bg-surface-900 border border-border rounded-[5px] px-2 py-1 text-[11px] text-text-secondary focus:outline-none focus:border-brand transition-colors"
                  >
                    <option value="claude-opus-4-8">Opus 4.8</option>
                    <option value="claude-sonnet-5">Sonnet 5</option>
                    <option value="claude-haiku-4-5">Haiku 4.5</option>
                  </select>
                  {lastUsage && (
                    <span className="text-[11px] tabular flex items-center gap-2 px-2 py-1 rounded-[4px]"
                      style={{ background: "var(--color-accent-subtle)" }}>
                      <span className="text-accent font-semibold">${lastUsage.totalCost}</span>
                      <span className="text-text-faint">{lastUsage.inputTokens.toLocaleString()}↑ {lastUsage.outputTokens.toLocaleString()}↓</span>
                    </span>
                  )}
                </>
              )}
              {mode !== "build" && (
                <span className="text-[11px] flex items-center gap-2">
                  <span className="px-1.5 py-0.5 rounded-[3px] font-medium"
                    style={{ background: "var(--color-brand-subtle)", color: "#8FAED6" }}>
                    {mode === "chat" ? "Sonnet 5" : "Haiku 4.5"}
                  </span>
                  {agent && mode !== "ideate" && <span className="text-text-faint">· {agent.name}</span>}
                </span>
              )}
            </div>
            <button
              onClick={() => {
                if (mode === "build") { setBuildMessages([]); setCurrentJson(null); setBuildStreaming(""); setBuildInput(""); }
                else if (mode === "ideate") { setIdeateMessages([]); setIdeateStreaming(""); setIdeateInput(""); }
                else if (mode === "chat") { setChatMessages([]); setChatStreaming(""); setChatInput(""); }
                else { setDebugMessages([]); setDebugStreaming(""); setDebugInput(""); }
              }}
              className="text-[11px] text-text-muted hover:text-text-primary transition-colors"
            >
              Clear
            </button>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 flex overflow-hidden">
          {mode === "history" ? (
            <div className="w-full h-full" key={historyKey}>
              <HistoryPanel sessionId={sessionId} onLoadBuild={handleLoadFromHistory} />
            </div>
          ) : mode === "rules" ? (
            <div className="w-full h-full">
              <RulesManager />
            </div>
          ) : (
            <>
              <div className={mode === "build" ? "w-1/2 border-r border-border-subtle" : "w-full"}>
                <ChatPanel
                  messages={s.msgs}
                  input={s.input}
                  setInput={s.setInput}
                  onSend={s.send}
                  isLoading={s.loading}
                  streamingText={s.streaming}
                  mode={mode as "build" | "debug" | "ideate" | "chat"}
                  onSendToBuild={handleSendToBuild}
                  onUpdateMessage={handleUpdateMessage}
                />
              </div>
              {mode === "build" && (
                <div className="w-1/2 flex flex-col min-h-0">
                  <div className="flex-1 min-h-0 overflow-hidden">
                    <JsonPanel json={currentJson} onJsonChange={setCurrentJson} autoValidation={autoValidation} />
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <CommandPalette actions={[
        { id: "ideate", label: "Switch to Ideate", section: "Navigate", action: () => setMode("ideate") },
        { id: "build", label: "Switch to Build", section: "Navigate", action: () => setMode("build") },
        { id: "debug", label: "Switch to Debug", section: "Navigate", action: () => setMode("debug") },
        { id: "chat", label: "Switch to Chat", section: "Navigate", action: () => setMode("chat") },
        { id: "history", label: "Switch to History", section: "Navigate", action: () => setMode("history") },
        { id: "rules", label: "Switch to Rules", section: "Navigate", action: () => setMode("rules") },
        { id: "sessions", label: "Switch session", section: "Navigate", action: () => router.push("/sessions") },
        { id: "new-chat", label: "Clear current chat", section: "Actions", action: () => {
          if (mode === "build") { setBuildMessages([]); setCurrentJson(null); setBuildStreaming(""); setBuildInput(""); }
          else if (mode === "ideate") { setIdeateMessages([]); setIdeateStreaming(""); setIdeateInput(""); }
          else if (mode === "chat") { setChatMessages([]); setChatStreaming(""); setChatInput(""); }
          else if (mode === "debug") { setDebugMessages([]); setDebugStreaming(""); setDebugInput(""); }
        }},
        { id: "download", label: "Download current JSON", section: "Actions", action: () => {
          if (!currentJson) return;
          try { const p = JSON.parse(currentJson); const b = new Blob([currentJson], { type: "application/json" }); const u = URL.createObjectURL(b); const a = document.createElement("a"); a.href = u; a.download = `${p.WorkflowCode || "WORKFLOW"}.json`; a.click(); URL.revokeObjectURL(u); } catch { /* */ }
        }},
        { id: "toggle-sidebar", label: "Toggle sidebar", section: "UI", action: () => setSidebarCollapsed((p) => !p) },
        { id: "opus", label: "Set model: Opus 4.8", section: "Model", action: () => setBuildModel("claude-opus-4-8") },
        { id: "sonnet", label: "Set model: Sonnet 5", section: "Model", action: () => setBuildModel("claude-sonnet-5") },
        { id: "haiku", label: "Set model: Haiku 4.5", section: "Model", action: () => setBuildModel("claude-haiku-4-5") },
      ]} />
    </div>
  );
}
