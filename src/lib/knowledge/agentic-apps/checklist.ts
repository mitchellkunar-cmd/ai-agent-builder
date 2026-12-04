// Source: Oracle Fusion AI Agent Studio — Agentic Applications session doc (May 2026, 71pp).
// REFERENCE-ONLY — NOT auto-loaded into the system prompt. Read on demand when:
//   - User asks about Marketplace submission, pre-publication audit, "is this agent ready", etc.
//   - User asks for the 9-criteria rubric, 14-point checklist, binding-model matrix.
//   - User reports a "blank section / empty widget / no Actions / no Communications" runtime issue.
export const AGENTIC_APPS_CHECKLIST = `
## Agentic-App Pre-Publication & Marketplace Checklist

==========================================================================
SECTION 1 — THE 14-POINT PRE-PUBLICATION CHECKLIST
==========================================================================

Every v2+ agent should clear this before publish. Distilled from Oracle's Day-2 Design Philosophy + Implementation Playbook (Screenshots 112, 113, 114).

### Agent Setup & App Participation (4 items)
1. **Clear agent ownership** — One focused workflow agent per panel/domain/capability (Lab 7 Swimlanes pattern). Don't pack three domains into one agent.
2. **Strong agent description** — Explicit about what the agent DOES and DOES NOT handle. Drives Ask Oracle dispatch quality.
3. **App participation toggles** — Configure include-in-summary / actions / communications / dynamic-subtitle / query toggles per the agent's actual capability surface. Don't toggle on what the agent can't support.
4. **Reusable logical objects** — Shared business logic behind reusable objects (BO functions, sub-agents, capabilities). Build once, secure once.

### Workflow Structure & Runtime Behavior (5 items)
5. **Initialize context first** — Load user, role, record, period, customer, transaction, and session context up front (Init Context node).
6. **Fetch common data once** — Retrieve shared BO data before branching. Use the IF DATA NEEDED verify-then-route pattern.
7. **Use parallel execution** — Run independent BO calls simultaneously via RUN_IN_PARALLEL.
8. **Route with message hints** — Branch via Switch on \`OraMessageHint\` (InitDisplay / Summary / InitActions / Query / InitCommunications / FillParameters / InvokeAction).
9. **Terminal nodes are LLM, Agent, or Workflow** — Every branch ends with one of these (NOT CODE, NOT BO_FUNCTION). Required for streaming support + framework response capture.

### Actions, Communications & Testing (5 items)
10. **Separate recommendation from execution** — Generate the action first; execute only after user approval. (This is the BPA \`batchId\` two-step stage→push pattern; Oracle's published best practice validates it.)
11. **Structured action payloads** — Include action type, target object, record ID, parameters, and backend operation. Canonical format: \`<actionCode>-<entityId>\`.
12. **Configure communications cleanly** — FillParameters prompt MUST reference all three context expressions (\`$variables.<PAYLOAD>\`, \`$OraUserContext\`, \`$OraCommParamsToFill\`).
13. **Test each branch independently** — Validate Display, Summary, Action, Query, Communication, InvokeAction, and Confirmation paths separately via REST trigger with each OraMessageHint value.
14. **Review traces and iterate** — Inspect routing, prompt behavior, widget output, payloads, errors. Pair with 26C trace-export evidence feature when GA.

==========================================================================
SECTION 2 — THE 9-CRITERIA MARKETPLACE EVALUATION RUBRIC
==========================================================================

This is the rubric Oracle reviewers actually apply to partner-agent submissions. The single criterion most likely to fail without explicit work is #1 (Annotated Workflows).

| # | Criterion | What Oracle is evaluating |
|---|-----------|---------------------------|
| 1 | Annotated Workflows | Every node has inline documentation; reviewer can follow the JSON cold without context |
| 2 | Comprehensive execution paths | Every reachable workflow branch exercised; no dead code |
| 3 | User persona and role | Intended user named; security roles align |
| 4 | Supported and unsupported scenarios | Explicit list of what the agent does and doesn't handle |
| 5 | Tools, APIs, and data sources | Every BO tool documented with endpoint + result-shape |
| 6 | Good user journeys | Flows documented as journeys, not just branches |
| 7 | Evidence of testing | METRO run results, test matrices, runtime screenshots — documented, not asserted |
| 8 | Coverage for success, failure, edge cases | Test matrix includes all three; expected results documented |
| 9 | Security and data setups | Auth model named; test pod setup documented; sensitive-data handling explicit |

**On criterion #1** — every Switch case, If-Condition, Code node, BO Function node, and LLM node MUST carry inline documentation in the \`metadata.description\` field (or equivalent). Reviewers open the JSON cold; without annotations they can't follow the logic.

==========================================================================
SECTION 3 — THE 8-BINDING-SURFACE TROUBLESHOOTING MATRIX
==========================================================================

Eight distinct binding surfaces. The agent being internally correct does NOT guarantee any surface renders. Every surface has a failure mode that produces an empty UI region with NO ON-SCREEN ERROR.

| Output surface | Binding location | What gates it | Default behavior |
|----------------|------------------|---------------|------------------|
| Section picker visibility | Agent properties | \`AiAppsCompatibleFlag\` / "Expose to Agentic Apps" toggle | OFF — must turn on per agent |
| Dynamic Subtitle | App Settings → Dynamic Subtitle Agent picker | Explicit single-agent binding | None — subtitle empty |
| Summary | Section binding + agent Switch routing Summary hint | All section-bound agents contribute Partial Summaries | All-agents aggregation by Orchestrator |
| Ask Oracle (Query) | App canvas → Ask Oracle row → Assign Custom Agent (optional) | Optional explicit binding; otherwise Orchestrator auto-picks | Orchestrator picks from section-bound agents |
| Information Display widgets | Per-LLM-node App Experience tab — widget allowlist + usage instructions | Allowlist constrains widget types | Allowlist EMPTY by default — LLM cannot emit |
| Action invocation | Three pieces: LLM Code + App Actions catalog Code + Switch InvokeAction case | All three must match exactly (case-sensitive) | No catalog entry by default; chain broken |
| Priority Actions | Four pieces: InitActions prompt + Enable Actions toggle + catalog entry + InvokeAction handler | All four required to populate AND respond | None present by default |
| Communications | Four pieces: InitCommunications + Enable Communications toggle + app catalog entry + FillParameters with 3 context expressions | Most-strict chain; silent failure at every step | None present by default |

==========================================================================
SECTION 4 — DEBUGGING IS MANDATORY
==========================================================================

Agentic apps fail in ways that look identical from the outside (blank section, empty widget, no Actions). The browser console is the diagnostic.

Always include in the post-import checklist:
> "Open browser DevTools → Console → run \`turnOnDebugging()\` before troubleshooting any issue. Each Message Hint dispatch logs a console entry; without debug on, silent failures look identical."

==========================================================================
SECTION 5 — DESIGN PHILOSOPHY (3 PRINCIPLES + 3 ANTI-PATTERNS)
==========================================================================

### Positive Principles
1. **Business journey, not screen replacement** — Design around the user's decision/outcome, not around recreating an existing Fusion screen.
2. **Focused agents** — One agent per panel/domain. Multi-domain (Sales + Inventory + Finance) → three specialized agents, not one mega-agent.
3. **Share context** — Init Context up front, fetch common data once, pass to all branches. Workspace context (\`$OraAppContext\`) flows through.
4. **Workspace, not chatbot** — Lead with structured widgets in dedicated regions. Ask Oracle is one of four surfaces, not THE surface.
5. **Start small** — Ship Information Display first. Layer Actions in v2, Communications in v3.

### Anti-Patterns (do NOT)
- DON'T recreate the legacy journey — redesign around decisions, outcomes, exceptions, and actions.
- DON'T measure success as "old workflow but faster" — measure decisions accelerated and work removed entirely.
- DON'T pack multiple domains into one agent — split into focused agents per the Swimlanes pattern.

==========================================================================
SECTION 6 — THE FIVE ASPIRATIONAL PROPERTIES (MARKETPLACE LISTING FRAMING)
==========================================================================

Oracle's framing for what makes a strong partner-agent listing. Each property anchors a 2-3 sentence section in the listing copy with specific data points.

| Property | What it means |
|----------|---------------|
| Attractive to customers | Solves a real problem; value proposition recognized immediately |
| Quick to deploy | Customer installation is minutes, not days — JSON import + app-level bindings, no custom infrastructure |
| Breeze to run | Predictable low-latency response; no silent failures; anti-hallucination guardrails baked in |
| Provide tons of value | Measurable time/cost savings per run; ROI dashboard surfaces concrete metrics |
| Easy to get help/support | Documented, troubleshootable, clear partner escalation contact |
`;
