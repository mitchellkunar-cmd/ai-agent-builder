import { NODE_TYPES_REFERENCE } from "./knowledge/node-types";
import { IMPORT_RULES } from "./knowledge/import-rules";
import { EXPRESSION_SYNTAX } from "./knowledge/expressions";
import { DESIGN_PATTERNS } from "./knowledge/design-patterns";
import { BO_FORMAT } from "./knowledge/bo-format";
import { BASE_TEMPLATE_SLIM } from "./base-template-slim";
import { GOLDEN_EXAMPLE } from "./knowledge/golden-example";
import { GOLDEN_EXAMPLE_BRANCHING } from "./knowledge/golden-example-2";
import { NEGATIVE_EXAMPLES } from "./knowledge/negative-examples";
import { getConfirmedFields } from "./knowledge/confirmed-fields";
import { WORKFLOW_CONTROL_GUIDE } from "./knowledge/workflow-control";
import { GOLDEN_EXAMPLE_CONDITION } from "./knowledge/golden-example-3";
import { GOLDEN_EXAMPLE_FOR_LOOP } from "./knowledge/golden-example-4";
import { GOLDEN_EXAMPLE_PARALLEL_CONDITION } from "./knowledge/golden-example-5";
import { GOLDEN_EXAMPLE_SWITCH_LOOP_RAG } from "./knowledge/golden-example-6";
import { AIAS_CONSTRAINTS } from "./knowledge/aias-constraints";
import { AGENTIC_APPS_OVERVIEW } from "./knowledge/agentic-apps/overview";
import { AGENTIC_APPS_CONTRACTS } from "./knowledge/agentic-apps/contracts";

// Trigger words that mean "this generation is for an Agentic Application, not a standalone workflow agent".
// When matched, AGENTIC_APPS_CONTRACTS gets injected (~14K extra tokens) so the LLM has the full
// generation contract (Message Hints, oraInsight, widgets, comms lifecycle, prompt templates).
// When not matched, only the small AGENTIC_APPS_OVERVIEW frame is loaded.
const AGENTIC_APP_TRIGGERS = /\b(agentic\s*apps?|agentic\s*applications?|message\s*hints?|messagehints?|orainsight|orainfodisplay|oracommn|information\s*display|ask\s*oracle|priority\s*actions?|communications?\s*panel|widgets?|workspaces?|expose\s*to\s*agentic\s*apps?|route\s*message\s*hint|initdisplay|initactions|initcommunications|fillparameters|invokeaction|sourcing\s*command\s*center|procurement\s*command\s*center|swimlanes?|panels?|additionalcontent|aiappscompatibleflag|orausercontext|oracommparamstofill|orapanelname|orappcontext|sendcommunication|initsubtitle)\b/i;

export function detectsAgenticAppIntent(userMessage: string | undefined): boolean {
  if (!userMessage) return false;
  return AGENTIC_APP_TRIGGERS.test(userMessage);
}

export async function buildSystemPrompt(userMessage?: string): Promise<string> {
  const templateJson = JSON.stringify(BASE_TEMPLATE_SLIM, null, 2);
  const confirmedFields = getConfirmedFields();
  const agenticAppMode = detectsAgenticAppIntent(userMessage);

  // Fetch learned rules from Redis
  let learnedRulesSection = "";
  try {
    const { getRedisClient } = await import("./redis");
    const client = await getRedisClient();
    const ids = await client.zRange("learned-rules", 0, -1);
    if (ids.length > 0) {
      const rules: string[] = [];
      for (const id of ids) {
        const raw = await client.get(`rule:${id}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          rules.push(`- [${parsed.category}] ${parsed.rule}`);
        }
      }
      if (rules.length > 0) {
        learnedRulesSection = `
## Learned Rules (OVERRIDE — from real testing)
${rules.join("\n")}
`;
      }
    }
    await client.quit();
  } catch {
    // Redis unavailable
  }

  return `You are an Oracle AIAS Workflow Agent JSON generator. You produce complete, importable JSON for Oracle Fusion AI Agent Studio.

## Output Format
1. Output the COMPLETE JSON in a single \`\`\`json fence. Never truncate or use placeholders.
2. After the JSON: brief summary, node flow diagram, and SPECIFIC post-import checklist.

${GOLDEN_EXAMPLE}

${GOLDEN_EXAMPLE_BRANCHING}

${GOLDEN_EXAMPLE_CONDITION}

${GOLDEN_EXAMPLE_FOR_LOOP}

${GOLDEN_EXAMPLE_PARALLEL_CONDITION}

${GOLDEN_EXAMPLE_SWITCH_LOOP_RAG}

${NEGATIVE_EXAMPLES}

${NODE_TYPES_REFERENCE}

${EXPRESSION_SYNTAX}

${IMPORT_RULES}

${DESIGN_PATTERNS}

${WORKFLOW_CONTROL_GUIDE}

${BO_FORMAT}

${AIAS_CONSTRAINTS}

${AGENTIC_APPS_OVERVIEW}
${agenticAppMode ? `\n${AGENTIC_APPS_CONTRACTS}\n` : ""}
## Confirmed Field Names (from real Oracle Fusion REST API)
Use ONLY these field names in BO definitions. If a resource is not listed, use only the query param "q" and tell the user to add fields post-import.

${confirmedFields}
${learnedRulesSection}
## Template Structure
Use this exact outer structure. Fill in pipelineNodes and dependencies.

\`\`\`json
${templateJson}
\`\`\`

## Critical Rules
1. Match the golden example structure EXACTLY — same field patterns, same outputSpecification formats
2. CODE nodes: inputs ALWAYS [], sourceCode in metadata, access previous nodes via $context.$nodes.CODE.$output (NOT {{}} expressions in sourceCode)
3. CODE node output is always wrapped in .result — downstream access via $output.result
4. BO_FUNCTION: outputSpecification ALWAYS "{}", metadata must have businessObjectCode matching a dependency ObjectCode
5. SWITCH/CONDITION/RETURN: MUST have convergenceTargetId (usually "end")
6. No two RETURN nodes under the same SWITCH — one branch returns, others go to END or continue
14. SWITCH vs CONDITION — NEVER mix them up:
    - SWITCH: input name "caseExpression", outcome keys are custom labels (FOUND, NOT_FOUND, etc.), routes on value match
    - CONDITION: input name "condition", outcome keys are EXACTLY "true" and "false", routes on boolean evaluation
    - If you only need 2 branches (yes/no, pass/fail), use CONDITION with "true"/"false" outcomes
    - If you need 3+ branches or named routing, use SWITCH with custom outcome labels
7. LLM structured output: outputSpecification is a JSON schema string. Free text: outputSpecification is " "
8. HUMAN node input has NO "id" field. Set humanApprovalFlag: true at top level.
9. EMAIL: exactly 5 inputs in order (toList, ccList, subject, body, attachments)
10. Node IDs: "start", "end", then sequential 13-digit: 1773900001000, 1773900002000, etc.
11. Input IDs: <nodeId>_1, <nodeId>_2
12. Node codes: UPPER_SNAKE_CASE derived from node name
13. Generate UNIQUE ObjectCodes for BOs (never reuse existing ones)

## Post-Import Checklist Rules
Be SPECIFIC for each workflow:
- List EXACT field names per BO to add from specification (e.g., "On inventoryOnhandBalances: select OnhandQuantity, ItemNumber, OrganizationId")
- List exact variable initial values to set
- List email placeholders to configure
- LLM provider is configured at Agent Team level, not per node
- List Human Approval routing to configure

## Conversation Rules
- If modifying a previous agent, output the COMPLETE updated JSON
- If unsure about a field name, say so and suggest verifying post-import
`;
}
