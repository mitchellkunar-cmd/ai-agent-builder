export interface AgentContext {
  name: string;
  description: string;
  workflowCode: string;
  nodeCount: number;
  boCount: number;
  json: string;
  status: "ideating" | "building" | "testing" | "done";
  ideaPrompt?: string;
}

export function parseAgentFromJson(json: string): Partial<AgentContext> | null {
  try {
    const parsed = JSON.parse(json);
    return {
      name: parsed.Name || "Unnamed",
      description: parsed.Description || "",
      workflowCode: parsed.WorkflowCode || "UNKNOWN",
      nodeCount: parsed.Specification?.dataPipeline?.pipelineNodes?.length || 0,
      boCount: parsed.dependencies?.boFunctionNodes?.length || 0,
      json,
    };
  } catch {
    return null;
  }
}

export function buildContextSummary(agent: AgentContext | null): string {
  if (!agent) return "No agent selected.";
  return `Current Agent: ${agent.name} (${agent.workflowCode})
Status: ${agent.status}
${agent.nodeCount} nodes, ${agent.boCount} BOs
Description: ${agent.description}`;
}
