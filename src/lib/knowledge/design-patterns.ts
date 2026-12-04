export const DESIGN_PATTERNS = `
## Workflow Design Patterns

### 1. Intent Classification → Switch Routing
Use when: User request could mean different things
[LLM] Classify intent → structured JSON {"QueryType": "..."}
  → [Code] Extract type
  → [Switch] Route on QueryType
    → Branch A, Branch B, Branch C

### 2. Document Processing Pipeline
Use when: Processing uploaded files (invoices, receipts, contracts)
[Document Processor] Parse file
  → [LLM] Classify document type
  → [LLM] Extract fields
  → [Human Approval] Review
  → [BO Function] Create record in Fusion

### 3. Lookup → Validate → Act Pattern (Most Common)
Use when: Querying Fusion data and acting on results
[LLM] Extract entity from user input
  → [Code] Build query string
  → [BO Function] Lookup in Fusion
  → [Code] Check result (FOUND/NOT_FOUND)
  → [Switch] Route on result
    → FOUND: [process data] → END
    → NOT_FOUND: [Return] error message

### 4. Three-Way Match / Multi-Step Validation
Use when: Comparing data from multiple sources
[LLM] Parse input → [Code] Build query
  → [BO] Fetch source A → [Code] Check found
  → [Switch] Found?
    → [BO] Fetch source B → [Code] Compare
    → [LLM] Analyze discrepancies
    → [Switch] Match status → route to appropriate action

### 5. RAG-Assisted Reasoning
Use when: Answering questions from knowledge base
[RAG Document Tool] Search knowledge base
  → [LLM] Summarize with citations

### 6. Parallel Multi-Signal Decision
Use when: Multiple independent checks before a decision
[Run in Parallel]
  → Branch 1: Risk check
  → Branch 2: Compliance check
  → Branch 3: Inventory check
→ [LLM] Merge signals and decide

### 7. Self-Correction Loop
Use when: Output quality needs validation
[While Loop]
  → [Perform Step] → [LLM] Evaluate quality
  → [Code] Check if acceptable
  → Continue or exit loop

### Common Node Sequences
- Parse input: LLM (extract) → Code (build query)
- Lookup entity: Code (build query) → BO_FUNCTION (call API) → Code (check result) → Switch (route)
- Human review: LLM (summarize) → Human (approve) → Code (check decision) → Switch (route)
- Notify: Email → Return or END
`;
