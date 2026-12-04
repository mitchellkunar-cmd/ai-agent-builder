"use client";

import { useMemo } from "react";

interface WorkflowVisualizerProps { json: string; }
interface Node { id: string; code: string; name: string; type: string; outcomes: Record<string, string>; loopBody?: Node[]; }

const TYPE_LABELS: Record<string, string> = {
  START: "start", END: "end", LLM: "llm", CODE: "code", BO_FUNCTION: "bo",
  SWITCH: "switch", CONDITION: "if", RETURN: "return", EMAIL: "email",
  HUMAN: "human", LOOP: "loop", FOR_LOOP: "loop", WHILE_LOOP: "while", RUN_IN_PARALLEL: "parallel",
  SET_VARIABLES: "set", WORKFLOW: "workflow", AGENT: "agent",
};

export default function WorkflowVisualizer({ json }: WorkflowVisualizerProps) {
  const { nodes, edges } = useMemo(() => {
    try {
      const parsed = JSON.parse(json);
      const pipelineNodes = parsed.Specification?.dataPipeline?.pipelineNodes || [];
      const nodeMap = new Map<string, Node>();
      const nodeList: Node[] = [];
      for (const n of pipelineNodes) {
        const node: Node = { id: n.id, code: n.code, name: n.metadata?.name || n.code, type: n.type, outcomes: n.outcomes || {} };
        // Extract loop body nodes for LOOP container nodes
        if (n.type === "LOOP" && n.metadata?.dataPipeline?.pipelineNodes) {
          node.loopBody = n.metadata.dataPipeline.pipelineNodes
            .filter((inner: { type: string }) => inner.type !== "START" && inner.type !== "END")
            .map((inner: { id: string; code: string; type: string; metadata?: { name?: string } }) => ({
              id: inner.id, code: inner.code, name: inner.metadata?.name || inner.code, type: inner.type, outcomes: {},
            }));
        }
        nodeMap.set(n.id, node); nodeList.push(node);
      }
      const edgeList: { from: string; to: string; label: string }[] = [];
      for (const node of nodeList) { for (const [label, targetId] of Object.entries(node.outcomes)) { if (targetId && nodeMap.has(targetId)) edgeList.push({ from: node.id, to: targetId, label: label === "success" ? "" : label }); } }
      const ordered: Node[] = []; const visited = new Set<string>();
      function traverse(id: string) { if (visited.has(id)) return; visited.add(id); const node = nodeMap.get(id); if (!node) return; ordered.push(node); for (const tid of Object.values(node.outcomes)) { if (tid) traverse(tid); } }
      traverse("start");
      for (const node of nodeList) { if (!visited.has(node.id)) ordered.push(node); }
      return { nodes: ordered, edges: edgeList };
    } catch { return { nodes: [], edges: [] }; }
  }, [json]);

  if (nodes.length === 0) return null;

  return (
    <div className="p-4 font-mono text-[11px]">
      {nodes.map((node, i) => {
        const label = TYPE_LABELS[node.type] || node.type.toLowerCase();
        const outgoing = edges.filter((e) => e.from === node.id);
        const isBranching = ["SWITCH", "CONDITION", "RUN_IN_PARALLEL"].includes(node.type);
        const isLoop = node.type === "LOOP";
        const isTerminal = ["START", "END", "RETURN"].includes(node.type);

        return (
          <div key={node.id}>
            <div className={`flex items-baseline gap-2 py-[3px] ${isTerminal ? "text-text-faint" : ""}`}>
              <span className="text-text-faint w-12 shrink-0 text-right">{label}</span>
              <span className={`${isTerminal ? "text-text-faint" : "text-text-secondary"} ${isBranching || isLoop ? "font-medium text-text-primary" : ""}`}>
                {node.name}
              </span>
            </div>
            {isLoop && node.loopBody && node.loopBody.length > 0 && (
              <div className="ml-14 border-l border-border-subtle pl-3 my-1">
                {node.loopBody.map((inner) => {
                  const innerLabel = TYPE_LABELS[inner.type] || inner.type.toLowerCase();
                  return (
                    <div key={inner.id} className="flex items-baseline gap-2 py-[2px]">
                      <span className="text-text-faint w-10 shrink-0 text-right">{innerLabel}</span>
                      <span className="text-text-muted">{inner.name}</span>
                    </div>
                  );
                })}
              </div>
            )}
            {isBranching && outgoing.length > 0 && (
              <div className="ml-14 flex gap-2 py-[2px]">
                {outgoing.filter(e => e.label).map((edge, j) => (
                  <span key={j} className="text-text-faint">
                    [{edge.label}]
                  </span>
                ))}
              </div>
            )}
            {i < nodes.length - 1 && !isBranching && !isLoop && (
              <div className="ml-[52px] text-text-faint py-[1px]">│</div>
            )}
            {i < nodes.length - 1 && isLoop && (
              <div className="ml-[52px] text-text-faint py-[1px]">│</div>
            )}
            {isBranching && <div className="ml-[52px] text-text-faint py-[1px]">├──</div>}
          </div>
        );
      })}
    </div>
  );
}
