// Auto-fixer that corrects common generation errors before saving
export function fixWorkflowJson(json: string): string {
  try {
    const parsed = JSON.parse(json);
    const nodes = parsed.Specification?.dataPipeline?.pipelineNodes;
    if (!nodes || !Array.isArray(nodes)) return json;

    const CODE_OUTPUT_SPEC = '{"$schema":"http://json-schema.org/draft-04/schema#","type":"object","properties":{"result":{"type":"object"},"timeout":{"type":"boolean"},"error":{"type":"string"}},"required":["output","timeout","error"]}';

    function toUpperSnake(s: string): string {
      return (s || "UNKNOWN").replace(/[^a-zA-Z0-9\s]/g, "").trim().replace(/\s+/g, "_").toUpperCase();
    }

    for (const n of nodes) {
      // Fix missing code field
      if (!n.code) {
        if (n.id === "start") n.code = "START";
        else if (n.id === "end") n.code = "END";
        else n.code = toUpperSnake(n.label || n.metadata?.name || "");
      }

      // Fix missing metadata.name
      if (!n.metadata) n.metadata = {};
      if (!n.metadata.name && n.label) n.metadata.name = n.label;
      if (n.id === "start") { n.metadata.description = "Start of data pipeline"; n.metadata.name = "Start"; }
      if (n.id === "end") { n.metadata.description = "End of data pipeline"; n.metadata.name = "End"; }

      // Fix outcomes: array → object
      if (Array.isArray(n.outcomes)) {
        const obj: Record<string, string> = {};
        for (const o of n.outcomes) {
          const key = (o.label === "onSuccess" || o.label === "success") ? "success" : o.label;
          obj[key] = o.targetId;
        }
        n.outcomes = obj;
      }

      // Fix CODE nodes
      if (n.type === "CODE") {
        n.inputs = [];
        if (!n.outputSpecification || n.outputSpecification === " " || n.outputSpecification === "{}") {
          n.outputSpecification = CODE_OUTPUT_SPEC;
        }
        if (!n.metadata.returnType) n.metadata.returnType = "object";
        // Fix function main() pattern
        if (n.metadata.sourceCode?.includes("function main")) {
          const bodyMatch = n.metadata.sourceCode.match(/function\s+main\s*\([^)]*\)\s*\{([\s\S]*)\}/);
          if (bodyMatch) {
            let body = bodyMatch[1].trim();
            body = body.replace(/input\.pipelineData\[['"]([^'"]+)['"]\]/g, (_: string, id: string) => {
              const ref = nodes.find((nd: { id: string }) => nd.id === id);
              // Use the node's actual code; a node later in the array may not have had its missing
              // code derived yet, so derive it the same way the missing-code fix above does.
              const refCode = ref ? (ref.code || toUpperSnake(ref.label || ref.metadata?.name || "")) : "UNKNOWN";
              return `$context.$nodes.${refCode}.$output`;
            });
            body = body.replace(/\n/g, " ").replace(/\s+/g, " ").trim();
            n.metadata.sourceCode = body;
          }
        }
      }

      // Fix BO_FUNCTION
      if (n.type === "BO_FUNCTION") {
        n.outputSpecification = "{}";
      }

      // Fix CONDITION nodes with wrong input name or outcome keys
      if (n.type === "CONDITION") {
        // Fix input name: must be "condition", not "caseExpression"
        if (n.inputs?.[0]?.name === "caseExpression") {
          n.inputs[0].name = "condition";
        }
        // Fix outcome keys: must be "true"/"false", not custom labels
        const outcomeKeys = Object.keys(n.outcomes || {});
        if (outcomeKeys.length === 2 && !n.outcomes["true"] && !n.outcomes["false"]) {
          const [key1, key2] = outcomeKeys;
          const newOutcomes: Record<string, string> = { "true": n.outcomes[key1], "false": n.outcomes[key2] };
          n.outcomes = newOutcomes;
        }
      }

      // Fix SWITCH/CONDITION/RETURN missing convergenceTargetId
      if (["SWITCH", "CONDITION", "RETURN"].includes(n.type) && !n.convergenceTargetId) {
        n.convergenceTargetId = "end";
      }

      // Fix RETURN empty outcomes
      if (n.type === "RETURN") {
        n.outcomes = {};
      }

      // Fix HUMAN node input id removal
      if (n.type === "HUMAN" && n.inputs?.[0]?.id) {
        delete n.inputs[0].id;
      }

      // Fix EMAIL metadata.type
      if (n.type === "EMAIL" && !n.metadata.type) {
        n.metadata.type = "GENERIC";
      }

      // Remove non-standard fields
      delete n.label;
    }

    // Fix humanApprovalFlag
    const hasHuman = nodes.some((n: { type: string }) => n.type === "HUMAN");
    parsed.Specification.humanApprovalFlag = hasHuman;

    return JSON.stringify(parsed, null, 2);
  } catch {
    return json; // Return unfixed if parsing fails
  }
}
