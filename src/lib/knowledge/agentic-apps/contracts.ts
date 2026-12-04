// Source: Oracle Fusion AI Agent Studio — Agentic Applications session doc (May 2026, 71pp).
// CONDITIONAL LOAD — only injected when user prompt mentions agentic-app trigger words (see overview.ts).
// Contains the generation contracts (hints, prompts, widgets, oraInsight, communications) needed to
// produce a workflow agent that correctly backs an agentic-app section.
export const AGENTIC_APPS_CONTRACTS = `
## Agentic-App Generation Contracts

A workflow agent that backs an agentic-app section MUST conform to every contract below. Each contract describes a binding the framework enforces at runtime; missing any one causes a silent failure (the section renders blank with no on-screen error).

==========================================================================
SECTION 1 — THE TEN MESSAGE HINTS (REST trigger contract)
==========================================================================

The application shell dispatches a REST trigger to the agent with an \`OraMessageHint\` field carrying one of ten canonical hint codes. The agent reads the hint and produces the matching output shape.

| Hint | Phase | When it fires | What agent returns |
|------|-------|---------------|---------------------|
| Summary | Init | On app load | 1-2 sentence overall summary |
| InitSubtitle | Init | On app load | Personalized greeting / dynamic tagline |
| InitDisplay | Init | On app load | Structured widget JSON for Information Display |
| InitActions | Init | On app load | \`<oraInsight>\` entries for Priority Actions rail |
| InitCommunications | Init | On app load | Draft Communications for the comms rail |
| Query | Runtime | User asks via Ask Oracle bar | Widget-shaped response using context |
| InvokeAction | Runtime | User clicks an action CTA | Execute domain command (Catch/Execute/Confirm) |
| AdditionalContent | Runtime | User expands a Panel | Per-panel content (read \`$OraPanelName\`) |
| FillParameters | Runtime | User opens a comms draft | Populate recipients/subject/body |
| SendCommunication | Runtime | User clicks Send | Emit message, optionally do post-send work |

### Route Message Hint Switch (REQUIRED top-level pattern)
Every agentic-app workflow agent MUST begin with a Switch node whose case expression reads:

\`\`\`
{{$context.$triggers.REST.$input.OraMessageHint}}
\`\`\`

The Switch has ONE CASE PER HINT THE AGENT HANDLES. Each case branches to a dedicated sub-flow that produces the content shape the hint expects. Common minimal patterns:

- **Read-only agent** (backs a Section): Summary + InitDisplay + Query (3 cases minimum).
- **Display + Actions agent**: Summary + InitDisplay + InitActions + InvokeAction + Query (5 cases).
- **Full-surface agent**: all 10 cases (rare; see Award Advisor pattern in Capstone Lab 7).
- **Sub-panel agent**: AdditionalContent + Query (lightweight).

### IF DATA NEEDED routing optimization
If the agent handles BOTH multiple init hints AND InvokeAction, pre-route via:
1. CODE node "Verify App Action Code" returns \`BUSINESS_OBJECT_DATA\` (init hints) or \`NO_DATA\` (InvokeAction).
2. CONDITION node "IF DATA NEEDED" splits the flow.
3. TRUE branch: pre-fetch shared BO data in parallel, then Switch by hint.
4. FALSE branch: handle InvokeAction directly without BO pre-fetch.

This is required for any v2+ agent supporting >2 init hints + InvokeAction. Cost and latency optimization (no BO prefetch on invocation) plus architectural readability.

==========================================================================
SECTION 2 — THE SEVEN INFORMATION-DISPLAY WIDGETS
==========================================================================

InitDisplay (and Query) emit structured widget JSON with a top-level \`patternId\` field naming the widget. The seven canonical widget types:

| patternId | Use for |
|-----------|---------|
| chart | Trends, comparisons, projections (line/bar/pie); supports \`insights\` array |
| card | Singular alerts/messages with variants (error/warning/info/success); title, subject, summary, optional link |
| messageList | Lists of messages/alerts/items with priority levels; per-item action handlers |
| changeList | Trackable metrics with current vs. previous values + change indicators |
| multiRecord | Tabular widget — rows and columns; for search results, line lists, drill-downs |
| record | Side-by-side comparison of multiple records; optional editing mode |
| sankey | Flow diagram for funnels, pipelines, conversion analytics |

### The InitDisplay two-node pattern (canonical)
1. **CODE node "Initialize Data"** — assembles the deterministic widget skeleton from upstream BO tool outputs. Computes badges, totals, sort order, severity classifications.
2. **LLM node "Initialize Display"** — refines structure, writes prose fields (summary, insights), picks badge severity from rules, emits the final widget JSON.

The LLM node's prompt follows the **Information-Display template** (Section 5 below).

### Per-LLM-node widget allowlist (post-import config)
On each Display-emitting LLM node, the **App Experience tab** carries a widget allowlist multi-select. The customer (or partner) restricts which widget types this node may emit. If the allowlist is empty, the LLM has no widget grammar to emit and the widget renders empty. Call this out in the post-import checklist:
> "On the Information Display LLM node → App Experience tab → enable the widget types this node emits (e.g., card, multiRecord) and supply widget-usage instructions."

==========================================================================
SECTION 3 — ACTIONS AND THE <oraInsight> SHAPE
==========================================================================

The InitActions branch emits structured action entries as \`<oraInsight>\` — XML-wrapped JSON with five fields:

\`\`\`xml
<oraInsight>
{
  "title": "Apply Price Update on BPA-44218 Line 3",
  "shortDescription": "BPA-44218 (Acme) Line 3 has 18% price variance vs market. Renewal in 21 days.",
  "actionText": "Apply Price Update",
  "followUpCommand": "ora.Invoke(\\"applyBpaPriceUpdate\\", \\"{\\\\\\"agreementLineId\\\\\\":\\\\\\"...\\\\\\"}\\")",
  "priority": true
}
</oraInsight>
\`\`\`

| Field | Purpose |
|-------|---------|
| title | The decision being asked of the user |
| shortDescription | One-sentence context with trigger condition |
| actionText | Button label |
| followUpCommand | Command fired on click — exactly one of: \`ora.Invoke\`, \`ora.Agent\`, \`ora.App.*\` |
| priority | When true, surfaces as Critical and sorts prominently |

### The ora.* command namespace
| Command | Effect | Precondition |
|---------|--------|--------------|
| \`ora.Invoke("actionCode", payload?)\` | Invokes a pre-defined Application Action by Code. Optional JSON payload becomes \`$context.$app.$OraAction.params\` on the receiving side. | Action code must exist in the app's Actions catalog |
| \`ora.Agent(content)\` | Sends a free-form message to the agent team. Routes through the Query branch. | An agent team must be configured for the section |
| \`ora.App.launch(...)\` | Cross-app navigation | The app code must exist |
| \`ora.App.openX(...)\` | In-app drill-down | Function must exist in app-shell namespace |
| \`ora.App.refresh\` | Refresh the workspace | — |
| \`ora.App.setConfig(...)\` | Update app configuration | — |

### Action Payload Convention — <actionCode>-<entityId>
For actions targeting a specific entity, the canonical payload format delivered via \`$context.$system.$inputMessage\` is:

\`\`\`
<actionCode>-<entityId>
\`\`\`

Examples: \`applyPriceUpdate-1234567\`, \`renewBpaBeforeExpiry-9876543\`, \`markDiscrepancyResolved-5551234\`.

The receiving agent's "Get Suggested Action Code" CODE node parses with split:

\`\`\`javascript
const suggestedAction = $context.$system.$inputMessage;
const parts = suggestedAction.split("-"); let result = {}; result.Action = parts[0]; result.EntityId = parts[1]; return result;
\`\`\`

### InvokeAction Handler — Three-Stage Pipeline (canonical)
When the user clicks an action button, the framework fires \`InvokeAction\`. The branch is ALWAYS three stages:

1. **Catch** — CODE node parses \`$context.$OraAction\` (or \`$context.$system.$inputMessage\` per payload convention) to extract action code + parameters.
2. **Execute** — BO_FUNCTION node performs the actual Fusion mutation using extracted parameters.
3. **Confirm** — LLM node generates a Card widget as success/error message back to the user.

The corresponding Action in the app's Actions catalog typically chains \`Send Agent Command\` → \`Refresh Agents\` so other sections re-fetch post-mutation.

### Three configuration points must agree (post-import)
1. Enable Actions toggle on the LLM node's App Experience tab.
2. "Include in Actions" checkbox on the section settings.
3. Agent prompt that actually emits \`<oraInsight>\` entries on the InitActions branch.

Missing any of the three = empty Priority Actions panel with NO ERROR.

==========================================================================
SECTION 4 — COMMUNICATIONS SUBSYSTEM
==========================================================================

Communications are outbound messages (email, text, PDF, PowerPoint) the agent drafts, the user reviews, and a designated agent sends.

### Two emission paths
| Path | Used for | Mechanism | Output types |
|------|----------|-----------|--------------|
| Agent-generated | Ad-hoc transactional alerts | Agent emits \`<oraCommn>\` XML directly | Email, Text only |
| App-defined (template-based) | Formatted, structured outputs | Communication catalog entry binds to a Template; agent fills declared slots | PowerPoint, PDF, Email, Text |

### The five-stage Communication lifecycle
| Stage | What happens | Message Hint |
|-------|--------------|--------------|
| 1. Suggest | Agent emits initial Communication via InitCommunications | InitCommunications |
| 2. Prefill | Framework prefills known parameters from \`$OraUserContext\` | (no hint) |
| 3. Fill | Agent fills remaining parameters via FillParameters | FillParameters |
| 4. Review | User reviews/edits draft in right-side pane | (no hint) |
| 5. Send | Designated agent emits via SendCommunication | SendCommunication |

### MANDATORY — Three context expressions in every FillParameters prompt
This is the most common silent-failure mode in the entire agentic-app surface. The FillParameters LLM node prompt MUST reference all three:

\`\`\`
{{$context.$variables.<PAYLOAD>}}                  — upstream tool-output variable
{{$context.$app.$OraUserContext}}                  — framework user context
{{$context.$app.$OraCommParamsToFill}}             — slot manifest from the Template
\`\`\`

Missing any one → Subject and Body render empty at runtime with NO ON-SCREEN ERROR. When generating any FillParameters LLM node prompt, you MUST include all three expressions in the DATA section. Smoke-test rule for the post-import checklist:
> "Run the app, click the Communication card. If Subject or Body are blank, the FillParameters prompt is missing one of the three context expressions — check that before checking prompt logic."

### Communication catalog binding (app-level, post-import)
Every Communication entry needs four bindings to fire end-to-end:
| Field | Required? | Purpose |
|-------|-----------|---------|
| Title | Yes | Name of the Communication |
| Description | Yes | Shown in user-review pane |
| Applicable Agents | Yes | Which agents can suggest this Communication |
| Template | Yes (for app-defined) | Output format + Sections |
| Action Text | Optional | CTA label |
| Target Agent | Optional | Agent that handles Send stage |

### Recommended pattern — shared comms agent
For multi-agent workspaces, ship a single shared comms agent (working name pattern: \`<DOMAIN>_COMMS\`, e.g., \`PRC_COMMS\`) bound as **Target Agent** on every domain Communication. It centralizes audit logic, follow-up reminder scheduling, and downstream action triggering — all triggered by the SendCommunication hint.

### Per-LLM-node enable toggle (post-import)
On every LLM node participating in Communications (Draft Communications, Fill Parameters), the App Experience tab carries an "Enable Communications for the widgets" toggle. Without it, the InitCommunications branch silently does not fire.

==========================================================================
SECTION 5 — THE THREE SPECIALIZED PROMPT TEMPLATES
==========================================================================

Workflow-agent LLM nodes use one of three specialized prompt-template structures depending on which hint they serve.

### Information-Display Template
Used by: InitDisplay, Summary, InitSubtitle, AdditionalContent branches.
\`\`\`
### DATA
<interpolated inputs from upstream nodes and workflow variables>

### TASK
<one-line definition naming the output widget>

### RULES
<explicit anti-hallucination constraints — never fabricate IDs/numbers, only use provided fields, etc.>

### RECORD MODEL
<per-record field documentation — what each field in the source data represents>
\`\`\`
Output: structured JSON with top-level \`patternId\` field. For raw XML emission, wrap in \`<oraInfoDisplay>...</oraInfoDisplay>\`.

### Communications Template
Used by: InitCommunications, FillParameters branches.
\`\`\`
### QUALIFICATION
<conditions a record must meet to emit a Communication>

### TONE
<voice setting — e.g., business formal, neutral, urgent-but-respectful>

### CONTENT
<required body fields and allowed HTML tags>

### RULES
<anti-hallucination constraints>

### OUTPUT STRUCTURE
<fields per record — title, description, recipients, etc.>
Set the targetAgent for this communication as <AGENT_CODE>
\`\`\`
Output: \`<oraCommn>\` XML for agent-generated path; declared slot fills for template-bound path.

### Query Template
Used by: Query branch.
\`\`\`
### ROLE
<who the agent is>

### TONE
<concise, analytical, decision-oriented>

### DATA
$inputMessage
$chatHistory
$currentDate
<upstream node outputs>
$OraAppContext  — for workspace scope

### TASK
<one-line task definition>

### QUERYABLE FIELDS
<whitelist of fields the LLM may reference — anti-hallucination guardrail>

### RULES
<final defensive constraints — anti-fabrication, conversational continuity, output format>
\`\`\`
Output: same widget catalog as InitDisplay (Query responses render as a new section at the top of the workspace).

==========================================================================
SECTION 6 — AGENT DESCRIPTION (LOAD-BEARING)
==========================================================================

The Ask Oracle bar uses an **Orchestrator** to pick which agent handles each Query — and the pick is based ON THE AGENT'S DESCRIPTION FIELD. Vague descriptions cause misrouting.

When generating an agentic-app-compatible agent, the \`description\` field MUST:
- Name the agent's capabilities EXHAUSTIVELY (every BO it touches, every data domain it answers about).
- Explicitly call out what the agent DOES NOT handle (so Orchestrator skips it for those questions).
- Avoid generic phrasing like "helps with X" — use specific verbs and nouns.

Good: "Reads and analyzes Blanket Purchase Agreements (BPAs) including line pricing, supplier history, expiration dates, and price variance vs market. Does NOT handle requisitions, POs, receipts, or invoices."

Bad: "Helps with procurement agreements."

==========================================================================
SECTION 7 — TERMINAL NODE RULE
==========================================================================

Every branch in an agentic-app workflow agent MUST end with an LLM, Agent, or Workflow node — NOT a CODE node, NOT a BO_FUNCTION. This is required for future streaming support and for the framework to capture the response shape correctly.

==========================================================================
SECTION 8 — 60-SECOND TIMEOUT CONSTRAINT
==========================================================================

The entire workflow execution per hint dispatch is bounded by a 60-second timeout. Every additional LLM/Agent node adds latency. Balance quality with the timeout:
- Don't split a single coherent prompt into many small LLM nodes (latency tax).
- Don't pack 5 unrelated tasks into one prompt (quality tax).
- Pre-fetch shared BO data ONCE (Init Context pattern) — never re-fetch inside branches.
- Use \`RUN_IN_PARALLEL\` for independent BO calls.
`;
