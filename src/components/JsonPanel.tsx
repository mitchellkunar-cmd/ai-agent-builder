"use client";

import { useState } from "react";
import WorkflowVisualizer from "./WorkflowVisualizer";
import { validateWorkflowJson, ValidationResult } from "@/lib/validate-workflow";
import { generateDesignDoc } from "@/lib/export-utils";

interface JsonPanelProps { json: string | null; onJsonChange?: (json: string) => void; autoValidation?: ValidationResult | null; }
type View = "visual" | "json" | "validate";

export default function JsonPanel({ json, onJsonChange, autoValidation }: JsonPanelProps) {
  const [copied, setCopied] = useState(false);
  const [view, setView] = useState<View>("visual");
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState("");
  const [editError, setEditError] = useState("");
  const [validation, setValidation] = useState<ValidationResult | null>(null);

  function handleCopy() { if (!json) return; navigator.clipboard.writeText(json); setCopied(true); setTimeout(() => setCopied(false), 1500); }

  function handleDownload() {
    if (!json) return;
    try { const p = JSON.parse(json); const code = p.WorkflowCode || "WORKFLOW"; dl(json, `${code}.json`, "application/json"); } catch { dl(json, "workflow.json", "application/json"); }
  }

  function handleDownloadDesignDoc() {
    if (!json) return;
    const doc = generateDesignDoc(json);
    try { const p = JSON.parse(json); dl(doc, `${p.WorkflowCode || "WORKFLOW"}_design.md`, "text/markdown"); } catch { dl(doc, "workflow_design.md", "text/markdown"); }
  }

  function handleDownloadPackage() {
    if (!json) return;
    // Create a simple concatenated package (real ZIP would need a library)
    const doc = generateDesignDoc(json);
    let code = "WORKFLOW";
    try { code = JSON.parse(json).WorkflowCode || code; } catch { /* */ }

    // Download JSON
    dl(json, `${code}.json`, "application/json");
    // Download design doc
    setTimeout(() => dl(doc, `${code}_design.md`, "text/markdown"), 200);
    // Download post-import guide
    const guide = generatePostImportGuide(json);
    setTimeout(() => dl(guide, `${code}_post_import.md`, "text/markdown"), 400);
  }

  function handleValidate() {
    if (!json) return;
    const result = validateWorkflowJson(json);
    setValidation(result);
    setView("validate");
  }

  return (
    <div className="flex flex-col h-full min-h-0 overflow-hidden">
      <div className="h-10 px-4 border-b border-border-subtle flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          {json && (
            <>
              <button onClick={() => { setView("visual"); setValidation(null); }} className={`text-[11px] transition-colors ${view === "visual" ? "text-text-primary font-medium" : "text-text-muted hover:text-text-secondary"}`}>Visual</button>
              <span className="text-text-faint">·</span>
              <button onClick={() => { setView("json"); setValidation(null); }} className={`text-[11px] transition-colors ${view === "json" ? "text-text-primary font-medium" : "text-text-muted hover:text-text-secondary"}`}>JSON</button>
              <span className="text-text-faint">·</span>
              <button onClick={handleValidate} className={`text-[11px] transition-colors ${view === "validate" ? "text-text-primary font-medium" : "text-text-muted hover:text-text-secondary"}`}>Validate</button>
            </>
          )}
        </div>
        {json && (
          <div className="flex items-center gap-3">
            {view === "json" && !editing && (
              <button onClick={() => { try { setEditValue(JSON.stringify(JSON.parse(json), null, 2)); } catch { setEditValue(json); } setEditing(true); setEditError(""); }} className="text-[11px] text-text-muted hover:text-text-secondary transition-colors">Edit</button>
            )}
            {editing && (
              <>
                <button onClick={() => { try { const p = JSON.parse(editValue); onJsonChange?.(JSON.stringify(p, null, 2)); setEditing(false); setEditError(""); } catch (e) { setEditError(e instanceof Error ? e.message : "Invalid JSON"); } }} className="text-[11px] font-medium text-success transition-colors">Save</button>
                <button onClick={() => { setEditing(false); setEditError(""); }} className="text-[11px] text-text-muted hover:text-text-secondary transition-colors">Cancel</button>
              </>
            )}
            <button onClick={handleCopy} className="text-[11px] text-text-muted hover:text-text-secondary transition-colors">{copied ? "Copied" : "Copy"}</button>
            <div className="relative group">
              <button className="text-[11px] font-medium text-accent hover:text-accent-hover transition-colors">Download ▾</button>
              <div className="absolute right-0 top-full mt-1 bg-surface-900 border border-border rounded-[var(--radius-md)] py-1 w-44 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-20 shadow-md">
                <button onClick={handleDownload} className="w-full text-left px-3 py-1.5 text-[11px] text-text-secondary hover:text-text-primary hover:bg-surface-800 transition-colors">JSON only</button>
                <button onClick={handleDownloadDesignDoc} className="w-full text-left px-3 py-1.5 text-[11px] text-text-secondary hover:text-text-primary hover:bg-surface-800 transition-colors">Design doc (.md)</button>
                <button onClick={() => { if (!json) return; const guide = generatePostImportGuide(json); try { const p = JSON.parse(json); dl(guide, `${p.WorkflowCode || "WORKFLOW"}_post_import.md`, "text/markdown"); } catch { dl(guide, "post_import.md", "text/markdown"); } }} className="w-full text-left px-3 py-1.5 text-[11px] text-text-secondary hover:text-text-primary hover:bg-surface-800 transition-colors">Post-import checklist (.md)</button>
                <button onClick={handleDownloadPackage} className="w-full text-left px-3 py-1.5 text-[11px] text-text-secondary hover:text-text-primary hover:bg-surface-800 transition-colors">Full package (all files)</button>
              </div>
            </div>
          </div>
        )}
      </div>

      {editError && <div className="px-4 py-1.5 text-[11px] text-error border-b border-border-subtle">{editError}</div>}

      <div className="flex-1 overflow-auto">
        {json ? (
          view === "validate" && validation ? (
            <div className="p-4 space-y-4">
              <div className={`text-[14px] font-medium ${validation.valid ? "text-success" : "text-error"}`}>
                {validation.valid ? "✓ Valid" : "✗ Invalid"} — {validation.errors.length} errors, {validation.warnings.length} warnings
              </div>
              {validation.errors.length > 0 && (
                <div>
                  <div className="text-[11px] uppercase tracking-widest text-error mb-2">Errors</div>
                  {validation.errors.map((e, i) => (
                    <div key={i} className="text-[12px] text-text-secondary py-1 border-b border-border-subtle">{e}</div>
                  ))}
                </div>
              )}
              {validation.warnings.length > 0 && (
                <div>
                  <div className="text-[11px] uppercase tracking-widest text-warning mb-2">Warnings</div>
                  {validation.warnings.map((w, i) => (
                    <div key={i} className="text-[12px] text-text-muted py-1 border-b border-border-subtle">{w}</div>
                  ))}
                </div>
              )}
              {validation.valid && validation.warnings.length === 0 && (
                <div className="text-[12px] text-text-muted">All checks passed. Safe to import.</div>
              )}
            </div>
          ) : view === "visual" ? (
            <WorkflowVisualizer json={editing ? editValue : json} />
          ) : editing ? (
            <textarea value={editValue} onChange={(e) => setEditValue(e.target.value)} className="w-full h-full p-4 bg-transparent text-[11px] leading-relaxed font-mono text-text-secondary resize-none focus:outline-none" spellCheck={false} />
          ) : (
            <pre className="p-4 text-[11px] leading-relaxed font-mono"><code dangerouslySetInnerHTML={{ __html: syntaxHighlight(json) }} /></pre>
          )
        ) : (
          <div className="flex items-center justify-center h-full">
            <p className="text-[13px] text-text-muted">No workflow generated yet.</p>
          </div>
        )}
      </div>

      {json && (
        <div className="px-4 py-1.5 border-t border-border-subtle text-[11px] text-text-faint flex items-center justify-between">
          <span>{(() => { try { const p = JSON.parse(json); return `${p.Specification?.dataPipeline?.pipelineNodes?.length || 0} nodes · ${p.dependencies?.boFunctionNodes?.length || 0} BOs`; } catch { return ""; } })()}</span>
          {(autoValidation || validation) && (() => {
            const v = autoValidation || validation;
            if (!v) return null;
            return (
              <button onClick={() => { setValidation(v); setView("validate"); }} className={`flex items-center gap-1.5 ${v.valid ? "text-success" : "text-error"} hover:opacity-80 transition-opacity`}>
                <span className={`w-1.5 h-1.5 rounded-full ${v.valid ? "bg-success" : "bg-error"}`} />
                <span>{v.valid ? "Valid" : `${v.errors.length} error${v.errors.length !== 1 ? "s" : ""}`}</span>
                {v.warnings.length > 0 && <span className="text-warning">{v.warnings.length} warn</span>}
              </button>
            );
          })()}
        </div>
      )}
    </div>
  );
}

function dl(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function generatePostImportGuide(json: string): string {
  try {
    const p = JSON.parse(json);
    let guide = `# Post-Import Guide: ${p.Name || "Workflow"}\n\n`;
    guide += `## Steps to Complete After Importing ${p.WorkflowCode || ""}.json\n\n`;
    guide += `### 1. Configure LLM Provider\n- Navigate to Agent Team > LLM tab\n- Select your LLM provider\n\n`;
    guide += `### 2. Add Fields from Specification\n`;
    const bos = p.dependencies?.boFunctionNodes || [];
    for (const bo of bos) { guide += `- Open BO "${bo.Name || bo.ObjectCode}" > Click "Add from Specification" > Select required fields\n`; }
    const vars = p.Specification?.dataPipeline?.variables || [];
    if (vars.length > 0) { guide += `\n### 3. Set Variable Values\n`; for (const v of vars) { guide += `- ${v.name} (${v.type}): Set initial value\n`; } }
    guide += `\n### 4. Configure Triggers\n- Set up webhook, email, or schedule trigger as needed\n`;
    guide += `\n### 5. Assign Security Roles\n- Navigate to Security tab and assign appropriate roles\n`;
    guide += `\n### 6. Publish\n- Review all settings and publish the agent\n`;
    return guide;
  } catch { return "# Post-Import Guide\n\nError parsing JSON."; }
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function syntaxHighlight(s: string): string {
  try {
    // Escape first — output is injected via dangerouslySetInnerHTML, and string
    // values can legitimately contain <, >, & (e.g. <oraInsight> in prompts).
    return escapeHtml(JSON.stringify(JSON.parse(s), null, 2)).replace(
      /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
      (m) => { let c = "json-number"; if (/^"/.test(m)) c = /:$/.test(m) ? "json-key" : "json-string"; else if (/true|false/.test(m)) c = "json-bool"; else if (/null/.test(m)) c = "json-null"; return `<span class="${c}">${m}</span>`; }
    );
  } catch { return escapeHtml(s); }
}
