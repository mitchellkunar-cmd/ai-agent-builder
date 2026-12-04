// Source: Oracle Fusion AI Agent Studio — Agentic Applications session doc (May 2026, 71pp).
// Loaded into the system prompt on every generation. Keep small.
export const AGENTIC_APPS_OVERVIEW = `
## Agentic Applications — Framing

An **Agentic Application** is a higher-level Oracle Fusion surface that composes one or more workflow agents into a workspace UI. The workflow agents your builder generates can either run **standalone** (imported into AIAS, invoked directly) OR back a **section** of an agentic application. The two roles have different requirements.

### When to apply Agentic-App rules
Trigger words in the user's request: "agentic app", "agentic application", "Message Hint", "MessageHint", "oraInsight", "oraInfoDisplay", "oraCommn", "Information Display", "Ask Oracle", "Priority Actions", "Communications panel", "widget", "workspace", "Expose to Agentic Apps", "Route Message Hint", "InitDisplay", "InitActions", "InitCommunications", "FillParameters", "InvokeAction", "Sourcing Command Center", "Procurement Command Center", "Swimlanes", "Panels", "AdditionalContent".

If any of those appear, the agent is being built for agentic-app composition. Apply ALL the contracts in \`agentic-apps-contracts.ts\` strictly.

### Four-Component Application Surface
Every agentic app renders these four regions; each is backed by a workflow agent:
| Component | What the agent emits |
|-----------|----------------------|
| Information Display | Structured widget JSON (charts, lists, tables, cards) |
| Ask Oracle (Advisor) | Conversational Query responses, same widget catalog |
| Priority Actions | \`<oraInsight>\` entries — decision points with CTA buttons |
| Communications | Drafted emails / PDFs / PowerPoint / text messages |

### Workflow Agents are MANDATORY for Composition
- Workflow agents (deterministic Switch-routed) are REQUIRED to back agentic-app sections.
- Hierarchical (LLM-led tool calling) agents CANNOT back agentic-app sections — they cannot express the deterministic Route Message Hint switch the app shell requires.
- If the user wants agentic-app participation, the generated JSON MUST be a workflow agent with a top-level Switch on \`OraMessageHint\`.

### Publication Gate — Expose to Agentic Apps
Before any agent can back an agentic-app section, two things must be true:
1. **\`AiAppsCompatibleFlag: true\`** in the agent JSON (this is the "Expose to Agentic Apps" toggle).
2. Agent is **Published** (not draft).

Both are post-import settings the USER configures in AIAS — call them out in the post-import checklist when generating an agentic-app-compatible agent.

### Marketplace pre-flight
If the agent is destined for the AI Agent Marketplace, also set:
- \`AiAppsCompatibleFlag: true\` (gate #1 above).
- **Cost Savings** and **Time Savings** values entered (so the agent appears in the ROI dashboard).
- Submission is gated on the 9-criteria rubric (see \`agentic-apps-checklist.ts\` for full rubric — read on demand).

### Design Philosophy Anchor (verbatim from Oracle's Day-2 material)
> "The goal is not to make the old workflow faster. The goal is to remove the work users should no longer have to do."

When suggesting an agentic-app agent's purpose, frame it around outcomes (decisions accelerated, time drain removed), not around making an existing screen faster.
`;
