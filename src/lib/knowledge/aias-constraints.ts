// Hard-won constraints from real AIAS testing — what fails at save time, runtime, and import
export const AIAS_CONSTRAINTS = `
## AIAS Constraints (from real testing — CRITICAL)

### Code Node Restrictions
Code nodes run restricted JavaScript. The following cause SAVE ERRORS:
- \`if\` / \`else\` blocks → use ternary: \`x ? a : b\`
- \`for\` loops, \`.map()\`, \`.forEach()\`, arrow functions \`=>\` → no iteration allowed
- \`parseFloat()\` → use \`|| 0\` fallback
- \`function\` keyword (declarations or expressions) → not allowed
- Parentheses or \`&&\` in ternary conditions sometimes blocked → split into separate \`let\` statements

The following pass save but FAIL AT RUNTIME:
- Multi-line \`return { key: value, key2: value2 };\` → ALWAYS use: \`let result = {}; result.key = value; result.key2 = value2; return result;\`

MANDATORY PATTERN for all Code node sourceCode:
\`\`\`
let x = $context.$nodes.SOME_NODE.$output; let result = {}; result.field1 = x.Field1; result.field2 = x.Field2 || 0; return result;
\`\`\`

Rules:
- All scripts MUST be a single line (semicolon-separated statements)
- Can only access: \`$context\`, \`$currentItem\`, \`$currentItemIndex\`
- Cannot update state — can only return a value
- Max: 5 seconds, 50KB output
- Output types: Array, Boolean, Number, Object, String
- Code node output is wrapped in .result — downstream access: \`$context.$nodes.CODE.$output.result\`
- Code output may serialize as string — if downstream nodes need structured access, have them read from the original source (e.g., BO output) instead

### LLM Node Constraints
- **CRITICAL: Imported LLM prompts must be SHORT** — long prompts with newlines cause silent save failures in AIAS
- Keep imported prompts to one short sentence (e.g., "Extract org code from: {{$context.$system.$inputMessage}}")
- User expands prompts to full instructions AFTER import in the AIAS UI
- Output Specification supports nested objects and arrays
- Do NOT use \\n newlines in imported prompt values — they cause save errors

### Save Order Constraints
- AIAS validates LLM node references at save time — you CANNOT reference a node that does not exist yet
- Code nodes are NOT affected (validated at runtime)
- Branching nodes (If Condition, Switch) require downstream connections before Save works
- Switch node case value rows must all be filled — no blank rows allowed

### LOOP Node is a Container
- Type is "LOOP" (NOT "FOR_LOOP" — that crashes the AIAS UI)
- Loop body nodes are NESTED inside metadata.dataPipeline.pipelineNodes with inner START/END
- Inner START/END ids: start_<loopId>, end_<loopId>
- Inner START/END codes: START_<loopId>, END_<loopId>
- metadata.dataPipeline.rootNode = "start_<loopId>"
- Input name is "collection" (NOT "list")
- Only outcome is "success" → next node after loop
- metadata.loopType: "SEQUENTIAL" (or "PARALLEL")
- Last body node wires to inner END (end_<loopId>), NOT back to the loop node

### Human Approval Node
- Oracle has a TYPO: the context variable is \`$feedbackRecieved\` (not "Received")
- Maximum Iterations field is REQUIRED
- Cannot be inside an embedded workflow (Workflow Node)
- To branch on result: use Code node (return $actionPerformed) + Switch (APPROVE/REJECT)

### Trigger Constraints
- Agent must be PUBLISHED for triggers to work
- Webhook-enabled workflows do NOT appear in chat interface — API-only
- One workflow = ONE inbound email account
- Schedule triggers require FAI Batch Job Manager role
`;
