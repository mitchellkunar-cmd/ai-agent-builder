"use client";

import { useState, useEffect, useCallback } from "react";

interface Rule {
  id: string;
  category: string;
  rule: string;
  context: string;
  createdAt: number;
}

export default function RulesManager() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchRules = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/rules");
    if (res.ok) setRules(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => { fetchRules(); }, [fetchRules]);

  async function handleDelete(id: string) {
    await fetch("/api/rules", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    fetchRules();
  }

  const filtered = search.trim()
    ? rules.filter(
        (r) =>
          r.rule.toLowerCase().includes(search.toLowerCase()) ||
          r.category.toLowerCase().includes(search.toLowerCase())
      )
    : rules;

  const categories = [...new Set(filtered.map((r) => r.category))].sort();

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-border-subtle">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-[14px] font-semibold text-text-primary">Learned Rules</div>
            <div className="text-[12px] text-text-muted mt-0.5">Rules saved from Debug sessions. These override default behavior in the Build system prompt.</div>
          </div>
          <span className="text-[12px] text-text-faint">{rules.length} rules</span>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search rules..."
          className="w-full max-w-md px-3 py-2 bg-surface-950 border border-border rounded-[var(--radius-md)] text-[13px] text-text-primary placeholder-text-faint focus:outline-none focus:border-text-muted transition-colors"
        />
      </div>

      <div className="flex-1 overflow-auto px-6 py-4">
        {loading ? (
          <p className="text-[13px] text-text-muted py-8 text-center">Loading...</p>
        ) : filtered.length === 0 ? (
          <p className="text-[13px] text-text-muted py-8 text-center">
            {rules.length === 0 ? "No rules yet. Save rules from the Debug tab." : "No rules match your search."}
          </p>
        ) : (
          <div className="space-y-6 max-w-2xl">
            {categories.map((cat) => (
              <div key={cat}>
                <div className="text-[11px] uppercase tracking-widest text-text-muted mb-2">{cat}</div>
                <div className="space-y-2">
                  {filtered
                    .filter((r) => r.category === cat)
                    .map((rule) => (
                      <div key={rule.id} className="flex items-start justify-between gap-4 py-2 border-b border-border-subtle group">
                        <div className="flex-1">
                          <p className="text-[13px] text-text-secondary leading-relaxed">{rule.rule}</p>
                          <p className="text-[11px] text-text-faint mt-1">
                            {new Date(rule.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                          </p>
                        </div>
                        <button
                          onClick={() => handleDelete(rule.id)}
                          className="text-[11px] text-text-faint hover:text-error opacity-0 group-hover:opacity-100 transition-all shrink-0"
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
