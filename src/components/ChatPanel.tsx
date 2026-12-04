"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import MarkdownMessage from "./MarkdownMessage";

export interface Message {
  role: "user" | "assistant";
  content: string;
  images?: string[]; // base64 data URLs
}

interface ChatPanelProps {
  messages: Message[];
  input: string;
  setInput: (val: string) => void;
  onSend: (images?: string[]) => void;
  isLoading: boolean;
  streamingText: string;
  mode: "build" | "debug" | "ideate" | "chat";
  onSendToBuild?: (prompt: string) => void;
  onUpdateMessage?: (index: number, content: string) => void;
}

export default function ChatPanel({ messages, input, setInput, onSend, isLoading, streamingText, mode, onSendToBuild, onUpdateMessage }: ChatPanelProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const [pendingImages, setPendingImages] = useState<string[]>([]);

  // Reset the auto-grown textarea back to one row once it's been cleared (after send).
  useEffect(() => { if (!input && textareaRef.current) textareaRef.current.style.height = "38px"; }, [input]);

  useEffect(() => { if (autoScroll) bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, streamingText, autoScroll]);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setAutoScroll(el.scrollHeight - el.scrollTop - el.clientHeight < 80);
  }, []);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isLoading && (input.trim() || pendingImages.length > 0)) {
        setAutoScroll(true);
        onSend(pendingImages.length > 0 ? pendingImages : undefined);
        setPendingImages([]);
      }
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        e.preventDefault();
        const file = item.getAsFile();
        if (!file) continue;

        const reader = new FileReader();
        reader.onload = (ev) => {
          const base64 = ev.target?.result as string;
          if (base64) {
            setPendingImages((prev) => [...prev, base64]);
          }
        };
        reader.readAsDataURL(file);
      }
    }
  }

  function removePendingImage(index: number) {
    setPendingImages((prev) => prev.filter((_, i) => i !== index));
  }

  const isBuild = mode === "build";

  const placeholders: Record<string, string> = {
    build: "Describe the agent to build... (paste screenshots with Ctrl+V)",
    ideate: "What process do you want to automate?",
    debug: "Describe the issue... (paste screenshots with Ctrl+V)",
    chat: "Ask anything... (paste screenshots with Ctrl+V)",
  };

  const emptyStates: Record<string, { title: string; sub: string }> = {
    build: { title: "Describe the agent you want to build.", sub: "Include REST APIs, node types, and business logic. Paste screenshots for reference." },
    ideate: { title: "What area should we automate?", sub: "Describe a pain point, functional area, or business process." },
    debug: { title: "Paste the issue you're hitting.", sub: "Include error messages, screenshots, or node configs." },
    chat: { title: "Ask anything.", sub: "General assistant with Oracle Fusion context. Paste screenshots to discuss." },
  };
  const empty = emptyStates[mode];

  return (
    <div className="flex flex-col h-full">
      <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-y-auto">
        {messages.length === 0 && !streamingText ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center max-w-md px-6">
              <p className="text-[14px] text-text-secondary">{empty.title}</p>
              <p className="text-[12px] text-text-muted mt-1">{empty.sub}</p>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
            {messages.map((msg, i) => (
              <div key={i}>
                {msg.role === "user" ? (
                  <div className="flex justify-end">
                    <div className="max-w-[80%]">
                      {msg.images && msg.images.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-2 justify-end">
                          {msg.images.map((img, j) => (
                            <img key={j} src={img} alt="Pasted" className="max-w-[240px] max-h-[180px] rounded-[var(--radius-md)] border border-border object-contain" />
                          ))}
                        </div>
                      )}
                      {msg.content && (
                        <div className="text-[13px] leading-relaxed text-text-primary bg-surface-800 rounded-[var(--radius-md)] px-3.5 py-2.5 whitespace-pre-wrap">
                          {msg.content}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-[13px] leading-relaxed text-text-secondary">
                    {mode === "ideate" ? (
                      <EditableIdeateMessage content={msg.content} index={i} onSendToBuild={onSendToBuild} onUpdateMessage={onUpdateMessage} />
                    ) : (
                      <>
                        {isBuild ? <MarkdownMessage content={stripJsonBlock(msg.content)} /> : <MarkdownMessage content={msg.content} />}
                        {mode === "debug" && <SaveRuleButton messageContent={msg.content} />}
                      </>
                    )}
                  </div>
                )}
              </div>
            ))}

            {streamingText && (
              <div className="text-[13px] leading-relaxed text-text-secondary">
                <MarkdownMessage content={isBuild ? stripJsonBlock(streamingText) : streamingText} />
                <span className="inline-block w-[3px] h-[14px] bg-accent animate-pulse ml-0.5 translate-y-[2px]" />
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {!autoScroll && streamingText && (
        <div className="flex justify-center py-1 border-t border-border-subtle">
          <button onClick={() => { setAutoScroll(true); bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }}
            className="text-[11px] text-text-muted hover:text-text-primary transition-colors">
            ↓ New content below
          </button>
        </div>
      )}

      {/* Pending images preview */}
      {pendingImages.length > 0 && (
        <div className="px-3 pt-2 border-t border-border-subtle">
          <div className="max-w-3xl mx-auto flex gap-2 flex-wrap">
            {pendingImages.map((img, i) => (
              <div key={i} className="relative group">
                <img src={img} alt="Pending" className="h-16 rounded-[var(--radius-sm)] border border-border object-contain" />
                <button
                  onClick={() => removePendingImage(i)}
                  className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-surface-800 border border-border rounded-full text-[9px] text-text-muted hover:text-text-primary flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="border-t border-border-subtle p-3">
        <div className="max-w-3xl mx-auto flex gap-2">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={placeholders[mode]}
            rows={1}
            className="flex-1 px-3 py-2 bg-surface-900 border border-border rounded-[var(--radius-md)] text-[13px] text-text-primary placeholder-text-faint focus:outline-none focus:border-text-muted transition-colors resize-none"
            style={{ minHeight: "38px", maxHeight: "120px" }}
            onInput={(e) => { const t = e.currentTarget; t.style.height = "38px"; t.style.height = Math.min(t.scrollHeight, 120) + "px"; }}
          />
          <button
            onClick={() => { setAutoScroll(true); onSend(pendingImages.length > 0 ? pendingImages : undefined); setPendingImages([]); }}
            disabled={isLoading || (!input.trim() && pendingImages.length === 0)}
            className="px-4 py-2 bg-accent hover:bg-accent-hover text-white text-[12px] font-medium rounded-[var(--radius-md)] transition-colors disabled:opacity-30 disabled:cursor-not-allowed shrink-0 self-end"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}

function EditableIdeateMessage({ content, index, onSendToBuild, onUpdateMessage }: { content: string; index: number; onSendToBuild?: (prompt: string) => void; onUpdateMessage?: (index: number, content: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(content);

  function handleSave() {
    onUpdateMessage?.(index, editValue);
    setEditing(false);
  }

  function handleCancel() {
    setEditValue(content);
    setEditing(false);
  }

  if (editing) {
    return (
      <div className="space-y-2">
        <textarea
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          className="w-full bg-surface-900 border border-border rounded-[var(--radius-md)] px-3 py-2 text-[13px] leading-relaxed text-text-secondary font-mono resize-y focus:outline-none focus:border-text-muted"
          style={{ minHeight: "120px" }}
          autoFocus
        />
        <div className="flex gap-2">
          <button onClick={handleSave} className="text-[11px] font-medium text-success hover:opacity-80 transition-opacity">Save</button>
          <button onClick={handleCancel} className="text-[11px] text-text-muted hover:text-text-secondary transition-colors">Cancel</button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="group relative">
        <MarkdownMessage content={content} />
        <button
          onClick={() => { setEditValue(content); setEditing(true); }}
          className="absolute top-0 right-0 text-[11px] text-text-muted hover:text-text-secondary opacity-0 group-hover:opacity-100 transition-opacity"
        >
          Edit
        </button>
      </div>
      {onSendToBuild && <BuildPromptButtons content={content} onSendToBuild={onSendToBuild} />}
    </>
  );
}

function BuildPromptButtons({ content, onSendToBuild }: { content: string; onSendToBuild: (prompt: string) => void }) {
  // Always show "Send full response to Builder" for any ideate message
  // Also try to extract individual agent suggestions
  const agents: { name: string; text: string }[] = [];

  // Pattern: numbered items like "1. **Agent Name** — description\n details..."
  const numbered = content.match(/\d+\.\s+\*\*([^*]+)\*\*[^\n]*\n([\s\S]*?)(?=\n\d+\.\s+\*\*|\n##|$)/g);
  if (numbered) {
    for (const block of numbered) {
      const nameMatch = block.match(/\*\*([^*]+)\*\*/);
      if (nameMatch) agents.push({ name: nameMatch[1].trim(), text: block.trim() });
    }
  }

  // Pattern: ### headings with content
  if (agents.length === 0) {
    const headings = content.match(/###\s+(.+)\n([\s\S]*?)(?=\n###|\n##|$)/g);
    if (headings) {
      for (const block of headings) {
        const nameMatch = block.match(/###\s+(.+)/);
        if (nameMatch) agents.push({ name: nameMatch[1].trim(), text: block.trim() });
      }
    }
  }

  // Also check for code blocks that look like build prompts
  const codeBlocks = content.match(/```[\s\S]*?```/g);
  if (codeBlocks) {
    for (const block of codeBlocks) {
      const inner = block.replace(/^```\w*\n?/, "").replace(/\n?```$/, "").trim();
      if (inner.length > 100 && /build|agent|workflow/i.test(inner)) {
        agents.push({ name: "Build prompt", text: inner });
      }
    }
  }

  return (
    <div className="mt-3 flex flex-wrap gap-2 items-center">
      <button
        onClick={() => onSendToBuild(content)}
        className="text-[11px] font-medium text-accent hover:text-accent-hover transition-colors"
      >
        → Send full response to Builder
      </button>
      {agents.map((a, i) => (
        <button
          key={i}
          onClick={() => onSendToBuild(a.text)}
          className="text-[11px] text-text-muted hover:text-text-secondary transition-colors"
        >
          → {a.name}
        </button>
      ))}
    </div>
  );
}

function SaveRuleButton({ messageContent }: { messageContent: string }) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState("general");
  const [rule, setRule] = useState("");

  async function handleSave() {
    if (!rule.trim()) return;
    setSaving(true);
    await fetch("/api/rules", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ category, rule: rule.trim(), context: messageContent.slice(0, 500) }) });
    setSaving(false); setSaved(true); setShowForm(false);
  }

  if (saved) return <span className="text-[11px] text-success mt-2 block">Rule saved</span>;
  if (!showForm) return <button onClick={() => setShowForm(true)} className="text-[11px] text-text-muted hover:text-text-secondary mt-2 block transition-colors">Save as rule</button>;

  return (
    <div className="mt-3 p-3 border border-border rounded-[var(--radius-md)] space-y-2">
      <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full bg-surface-900 border border-border rounded-[var(--radius-sm)] px-2 py-1.5 text-[11px] text-text-secondary focus:outline-none">
        <option value="expression">Expression</option><option value="node-wiring">Node Wiring</option><option value="code-node">Code Node</option><option value="bo-function">BO Function</option><option value="import">Import</option><option value="general">General</option>
      </select>
      <textarea value={rule} onChange={(e) => setRule(e.target.value)} placeholder="Concise rule..." rows={2} className="w-full bg-surface-900 border border-border rounded-[var(--radius-sm)] px-2 py-1.5 text-[11px] text-text-primary placeholder-text-faint resize-none focus:outline-none" />
      <div className="flex gap-2">
        <button onClick={handleSave} disabled={saving || !rule.trim()} className="text-[11px] font-medium text-accent hover:text-accent-hover disabled:opacity-30 transition-colors">{saving ? "Saving..." : "Save"}</button>
        <button onClick={() => setShowForm(false)} className="text-[11px] text-text-muted hover:text-text-secondary transition-colors">Cancel</button>
      </div>
    </div>
  );
}

function stripJsonBlock(text: string): string {
  let r = text.replace(/```(?:json)?\s*\n?\{[\s\S]*?\}\s*\n?```/g, "\n*\\[JSON generated — see panel\\]*\n");
  r = r.replace(/\{"Specification"[\s\S]*?"partnerMetadata"[\s\S]*?\}\s*\}/g, "\n*\\[JSON generated — see panel\\]*\n");
  return r.trim();
}
