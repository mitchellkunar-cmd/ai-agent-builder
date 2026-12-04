// Decision guide for workflow control nodes — when to use which
export const WORKFLOW_CONTROL_GUIDE = `
## Workflow Control Node Decision Guide

### Decision Tree: Which Control Node?

1. **Need to branch on a specific VALUE returned by a previous node?**
   → Use **SWITCH** (input: caseExpression, outcomes: custom labels like FOUND/NOT_FOUND/PARTIAL)
   - Best for: routing on status codes, categories, classifications (3+ possible values)
   - Outcome keys MUST match the exact string values the caseExpression can return
   - Example: LLM returns {"Severity": "HIGH"} → Code extracts → Switch routes HIGH/MEDIUM/LOW

2. **Need a simple YES/NO, TRUE/FALSE, PASS/FAIL branch?**
   → Use **CONDITION** (input: condition, outcomes: exactly "true" and "false")
   - Best for: null checks, threshold checks, boolean evaluations
   - The condition expression must evaluate to truthy/falsy
   - Example: "{{$context.$nodes.LOOKUP.$output.items[0]}} != null"

3. **Need to iterate over a KNOWN LIST of items?**
   → Use **LOOP** (container node with nested sub-pipeline, input: collection)
   - Best for: processing line items, paginated API calls, batch operations
   - The collection input must be an array expression
   - Inside loop: access {{$context.$nodes.LOOP_CODE.$currentItem}}
   - LOOP is a container: body nodes live inside metadata.dataPipeline.pipelineNodes with inner START/END
   - Loop node's only outcome is "success" → next node after loop

4. **Need to RETRY or POLL until a condition is met?**
   → Use **WHILE_LOOP** (26B+) or WAIT node polling pattern
   - While Loop: condition-based exit (loop until status changes)
   - WAIT + loopBackNode: poll with delay between retries (max 60 min wait, max N iterations)
   - In 26A: use FOR_LOOP with pre-built retry array as workaround

5. **Need MULTIPLE INDEPENDENT checks to run simultaneously?**
   → Use **RUN_IN_PARALLEL** (outcomes: branch_1, branch_2, ..., success)
   - Best for: fetching data from multiple APIs at once, running parallel risk/compliance checks
   - All branches run concurrently, converge at convergenceTargetId
   - Each branch's output is independently accessible downstream

6. **Need to END a branch early with a status value?**
   → Use **RETURN** (input: returnValue, outcomes: empty)
   - Best for: error exits, early termination with a status message
   - CRITICAL: Never put two RETURNs under the same SWITCH — import silently fails
   - Pattern: one Switch branch → RETURN, other branches → continue to END

7. **Need to just END the workflow naturally?**
   → Let the last node's outcome point to "end" (the END node)
   - No RETURN needed if you don't need to output a specific status value
   - Multiple branches can independently reach END

### SWITCH vs CONDITION — The #1 Mistake

| | SWITCH | CONDITION |
|---|---|---|
| Input name | "caseExpression" | "condition" |
| Outcome keys | Custom labels (FOUND, HIGH, etc.) | Exactly "true" and "false" |
| Routes on | Exact value match | Boolean evaluation |
| Use when | 2+ named categories to route | Binary yes/no decision |
| Preceding node | Code node returns a string label | Expression evaluates to truthy/falsy |

**SWITCH pattern:** Code returns "FOUND" → Switch matches "FOUND" outcome
**CONDITION pattern:** Expression "{{...items[0]}} != null" evaluates true/false

WRONG: Using CONDITION when you have named categories → outcomes won't be "true"/"false"
WRONG: Using SWITCH for a null check → you'd need outcomes "null" and "not null" which is awkward

### RETURN vs END — When to Use Which

| Scenario | Use |
|---|---|
| Normal completion, no status needed | Wire last node → END |
| Early exit with error/status message | RETURN with returnValue |
| One branch of a Switch terminates early | RETURN on that branch |
| All branches complete normally | All wire to END |
| Need the workflow to output a specific value | RETURN |

**CRITICAL RULE:** Under any single SWITCH, at most ONE branch can end with RETURN. Other branches must reach END (directly or through more nodes). Violating this causes silent import failure.

### LOOP — Key Patterns

LOOP is a CONTAINER node. Body nodes are nested inside metadata.dataPipeline.pipelineNodes with their own inner START/END nodes (ids: start_<loopId>, end_<loopId>).

**Pagination pattern (most common):**
[Code: Build offset array] → [LOOP over offsets]
  → loop body (inside container): [BO_FUNCTION with $currentItem.offset] → [Code: collect results]
  → after loop: [LLM: Consolidate all results]

**Line item processing:**
[BO_FUNCTION: Get PO Lines] → [LOOP over items]
  → loop body (inside container): [Code: Validate line] → [Condition: Valid?] → ...
  → after loop: [LLM: Summarize results]

**Loop body wiring:** Last node in loop body wires to the inner END node (end_<loopId>). The loop automatically advances to next item. When the collection is exhausted, execution continues via the loop node's "success" outcome.

**Access patterns inside loop:**
- Current item: {{$context.$nodes.LOOP_CODE.$currentItem}}
- Current index: {{$context.$nodes.LOOP_CODE.$currentItemIndex}}
- Inner node output: {{$context.$nodes.LOOP_CODE.INNER_NODE_CODE.$output}}

### RUN_IN_PARALLEL — Key Patterns

**Multi-source lookup:**
[RUN_IN_PARALLEL]
  → branch_1: [BO: Get Supplier Info]
  → branch_2: [BO: Get PO Details]
  → branch_3: [BO: Get Invoice Status]
→ converge → [LLM: Analyze all three]

**After convergence**, access each branch's output independently:
- {{$context.$nodes.GET_SUPPLIER_INFO.$output}}
- {{$context.$nodes.GET_PO_DETAILS.$output}}

### WAIT Node (26B+ only) — Polling Pattern

[BO_FUNCTION: Check Status] → [CONDITION: Ready?]
  → true: [Continue processing]
  → false: [WAIT] (loopBackNode → BO_FUNCTION, maxIterations: 3, waitTime: 5 min)

Wait outputs: ORA_USER_INPUT_REQUIRED (still looping) or WAIT_TIME_EXPIRED_AND_MAX_ITERATIONS_REACHED (done).

### Common Mistakes

1. Using SWITCH for a binary check → Use CONDITION instead
2. Using CONDITION with named outcomes like "FOUND"/"NOT_FOUND" → Those aren't "true"/"false"
3. Putting two RETURNs under one SWITCH → Silent import failure
4. Forgetting convergenceTargetId on SWITCH/CONDITION/RETURN → Import error
5. Using WHILE_LOOP in 26A → Not available; use LOOP with pre-built array
6. Using type "FOR_LOOP" instead of "LOOP" → AIAS uses "LOOP" type with container structure
7. Putting loop body nodes as top-level nodes → They must be nested inside the LOOP's metadata.dataPipeline
`;
