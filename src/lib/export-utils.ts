export function generateDesignDoc(json: string): string {
  try {
    const parsed = JSON.parse(json);
    const nodes = parsed.Specification?.dataPipeline?.pipelineNodes || [];
    const bos = parsed.dependencies?.boFunctionNodes || [];
    const vars = parsed.Specification?.dataPipeline?.variables || [];

    let doc = `# ${parsed.Name || "Workflow Agent"}\n\n`;
    doc += `**Code:** ${parsed.WorkflowCode || "UNKNOWN"}\n`;
    doc += `**Family:** ${parsed.Family || ""} / ${parsed.Product || ""}\n`;
    doc += `**Description:** ${parsed.Description || ""}\n\n`;

    // Node flow
    doc += `## Node Flow\n\n`;
    doc += `| # | Type | Name | Code |\n`;
    doc += `|---|------|------|------|\n`;
    nodes.forEach((n: { type: string; metadata?: { name?: string }; code: string }, i: number) => {
      doc += `| ${i + 1} | ${n.type} | ${n.metadata?.name || n.code} | ${n.code} |\n`;
    });

    // BOs
    if (bos.length > 0) {
      doc += `\n## Business Objects\n\n`;
      for (const bo of bos) {
        doc += `### ${bo.Name || bo.ObjectCode}\n`;
        doc += `- **ObjectCode:** ${bo.ObjectCode}\n`;
        doc += `- **Resource:** ${bo.RestResourcePath || ""}\n`;
        doc += `- **Description:** ${bo.Description || ""}\n`;
        const tools = bo.ObjectProperties?.tools || [];
        for (const tool of tools) {
          doc += `- **Function:** ${tool.name} (${tool.operationType})\n`;
          const params = tool.parameterDefinitions || [];
          if (params.length > 0) {
            doc += `- **Parameters:**\n`;
            for (const p of params) {
              doc += `  - ${p.name} (${p.dataType})${p.isToken ? " [query param]" : ""}: ${p.description || ""}\n`;
            }
          }
        }
        doc += `\n`;
      }
    }

    // Variables
    if (vars.length > 0) {
      doc += `## Workflow Variables\n\n`;
      for (const v of vars) {
        doc += `- **${v.name}** (${v.type})\n`;
      }
      doc += `\n`;
    }

    // Post-import checklist
    doc += `## Post-Import Checklist\n\n`;
    doc += `- [ ] Configure LLM provider at Agent Team level\n`;
    if (bos.length > 0) {
      doc += `- [ ] Add fields from specification on each BO:\n`;
      for (const bo of bos) {
        doc += `  - [ ] ${bo.Name || bo.ObjectCode}\n`;
      }
    }
    if (vars.length > 0) {
      doc += `- [ ] Set variable initial values:\n`;
      for (const v of vars) {
        doc += `  - [ ] ${v.name}\n`;
      }
    }
    const hasEmail = nodes.some((n: { type: string }) => n.type === "EMAIL");
    if (hasEmail) doc += `- [ ] Configure email addresses\n`;
    const hasHuman = nodes.some((n: { type: string }) => n.type === "HUMAN");
    if (hasHuman) doc += `- [ ] Configure Human Approval routing\n`;
    doc += `- [ ] Assign security roles\n`;
    doc += `- [ ] Configure triggers (webhook/email/schedule)\n`;
    doc += `- [ ] Publish agent\n`;

    return doc;
  } catch {
    return "# Error\n\nCould not parse workflow JSON.";
  }
}
