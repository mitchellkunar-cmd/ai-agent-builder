"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface CommandAction {
  id: string;
  label: string;
  section: string;
  action: () => void;
}

interface CommandPaletteProps {
  actions: CommandAction[];
}

export default function CommandPalette({ actions }: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = query.trim()
    ? actions.filter((a) => a.label.toLowerCase().includes(query.toLowerCase()) || a.section.toLowerCase().includes(query.toLowerCase()))
    : actions;

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
        setQuery("");
        setSelectedIndex(0);
      }
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  useEffect(() => { setSelectedIndex(0); }, [query]);

  const execute = useCallback((action: CommandAction) => {
    action.action();
    setOpen(false);
    setQuery("");
  }, []);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setSelectedIndex((i) => Math.min(i + 1, filtered.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setSelectedIndex((i) => Math.max(i - 1, 0)); }
    if (e.key === "Enter" && filtered[selectedIndex]) { execute(filtered[selectedIndex]); }
  }

  if (!open) return null;

  const sections = [...new Set(filtered.map((a) => a.section))];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh]" onClick={() => setOpen(false)}>
      <div className="fixed inset-0 bg-black/50" />
      <div className="relative w-full max-w-md bg-surface-900 border border-border rounded-[var(--radius-lg)] shadow-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a command..."
          className="w-full px-4 py-3 bg-transparent text-[14px] text-text-primary placeholder-text-faint focus:outline-none border-b border-border-subtle"
        />
        <div className="max-h-64 overflow-auto py-1">
          {filtered.length === 0 && (
            <div className="px-4 py-3 text-[12px] text-text-muted">No results</div>
          )}
          {sections.map((section) => (
            <div key={section}>
              <div className="px-4 pt-2 pb-1 text-[10px] uppercase tracking-widest text-text-faint">{section}</div>
              {filtered
                .filter((a) => a.section === section)
                .map((action) => {
                  const idx = filtered.indexOf(action);
                  return (
                    <button
                      key={action.id}
                      onClick={() => execute(action)}
                      className={`w-full text-left px-4 py-2 text-[13px] transition-colors ${
                        idx === selectedIndex ? "bg-surface-800 text-text-primary" : "text-text-secondary hover:bg-surface-800"
                      }`}
                    >
                      {action.label}
                    </button>
                  );
                })}
            </div>
          ))}
        </div>
        <div className="px-4 py-2 border-t border-border-subtle text-[10px] text-text-faint">
          ↑↓ navigate · Enter select · Esc close
        </div>
      </div>
    </div>
  );
}
