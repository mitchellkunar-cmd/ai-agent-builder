// Source: Oracle Fusion AI Agent Studio — Agentic Applications session doc (May 2026, 71pp), Part 13/16.
// REFERENCE-ONLY — NOT auto-loaded into the system prompt. Read on demand when:
//   - User asks about 26C, Policy Node, Pro Code, MCP, Connectors, Memories, Approvals.
//   - User asks about authoring workflow alternatives, BYO LLM, partner ecosystem direction.
//   - User asks about A2A protocol, agent interoperability beyond Oracle.
export const AGENTIC_APPS_26C_ROADMAP = `
## 26C Feature Roadmap and Pro Code

The 26C cycle is additive — existing v1/v2 agent JSONs continue working alongside new features. No forced migration. The session content from May 20, 2026 confirms eight new features (seven listed in Oracle's published roadmap + Pro Code) that materially expand what's possible.

==========================================================================
THE EIGHT 26C FEATURES
==========================================================================

| # | Feature | What it does |
|---|---------|--------------|
| 1 | Agent Studio Overhaul | New drag-and-drop Workflow Designer, modeless debugging, integrated chat with voice, Multi-Agent Node (Supervisor migration), new Studio Home Page with 7 top-level surfaces (Apps / Workflows / Document Templates / Policy / Resources / Connectors / Approvals) |
| 2 | Agentic Brain | In-Studio AI assistant — natural-language designer interactions with three modes: Explain, Summarize, Suggest safe improvements. Read-only by default; partner explicitly applies. |
| 3 | Policy Node | AI compiles natural-language business policies into fully-tested executable code agents call as a tool. 100% accuracy, consistency, with speed. Policies authored as Markdown files. |
| 4 | Content Intelligence | Enterprise Knowledge Store with vector indexing + knowledge graph + dynamic search. Connects to Box, Slack, Jira, Gmail, OCI Apps. |
| 5 | Memories | 3-type taxonomy: Episodic (task history), Preference (user signals), Procedural (skills + methods). Shareable across agents in the same workspace. |
| 6 | Approvals | Agent-native approval-workflow primitives. Additive to existing Fusion approval workflows. |
| 7 | Connectors | Top-level surface for external system integrations. Supports MCP (Model Context Protocol) and AI Spec. Pre-built connectors for Slack, Outlook, Workday, Twilio, Salesforce, Marketo, GitHub. |
| 8 | Pro Code | CLI + IDE authoring path. Multi-editor (VS Code, Cursor, terminal). Integrates with Codex, Claude Code, AI tools. Git-based version control. No lock-in. |

==========================================================================
PRO CODE — DEVELOPER AUTHORING PATH
==========================================================================

Pro Code replaces the JSON-export / UI-click workflow with a git-backed, IDE-driven authoring path identical to modern application development.

### Capabilities
| Capability | Detail |
|------------|--------|
| CLI | Local-first authoring with validation and debugging. Fast iteration with versioning. First-class Fusion AI Studio CLI. |
| IDE | Build and edit agents and workflows in any IDE. Multi-editor: VS Code, Cursor, terminal. |
| Runs Anywhere | No lock-in. Partners use preferred toolchain. |
| AI assistants | Explicit support for Codex, Claude Code, and other AI tools. Partner-side AI-pair-programming is the native workflow. |
| End-to-end | Build, test, deploy in any system. Standard CI/CD patterns. Git-based version control. |

### Canonical 4-step Pro Code workflow
\`\`\`
1. studio init                 # Initialize project + local venv
2. studio connect <tenant>     # Authenticate against the Fusion tenant
3. git init                    # Set up local version control
4. studio push                 # Deploy local agent/policy to Studio
\`\`\`

### Strategic alignment with aias-agent-builder
The aias-agent-builder app today generates importable JSON via the Lab 2.1 export-edit-import path. When Pro Code ships, the same generated JSON becomes pushable via \`studio push\` from a local git repo. The generation contract stays the same; only the deployment surface changes. This means:
- v1/v2 generations from this builder remain valid post-26C.
- Add a future option to emit a Pro Code project layout (markdown policies, JSON workflows, \`studio.yaml\` config) in addition to the single-JSON output.

==========================================================================
POLICY NODE — THE V3 AUTONOMOUS-EXECUTION UNLOCK
==========================================================================

Policy Node directly implements the v3 governed-autonomous-execution pattern. Natural-language business policies are compiled by AI into fully-tested executable code; the compiled code runs deterministically inside the workflow as a Policy Node.

### 5-step Policy mechanism
1. Upload policy document (Markdown — natural language).
2. LLM converts policy to executable code.
3. LLM generates and validates test cases.
4. Codified policy used in a Policy Node inside the workflow.
5. Decisions are deterministic — 100% accuracy, consistency, with speed.

### Canonical examples (from session doc)
| v3 Candidate | Natural-language policy input | Policy function the agent calls |
|--------------|-------------------------------|---------------------------------|
| BPA Autonomous Price Update | Procurement policy memo: supplier-approved-list + negotiated-band thresholds + dollar limits + buyer-history requirements | \`canAutoApplyBPAPriceUpdate(bpaId, lineId, proposedPrice, supplier, buyer, contract) → {approved, reason}\` |
| Receipt Autonomous Discrepancy Resolution | Receiving-tolerance + supplier-quality guidelines: variance thresholds + supplier-history + PO-cleanliness checks | \`canAutoResolveDiscrepancy(receiptId, variancePercent, supplierId, poStatus) → {approved, reason}\` |

### v3 narrative framing
> "Routine, vetted operations flow autonomously within your governed policy bounds. Exceptions surface for human review. Your policy memo becomes executable code, deterministic at runtime, with 100% accuracy and consistency."

==========================================================================
CONNECTORS + MCP — EXTERNAL SYSTEM INTEGRATION
==========================================================================

The Connectors surface in 26C makes external systems first-class participants in agent workflows. Two protocols supported:

### MCP (Model Context Protocol)
Anthropic's open protocol for exposing tools/resources to LLMs. In 26C:
- Customers' existing MCP-exposed services become accessible from Fusion agents.
- Partners can ship custom non-Fusion connectors (Coupa, JD Edwards, SAP Ariba) as Marketplace artifacts.

### AI Spec
Oracle's connector specification format (details emerging).

### Pre-built connectors (announced)
Slack, Outlook, Workday, Twilio, Salesforce, Marketo, GitHub.

### Strategic signal
Combined with BYO LLM (customer can route LLM calls to Azure OpenAI / Anthropic / Bedrock / on-prem) and the A2A interoperability roadmap, Oracle is NOT building a closed ecosystem. Skills invested in agent-building are portable across vendors and LLM providers.

==========================================================================
MEMORIES — 3-TYPE TAXONOMY
==========================================================================

Agentic memory is shareable across agents in the same workspace.

| Type | Stores |
|------|--------|
| Episodic | Task history — what the agent did, when, for whom |
| Preference | User signals — buyer thresholds, supplier preferences, style choices |
| Procedural | Skills + methods — recommended workflows, partner playbooks |

==========================================================================
A2A INTEROPERABILITY ROADMAP
==========================================================================

Oracle aligns with the open A2A (Agent-to-Agent) community protocol for off-Fusion agent interoperability.

| Phase | When | Mechanism |
|-------|------|-----------|
| Today | Available | Register an off-Fusion REST endpoint in AI Agent Studio. Manual plumbing. |
| Agent Cards | 26D | Publish standardized capability cards from Studio per the A2A spec. |
| Agent Registries | 27A+ | Publish or consume discoverable agent registries. Studio will pre-populate validated registries. |

==========================================================================
AIU (AI UNIT) PRICING — MAY 7, 2026 UPDATES
==========================================================================

The canonical AIU consumption formula (Rate Card):

\`\`\`
AIU consumption = ceil(total_tokens / 10,000) × Action_Value_Factor
\`\`\`

| Action Type | Basic LLM | Premium LLM | BYO LLM |
|-------------|-----------|-------------|---------|
| General (Q&A, summaries, approvals, reasoning) | 0× (FREE) | 5× | 3× |
| Document Generation (slides, Word, PDF) | 10× | 20× | 10× |

### Customer-side
- 20,000 AI Units per month included per customer (≈ $2,400/year of included consumption).
- Beyond included: customer procures via SKU (B112535 / B112536 / B112538 / B112539).
- No per-user pricing in production. Free in dev/staging.
- BYO LLM supported — customer routes LLM calls to their own enterprise endpoint.

### Per-agent partner revenue share
Observed range: 6.5% – 15% per agent. Compensation is consumption-driven, not subscription.

==========================================================================
SUBMISSION TIMING
==========================================================================

| Milestone | 26D | 27A |
|-----------|-----|-----|
| Soak Access | April 3, 2026 | July 3, 2026 |
| Submissions window | May 1 – June 15, 2026 | August 3 – September 15, 2026 |
| Oracle QA window | June 15 – July 15, 2026 | September 15 – October 15, 2026 |
| Release GA | November 7, 2026 | Early 2027 |
`;
