"use client";

import { useState, useEffect, useCallback } from "react";

interface BuildRecord {
  id: string;
  sessionId: string;
  workflowCode: string;
  workflowName: string;
  description: string;
  nodeCount: number;
  boCount: number;
  json: string;
  createdAt: number;
}

interface HistoryPanelProps {
  sessionId: string;
  onLoadBuild: (json: string) => void;
}

export default function HistoryPanel({ sessionId, onLoadBuild }: HistoryPanelProps) {
  const [query, setQuery] = useState("");
  const [builds, setBuilds] = useState<BuildRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<[string, string] | null>(null);

  const fetchBuilds = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/builds?sessionId=${sessionId}`);
    if (res.ok) setBuilds(await res.json());
    setLoading(false);
  }, [sessionId]);

  useEffect(() => { fetchBuilds(); }, [fetchBuilds]);

  // Clear a stale comparison selection (e.g. after a build was deleted) without
  // calling setState during render.
  useEffect(() => {
    if (compareIds && !(builds.find((b) => b.id === compareIds[0]) && builds.find((b) => b.id === compareIds[1]))) {
      setCompareIds(null);
    }
  }, [compareIds, builds]);

  async function handleDelete(id: string) {
    await fetch("/api/builds", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId, buildId: id }) });
    fetchBuilds();
  }

  async function handleFork(build: BuildRecord) {
    // Save a copy with "_FORK" appended to the workflow code
    try {
      const parsed = JSON.parse(build.json);
      parsed.WorkflowCode = (parsed.WorkflowCode || "WORKFLOW") + "_FORK";
      parsed.Name = (parsed.Name || "Workflow") + " (Fork)";
      const forkedJson = JSON.stringify(parsed, null, 2);
      await fetch("/api/builds", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId, json: forkedJson }) });
      fetchBuilds();
      onLoadBuild(forkedJson);
    } catch { /* */ }
  }

  const filtered = query.trim()
    ? builds.filter((b) => b.workflowCode.toLowerCase().includes(query.toLowerCase()) || b.workflowName.toLowerCase().includes(query.toLowerCase()) || b.description.toLowerCase().includes(query.toLowerCase()))
    : builds;

  // Group by workflowCode for version history
  const grouped: Record<string, BuildRecord[]> = {};
  for (const b of filtered) {
    const base = b.workflowCode.replace(/_FORK$/, "");
    if (!grouped[base]) grouped[base] = [];
    grouped[base].push(b);
  }

  function formatDate(ts: number): string {
    return new Date(ts).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  }

  function dl(content: string, filename: string) {
    const blob = new Blob([content], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }

  if (compareIds) {
    const a = builds.find((b) => b.id === compareIds[0]);
    const b = builds.find((b) => b.id === compareIds[1]);
    if (a && b) return <CompareView buildA={a} buildB={b} onClose={() => setCompareIds(null)} />;
    // Stale selection — the effect above will reset compareIds; render nothing this pass.
    return null;
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-border-subtle">
        <div className="flex items-center justify-between mb-3">
          <div className="text-[14px] font-semibold text-text-primary">Build History</div>
          <span className="text-[12px] text-text-faint">{builds.length} builds</span>
        </div>
        <div className="flex gap-2">
          <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search..."
            className="flex-1 max-w-md px-3 py-2 bg-surface-950 border border-border rounded-[var(--radius-md)] text-[13px] text-text-primary placeholder-text-faint focus:outline-none focus:border-text-muted transition-colors" />
          {builds.length >= 2 && (
            <CompareSelector builds={builds} onCompare={(a, b) => setCompareIds([a, b])} />
          )}
        </div>
      </div>

      <div className="flex-1 overflow-auto px-6 py-4">
        {loading ? (
          <p className="text-[13px] text-text-muted py-8 text-center">Loading...</p>
        ) : Object.keys(grouped).length === 0 ? (
          <p className="text-[13px] text-text-muted py-8 text-center">{builds.length === 0 ? "No builds yet." : "No results."}</p>
        ) : (
          <div className="space-y-6 max-w-2xl">
            {Object.entries(grouped).map(([code, versions]) => (
              <div key={code}>
                {versions.length > 1 && (
                  <div className="text-[11px] text-text-faint mb-1">{code} · {versions.length} versions</div>
                )}
                <div className="space-y-1">
                  {versions.map((build, vi) => (
                    <div key={build.id} className="group">
                      <button
                        onClick={() => setExpandedId(expandedId === build.id ? null : build.id)}
                        className="w-full text-left py-2.5 flex items-center justify-between hover:bg-surface-900/50 -mx-2 px-2 rounded-[var(--radius-md)] transition-colors"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[13px] font-medium text-text-primary">{build.workflowName}</span>
                            {versions.length > 1 && <span className="text-[10px] text-text-faint">v{versions.length - vi}</span>}
                          </div>
                          <div className="text-[11px] text-text-muted mt-0.5">
                            <span className="font-mono">{build.workflowCode}</span>
                            <span className="mx-2">·</span>
                            {build.nodeCount} nodes · {build.boCount} BOs · {formatDate(build.createdAt)}
                          </div>
                        </div>
                        <span className="text-[11px] text-text-faint">{expandedId === build.id ? "−" : "+"}</span>
                      </button>

                      {expandedId === build.id && (
                        <div className="pl-2 pb-2 ml-2 border-l border-border-subtle">
                          <p className="text-[12px] text-text-muted mb-3 leading-relaxed">{build.description}</p>
                          <div className="flex gap-3">
                            <button onClick={() => onLoadBuild(build.json)} className="text-[11px] font-medium text-accent hover:text-accent-hover transition-colors">Load</button>
                            <button onClick={() => handleFork(build)} className="text-[11px] text-text-secondary hover:text-text-primary transition-colors">Fork</button>
                            <button onClick={() => dl(build.json, `${build.workflowCode}.json`)} className="text-[11px] text-text-secondary hover:text-text-primary transition-colors">Download</button>
                            <button onClick={() => navigator.clipboard.writeText(build.json)} className="text-[11px] text-text-secondary hover:text-text-primary transition-colors">Copy</button>
                            <button onClick={() => handleDelete(build.id)} className="text-[11px] text-text-faint hover:text-error transition-colors opacity-0 group-hover:opacity-100">Delete</button>
                          </div>
                        </div>
                      )}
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

function CompareSelector({ builds, onCompare }: { builds: BuildRecord[]; onCompare: (a: string, b: string) => void }) {
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [open, setOpen] = useState(false);

  if (!open) return <button onClick={() => setOpen(true)} className="text-[11px] text-text-muted hover:text-text-secondary transition-colors">Compare</button>;

  return (
    <div className="flex items-center gap-2">
      <select value={a} onChange={(e) => setA(e.target.value)} className="bg-surface-950 border border-border rounded-[var(--radius-sm)] px-2 py-1 text-[11px] text-text-secondary">
        <option value="">Build A</option>
        {builds.map((b) => <option key={b.id} value={b.id}>{b.workflowName}</option>)}
      </select>
      <span className="text-[11px] text-text-faint">vs</span>
      <select value={b} onChange={(e) => setB(e.target.value)} className="bg-surface-950 border border-border rounded-[var(--radius-sm)] px-2 py-1 text-[11px] text-text-secondary">
        <option value="">Build B</option>
        {builds.map((b) => <option key={b.id} value={b.id}>{b.workflowName}</option>)}
      </select>
      <button onClick={() => { if (a && b && a !== b) onCompare(a, b); }} disabled={!a || !b || a === b} className="text-[11px] font-medium text-accent disabled:opacity-30 transition-colors">Go</button>
      <button onClick={() => setOpen(false)} className="text-[11px] text-text-faint">×</button>
    </div>
  );
}

function CompareView({ buildA, buildB, onClose }: { buildA: BuildRecord; buildB: BuildRecord; onClose: () => void }) {
  type NodeInfo = { code: string; type: string; name: string };
  let nodesA: NodeInfo[] = [];
  let nodesB: NodeInfo[] = [];
  try {
    nodesA = (JSON.parse(buildA.json).Specification?.dataPipeline?.pipelineNodes || []).map((n: { code: string; type: string; metadata?: { name?: string } }) => ({ code: n.code, type: n.type, name: n.metadata?.name || n.code }));
    nodesB = (JSON.parse(buildB.json).Specification?.dataPipeline?.pipelineNodes || []).map((n: { code: string; type: string; metadata?: { name?: string } }) => ({ code: n.code, type: n.type, name: n.metadata?.name || n.code }));
  } catch { /* */ }

  const codesA = new Set(nodesA.map((n) => n.code));
  const codesB = new Set(nodesB.map((n) => n.code));
  const added = nodesB.filter((n) => !codesA.has(n.code));
  const removed = nodesA.filter((n) => !codesB.has(n.code));
  const shared = nodesA.filter((n) => codesB.has(n.code));

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-border-subtle flex items-center justify-between">
        <div className="text-[14px] font-semibold text-text-primary">Compare</div>
        <button onClick={onClose} className="text-[12px] text-text-muted hover:text-text-primary transition-colors">← Back</button>
      </div>
      <div className="flex-1 overflow-auto px-6 py-4 max-w-2xl">
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="p-3 border border-border-subtle rounded-[var(--radius-md)]">
            <div className="text-[11px] text-text-faint mb-1">A</div>
            <div className="text-[13px] font-medium text-text-primary">{buildA.workflowName}</div>
            <div className="text-[11px] text-text-muted">{buildA.nodeCount} nodes · {buildA.boCount} BOs</div>
          </div>
          <div className="p-3 border border-border-subtle rounded-[var(--radius-md)]">
            <div className="text-[11px] text-text-faint mb-1">B</div>
            <div className="text-[13px] font-medium text-text-primary">{buildB.workflowName}</div>
            <div className="text-[11px] text-text-muted">{buildB.nodeCount} nodes · {buildB.boCount} BOs</div>
          </div>
        </div>
        {added.length > 0 && (
          <div className="mb-4">
            <div className="text-[11px] font-medium text-success mb-2">+ Added ({added.length})</div>
            {added.map((n) => <div key={n.code} className="text-[12px] text-text-secondary py-1"><span className="font-mono text-text-faint mr-2">{n.type}</span>{n.name}</div>)}
          </div>
        )}
        {removed.length > 0 && (
          <div className="mb-4">
            <div className="text-[11px] font-medium text-error mb-2">− Removed ({removed.length})</div>
            {removed.map((n) => <div key={n.code} className="text-[12px] text-text-secondary py-1"><span className="font-mono text-text-faint mr-2">{n.type}</span>{n.name}</div>)}
          </div>
        )}
        {shared.length > 0 && (
          <div>
            <div className="text-[11px] font-medium text-text-muted mb-2">Shared ({shared.length})</div>
            {shared.map((n) => <div key={n.code} className="text-[12px] text-text-muted py-1"><span className="font-mono text-text-faint mr-2">{n.type}</span>{n.name}</div>)}
          </div>
        )}
        {added.length === 0 && removed.length === 0 && <p className="text-[13px] text-text-muted py-4">Same node structure.</p>}
      </div>
    </div>
  );
}
