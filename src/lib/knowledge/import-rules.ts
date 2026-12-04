export const IMPORT_RULES = `
## AIAS Import Rules & Constraints (CRITICAL)

### Rule 1: Must Use Real Export as Base
Hand-written JSON from scratch creates an empty canvas on import. You MUST start from the base template provided and replace pipelineNodes and dependencies. The outer structure (Specification wrapper, triggers, chatExpTPFileUploadEnabledFlag, etc.) must come from a real export.

### Rule 2: No Two Returns Under Same Switch
This is the most common import failure:
- INVALID: Switch → FOUND: Return / NOT_FOUND: Return (silently fails)
- INVALID: Switch → FOUND: LLM → Return / NOT_FOUND: Return (silently fails)
- VALID: Switch → FOUND: LLM → END / NOT_FOUND: Return (works)
- VALID: Switch → FOUND: Email → Return / NOT_FOUND: LLM → END (works)
Only ONE branch of a Switch can end with a RETURN node. Other branches must route to END or continue the chain.

### Rule 3: BOs Auto-Create or Overwrite
- New ObjectCode in dependencies → AIAS creates the BO automatically on import
- Existing ObjectCode → AIAS OVERWRITES the existing BO (dangerous, can break other agents)
- ALWAYS use unique ObjectCodes for generated BOs (prefix with project name)

### Rule 4: What Does NOT Import (Must Configure Manually)
- Variables initial values (define in JSON but set values post-import)
- Triggers configuration (email account, schedule cron, webhook URL)
- LLM Provider selection (set at the Agent Team level, NOT per-node)
- Security Roles
- Error Handler email addresses
- BO field definitions (user must "Add Fields from Specification" post-import)

### Rule 5: Node Ordering
Nodes cannot be rearranged after creation in AIAS. The order in pipelineNodes array determines canvas order. Plan sequence carefully.

### Rule 6: convergenceTargetId
Required on SWITCH, CONDITION, and RETURN nodes. Typically set to "end". This tells AIAS where branches reconverge.

### Rule 7: ID Format
- START node: id = "start" (string)
- END node: id = "end" (string)
- All other nodes: 13-digit number as string (e.g., "1773800001000")
- Input IDs: "<nodeId>_<sequence>" (e.g., "1773800001000_1")
- Generate IDs sequentially: 1773800001000, 1773800002000, 1773800003000, etc.

### Rule 8: Node Code Naming
Convert node name to UPPER_SNAKE_CASE:
- "Extract PO Number" → EXTRACT_PO_NUMBER
- "Lookup Purchase Order" → LOOKUP_PURCHASE_ORDER
- Codes must be unique within the workflow
`;
