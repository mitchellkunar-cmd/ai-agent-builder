# AIAS Agent Builder

## Project Overview
Next.js web app (Vercel) that generates importable Oracle AI Agent Studio workflow JSON using Claude API. Build/Debug/Ideate/Chat tabs, Redis sessions.

**Path**: `~/aias-agent-builder`
**Training repo**: `~/oracle-aias-workflow-training`

## Before Generating Workflow JSON

**MANDATORY**: Read these knowledge files before generating any workflow JSON — they contain the correct JSON structures, patterns, and rules:

| File | Contains |
|------|----------|
| `src/lib/knowledge/node-types.ts` | JSON structure for every node type (START, END, LLM, CODE, BO_FUNCTION, SWITCH, CONDITION, LOOP, RETURN, EMAIL, HUMAN, RUN_IN_PARALLEL, SET_VARIABLES, WHILE_LOOP, WAIT) |
| `src/lib/knowledge/expressions.ts` | Expression syntax: `{{$context.$nodes.CODE.$output}}`, loop items, variables, RAG output, human approval output |
| `src/lib/knowledge/workflow-control.ts` | Decision guide: when to use SWITCH vs CONDITION vs LOOP vs PARALLEL. Common mistakes. |
| `src/lib/knowledge/golden-example.ts` | Golden Example 1: PO Status Checker (full importable JSON) |
| `src/lib/knowledge/golden-example-2.ts` | Golden Example 2: Branching + Human Approval |
| `src/lib/knowledge/golden-example-3.ts` | Golden Example 3: CONDITION pattern |
| `src/lib/knowledge/golden-example-4.ts` | Golden Example 4: LOOP container pattern |
| `src/lib/knowledge/golden-example-5.ts` | Golden Example 5: RUN_IN_PARALLEL + CONDITION combo |
| `src/lib/knowledge/golden-example-6.ts` | Golden Example 6: SWITCH + LOOP + RAG + BO_FUNCTION — Planning Measure Expression Assistant (5 branches, tested) |
| `src/lib/knowledge/bo-format.ts` | BO dependency JSON structure, ObjectCode naming, function naming |
| `src/lib/knowledge/negative-examples.ts` | 13 WRONG/CORRECT pairs — what NOT to generate |
| `src/lib/knowledge/import-rules.ts` | 8 import rules (real export base, no two Returns under Switch, etc.) |
| `src/lib/knowledge/design-patterns.ts` | 4 workflow design patterns with node sequences |
| `src/lib/knowledge/confirmed-fields.txt` | Real confirmed Fusion REST API field names by BO resource |
| `src/lib/knowledge/field-index.json` | 2.8MB full field lookup (use for searching specific fields) |
| `src/lib/knowledge/agentic-apps/overview.ts` | **Always loaded.** Four-component model, workflow-over-hierarchical rule, Expose-to-Agentic-Apps gate, trigger-word list for conditional context |
| `src/lib/knowledge/agentic-apps/contracts.ts` | **Conditionally loaded** when user prompt matches agentic-app trigger words. The 10 Message Hints + Route Switch, 7 widgets, `<oraInsight>` shape, ora.* commands, 5-stage Communications lifecycle, three FillParameters context expressions, three specialized prompt templates (Display/Comms/Query) |
| `src/lib/knowledge/agentic-apps/checklist.ts` | **Reference-only — read on demand.** 14-point pre-publication checklist, 9-criteria Marketplace rubric, 8-binding-surface troubleshooting matrix. Use when user asks "is this ready", marketplace prep, or reports a blank-section issue |
| `src/lib/knowledge/agentic-apps/pro-code-26c.ts` | **Reference-only — read on demand.** 26C features (Pro Code, Policy Node, MCP/Connectors, Memories, Approvals), AIU pricing rate card, A2A roadmap, submission timing |

## Critical Rules (Not in Knowledge Files)

### LOOP Node is a Container
- Type is `"LOOP"` (NOT `"FOR_LOOP"` — that crashes AIAS UI)
- Body nodes nested inside `metadata.dataPipeline.pipelineNodes` with inner START/END
- Inner START/END ids: `start_<loopId>`, `end_<loopId>`
- Input name: `"collection"` (not `"list"`)
- Only outcome: `"success"` → node after loop
- `metadata.loopType`: `"SEQUENTIAL"` or `"PARALLEL"`
- Reference export: `test-imports/LOOP_REAL_EXPORT.json`

### Save Constraints (Discovered Through Testing)
- Branching nodes require downstream connections before Save works
- Switch case value rows must all be filled — no blank rows
- AIAS validates LLM node references on save — can't reference nonexistent nodes
- Code nodes NOT affected (validated at runtime only)
- **Build strategy**: Create all nodes with placeholders first, then update prompts
- LLM prompt length limit — if save fails, shorten the prompt

### Code Node Restrictions
- **Blocked syntax** (save errors): `if`/`else`, `for` loops, `parseFloat()`, `function`, arrow functions, `.map()`, `.forEach()`
- **Use instead**: ternary `x ? a : b`, `|| 0` fallbacks, `let` + property access
- **Runtime error**: Multi-line `return { key: value }` — ALWAYS use: `let result = {}; result.key = value; return result;`
- **All scripts single-line** (semicolon-separated)
- **Output serialization**: `$output.result` may serialize as string — downstream can't access `.property`. Workaround: read from original BO source.
- Max: 5 seconds, 100K statement executions, 50KB output
- Can only access: `$context`, `$currentItem`, `$currentItemIndex`

### LLM Prompt Length on Import
- **Imported LLM prompts must be SHORT** — long prompts with `\n` newlines cause silent save failures
- Use short single-sentence placeholder prompts in generated JSON
- Include full prompt text in the post-import checklist for user to paste in via AIAS UI
- Root cause unknown: could be length, `\n` characters, or specific content patterns
- Needs testing: whether prompts can be expanded after initial save

### Import Rules (Quick Reference)
1. Must use real export as base template (hand-written JSON → empty canvas)
2. No two RETURNs under the same SWITCH (silent import failure)
3. BOs auto-create OR overwrite existing (use unique ObjectCodes — suffix `_MKUN`)
4. Variables, triggers, LLM provider, security roles do NOT import — manual post-import
5. LOOP must be container node with nested sub-pipeline (see above)
6. Node IDs: 13-digit numbers. Input IDs: `<nodeId>_1`
7. Node codes: UPPER_SNAKE_CASE
8. AIAS may strip suffixes from BO ObjectCodes

### BO Field Names
- **NEVER guess field names** — use confirmed names from `confirmed-fields.txt`
- Only include query parameter (`q`) with `isToken: true` in generated BOs
- Do NOT include `&fields=` or response field definitions
- Post-import: user opens BO → Add Fields from Specification

### Human Approval Node
- `$feedbackRecieved` — Oracle's typo ("Recieved" not "Received")
- Maximum Iterations is required
- Cannot be inside embedded workflow (Workflow Node)

### Triggers
- Agent must be **published** for triggers to work
- Webhook-enabled workflows do NOT appear in chat interface
- One workflow = ONE inbound email account
- Schedule triggers require `FAI Batch Job Manager` role

### Agentic Applications Mode
- **When**: User's prompt contains any agentic-app trigger word (see regex in `src/lib/system-prompt.ts`: agentic app, Message Hint, oraInsight, InitDisplay, FillParameters, widget, Ask Oracle, Sourcing/Procurement Command Center, etc.)
- **Effect**: `AGENTIC_APPS_CONTRACTS` (~14K tokens) gets injected into the system prompt with all generation contracts
- **Required in generated JSON**: top-level Switch on `{{$context.$triggers.REST.$input.OraMessageHint}}` with one case per hint the agent handles; `AiAppsCompatibleFlag: true` flag (post-import toggle in AIAS UI)
- **Generation contract**: see `agentic-apps/contracts.ts` for 10 Message Hints, 7 widgets, `<oraInsight>` shape, 5-stage Comms lifecycle, three prompt templates, the IF DATA NEEDED routing pattern, and the 3 mandatory FillParameters context expressions
- **Detection function**: `detectsAgenticAppIntent(userMessage)` exported from `src/lib/system-prompt.ts` — can be reused in other API routes if/when they need conditional loading too

## File Output
- **Always use the Write tool** for JSON files — never bash heredocs or node scripts (shell escaping breaks `$context` expressions)

## Dev Commands
```bash
npm run dev    # Dev server (port 3000)
npx next build # Production build
```

## Key Directories
- `src/lib/knowledge/` — LLM knowledge base (golden examples, node types, rules)
- `src/lib/` — system prompts, validation, fix logic, agent context
- `src/components/` — UI components (ChatPanel, JsonPanel, WorkflowVisualizer)
- `src/app/api/` — API routes (generate, debug, ideate, chat, builds, sessions)
- `test-imports/` — Test JSON files + real AIAS exports for reference
