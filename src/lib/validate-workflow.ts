export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export function validateWorkflowJson(json: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  let parsed;
  try {
    parsed = JSON.parse(json);
  } catch {
    return { valid: false, errors: ["Invalid JSON"], warnings: [] };
  }

  const nodes = parsed?.Specification?.dataPipeline?.pipelineNodes || [];
  const boDeps = parsed?.dependencies?.boFunctionNodes || [];

  if (!Array.isArray(nodes)) { errors.push("Specification.dataPipeline.pipelineNodes is not an array"); return { valid: false, errors, warnings }; }
  if (nodes.length === 0) { errors.push("No pipeline nodes found"); return { valid: false, errors, warnings }; }

  const nodeMap = new Map<string, { code: string; type: string; outcomes: Record<string, string>; id: string }>();
  const nodeCodes = new Set<string>();

  for (const n of nodes) {
    nodeMap.set(n.id, n);
    if (!n.code) errors.push(`Node "${n.id}" missing code`);
    if (nodeCodes.has(n.code)) errors.push(`Duplicate node code: ${n.code}`);
    nodeCodes.add(n.code);
  }

  // Check START and END exist
  if (!nodeMap.has("start")) errors.push("Missing START node (id must be 'start')");
  if (!nodeMap.has("end")) errors.push("Missing END node (id must be 'end')");

  // Check all outcome targets exist
  for (const n of nodes) {
    for (const [label, targetId] of Object.entries(n.outcomes || {})) {
      if (targetId && !nodeMap.has(targetId as string)) {
        errors.push(`Node "${n.code}" outcome "${label}" points to non-existent node ID: ${targetId}`);
      }
      if (n.type === "SWITCH" && !targetId) {
        errors.push(`Switch node "${n.code}" case "${label}" has no target node`);
      }
    }
  }

  // Check outcome targets inside LOOP bodies (recursively). Body references resolve against the
  // body's own nodes plus the inner START/END ids start_<loopId> and end_<loopId>.
  function checkLoopBodies(levelNodes: { id: string; code: string; type: string; outcomes?: Record<string, string>; metadata?: { dataPipeline?: { pipelineNodes?: unknown } } }[]) {
    for (const loop of levelNodes) {
      const body = loop.type === "LOOP" ? loop.metadata?.dataPipeline?.pipelineNodes : undefined;
      if (!Array.isArray(body)) continue;
      const bodyIds = new Set<string>([`start_${loop.id}`, `end_${loop.id}`, ...body.map((bn: { id: string }) => bn.id)]);
      for (const bn of body) {
        for (const [label, targetId] of Object.entries(bn.outcomes || {})) {
          if (targetId && !bodyIds.has(targetId as string)) {
            errors.push(`Node "${bn.code}" in loop "${loop.code}" outcome "${label}" points to non-existent node ID: ${targetId}`);
          }
        }
      }
      checkLoopBodies(body);
    }
  }
  checkLoopBodies(nodes);

  // Check convergenceTargetId on Switch/Condition/Return
  for (const n of nodes) {
    if (["SWITCH", "CONDITION", "RETURN"].includes(n.type) && !n.convergenceTargetId) {
      errors.push(`Node "${n.code}" (${n.type}) missing convergenceTargetId`);
    }
  }

  // Check no two Returns under same Switch
  for (const n of nodes) {
    if (n.type === "SWITCH") {
      const returnBranches = Object.entries(n.outcomes || {}).filter(([, targetId]) => {
        // Walk the branch to see if it ends in RETURN
        let current = targetId as string;
        const visited = new Set<string>();
        while (current && !visited.has(current)) {
          visited.add(current);
          const node = nodeMap.get(current);
          if (!node) break;
          if (node.type === "RETURN") return true;
          if (node.type === "END") break;
          const next = node.outcomes?.success;
          if (!next) break;
          current = next;
        }
        return false;
      });
      if (returnBranches.length > 1) {
        errors.push(`Switch "${n.code}" has ${returnBranches.length} branches ending in RETURN (max 1 allowed). Branches: ${returnBranches.map(([l]) => l).join(", ")}`);
      }
    }
  }

  // Check BO_FUNCTION nodes have matching dependencies
  for (const n of nodes) {
    if (n.type === "BO_FUNCTION") {
      const boCode = n.metadata?.businessObjectCode;
      if (!boCode) { errors.push(`BO node "${n.code}" missing metadata.businessObjectCode`); continue; }
      const match = boDeps.find((d: { ObjectCode: string }) => d.ObjectCode === boCode);
      if (!match) errors.push(`BO node "${n.code}" references ObjectCode "${boCode}" not found in dependencies`);
    }
  }

  // Check CODE nodes have empty inputs and sourceCode
  for (const n of nodes) {
    if (n.type === "CODE") {
      if (n.inputs && n.inputs.length > 0) warnings.push(`Code node "${n.code}" has inputs (should be empty [])`);
      if (!n.metadata?.sourceCode) errors.push(`Code node "${n.code}" missing metadata.sourceCode`);
    }
  }

  // Check EMAIL nodes have 5 inputs
  for (const n of nodes) {
    if (n.type === "EMAIL") {
      if (!n.inputs || n.inputs.length !== 5) warnings.push(`Email node "${n.code}" should have exactly 5 inputs (has ${n.inputs?.length || 0})`);
    }
  }

  // Check HUMAN nodes input has no id field
  for (const n of nodes) {
    if (n.type === "HUMAN") {
      if (n.inputs?.[0]?.id) errors.push(`Human node "${n.code}" input should NOT have an "id" field`);
    }
  }

  // Check humanApprovalFlag
  const hasHuman = nodes.some((n: { type: string }) => n.type === "HUMAN");
  if (hasHuman && !parsed.Specification?.humanApprovalFlag) {
    warnings.push("Workflow has HUMAN nodes but humanApprovalFlag is not true");
  }

  // Check for orphaned nodes (not reachable from START)
  const reachable = new Set<string>();
  function walk(id: string) {
    if (reachable.has(id)) return;
    reachable.add(id);
    const node = nodeMap.get(id);
    if (!node) return;
    for (const targetId of Object.values(node.outcomes || {})) {
      if (targetId) walk(targetId as string);
    }
  }
  walk("start");
  for (const n of nodes) {
    if (!reachable.has(n.id) && n.id !== "end") {
      warnings.push(`Node "${n.code}" is not reachable from START (orphaned)`);
    }
  }

  // Check CONDITION nodes have correct input name and outcome keys
  for (const n of nodes) {
    if (n.type === "CONDITION") {
      if (n.inputs?.[0]?.name === "caseExpression") {
        errors.push(`Condition node "${n.code}" uses input name "caseExpression" (should be "condition") — this is SWITCH syntax and will cause empty canvas on import`);
      }
      const keys = Object.keys(n.outcomes || {});
      if (keys.length > 0 && (!n.outcomes["true"] || !n.outcomes["false"])) {
        errors.push(`Condition node "${n.code}" has outcomes [${keys.join(", ")}] (must be exactly "true" and "false") — this is SWITCH syntax and will cause empty canvas on import`);
      }
    }
  }

  // Check SWITCH nodes don't use "condition" input or "true"/"false" outcomes
  for (const n of nodes) {
    if (n.type === "SWITCH") {
      if (n.inputs?.[0]?.name === "condition") {
        warnings.push(`Switch node "${n.code}" uses input name "condition" (should be "caseExpression")`);
      }
      const keys = Object.keys(n.outcomes || {});
      if (keys.includes("true") && keys.includes("false") && keys.length === 2) {
        warnings.push(`Switch node "${n.code}" has "true"/"false" outcomes — consider using CONDITION type instead`);
      }
    }
  }

  // Check LOOP nodes have correct container structure
  for (const n of nodes) {
    if (n.type === "LOOP") {
      if (!n.outcomes?.success) {
        errors.push(`Loop node "${n.code}" missing "success" outcome (should point to node after loop)`);
      }
      if (!n.inputs?.[0] || n.inputs[0].name !== "collection") {
        warnings.push(`Loop node "${n.code}" input should be named "collection" (has "${n.inputs?.[0]?.name || "none"}")`);
      }
      if (!n.metadata?.dataPipeline?.pipelineNodes) {
        errors.push(`Loop node "${n.code}" missing nested sub-pipeline in metadata.dataPipeline.pipelineNodes — LOOP is a container node`);
      } else {
        const innerNodes = n.metadata.dataPipeline.pipelineNodes;
        const hasInnerStart = innerNodes.some((inn: { id: string }) => inn.id === `start_${n.id}`);
        const hasInnerEnd = innerNodes.some((inn: { id: string }) => inn.id === `end_${n.id}`);
        if (!hasInnerStart) errors.push(`Loop node "${n.code}" missing inner START node (id should be "start_${n.id}")`);
        if (!hasInnerEnd) errors.push(`Loop node "${n.code}" missing inner END node (id should be "end_${n.id}")`);
      }
      if (!n.metadata?.loopType) {
        warnings.push(`Loop node "${n.code}" missing metadata.loopType (should be "SEQUENTIAL" or "PARALLEL")`);
      }
    }
    // Flag old FOR_LOOP type as error
    if (n.type === "FOR_LOOP") {
      errors.push(`Node "${n.code}" uses type "FOR_LOOP" which is invalid — use "LOOP" (container node with nested sub-pipeline)`);
    }
  }

  // Check RUN_IN_PARALLEL nodes have convergenceTargetId and branch outcomes
  for (const n of nodes) {
    if (n.type === "RUN_IN_PARALLEL") {
      if (!n.convergenceTargetId) {
        errors.push(`Parallel node "${n.code}" missing convergenceTargetId`);
      }
      const outcomeKeys = Object.keys(n.outcomes || {});
      const branchKeys = outcomeKeys.filter(k => k !== "success");
      if (branchKeys.length < 2) {
        warnings.push(`Parallel node "${n.code}" has fewer than 2 branches (${branchKeys.length})`);
      }
      if (!n.outcomes?.success) {
        errors.push(`Parallel node "${n.code}" missing "success" outcome (merge point after all branches)`);
      }
    }
  }

  // Check node codes are UPPER_SNAKE_CASE
  for (const n of nodes) {
    if (typeof n.code === "string" && n.code !== "START" && n.code !== "END" && n.code !== n.code.toUpperCase()) {
      warnings.push(`Node code "${n.code}" is not UPPER_SNAKE_CASE`);
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}
