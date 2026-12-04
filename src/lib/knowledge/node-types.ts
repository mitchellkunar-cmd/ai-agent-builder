export const NODE_TYPES_REFERENCE = `
## Node Type JSON Structures

### START Node
{
  "metadata": { "description": "Start of data pipeline", "name": "Start" },
  "outcomes": { "success": "<firstNodeId>" },
  "code": "START",
  "id": "start",
  "inputs": [],
  "type": "START"
}
Rules: ID is always literal string "start". outcomes.success points to first real node.

### END Node
{
  "metadata": { "description": "End of data pipeline", "name": "End" },
  "outcomes": {},
  "code": "END",
  "id": "end",
  "inputs": [],
  "type": "END"
}
Rules: ID is always literal string "end". Empty outcomes.

### LLM Node
{
  "metadata": { "name": "Node Name Here" },
  "outcomes": { "success": "<nextNodeId>" },
  "code": "NODE_NAME_HERE",
  "id": "<13-digit-id>",
  "inputs": [
    {
      "id": "<nodeId>_1",
      "name": "prompt",
      "type": "string",
      "value": "Your prompt with {{$context.$nodes.X.$output}} expressions"
    }
  ],
  "outputSpecification": "{ JSON schema string for structured output, or \\" \\" for unstructured }",
  "type": "LLM"
}
Rules: Exactly one input with name "prompt". outputSpecification is a JSON schema as a string for structured output, or " " for free-text output.

### CODE Node
{
  "metadata": {
    "name": "Node Name",
    "returnType": "object",
    "sourceCode": "let x = $context.$nodes.PREV_NODE.$output; let result = {}; result.field = x.value; return result;"
  },
  "outcomes": { "success": "<nextNodeId>" },
  "code": "NODE_NAME",
  "id": "<13-digit-id>",
  "inputs": [],
  "outputSpecification": "{\\n  \\"$schema\\": \\"http://json-schema.org/draft-04/schema#\\",\\n  \\"type\\": \\"object\\",\\n  \\"properties\\": {\\n    \\"result\\": {\\n      \\"type\\": \\"object\\"\\n    },\\n    \\"timeout\\": {\\n      \\"type\\": \\"boolean\\"\\n    },\\n    \\"error\\": {\\n      \\"type\\": \\"string\\"\\n    }\\n  },\\n  \\"required\\": [\\n    \\"output\\",\\n    \\"timeout\\",\\n    \\"error\\"\\n  ]\\n}",
  "type": "CODE"
}
Rules:
- inputs is ALWAYS empty []
- sourceCode must be single-line JavaScript (semicolons, no line breaks)
- returnType: "object", "string", "number", "boolean", "array"
- outputSpecification is ALWAYS the standard result/timeout/error schema shown above
- Access previous node output via: $context.$nodes.NODE_CODE.$output
- Access output.result for Code node results downstream

### BO_FUNCTION Node
{
  "metadata": {
    "businessObjectCode": "ORA_PRC_PURCHASING_LOOKUPPOHEADERID",
    "functionName": "getall_purchaseOrders",
    "name": "Lookup Purchase Order"
  },
  "outcomes": { "success": "<nextNodeId>" },
  "code": "LOOKUP_PURCHASE_ORDER",
  "id": "<13-digit-id>",
  "inputs": [
    {
      "id": "<nodeId>_1",
      "name": "q",
      "type": "string",
      "value": "{{$context.$nodes.BUILD_QUERY.$output.result.queryString}}"
    }
  ],
  "outputSpecification": "{}",
  "type": "BO_FUNCTION"
}
Rules:
- metadata.businessObjectCode must match a BO in dependencies.boFunctionNodes
- functionName is the BO function/scenario name
- Input name matches the BO parameter name (e.g., "q", "purchaseOrderLifeCycleDetails_Id")
- outputSpecification is ALWAYS "{}"
- Optional: metadata.errorNodeId for error fallback routing

### SWITCH Node
{
  "metadata": { "name": "Result Check" },
  "outcomes": {
    "FOUND": "<nodeIdForFound>",
    "NOT_FOUND": "<nodeIdForNotFound>"
  },
  "code": "RESULT_CHECK",
  "convergenceTargetId": "end",
  "id": "<13-digit-id>",
  "inputs": [
    {
      "id": "<nodeId>_1",
      "name": "caseExpression",
      "type": "string",
      "value": "{{$context.$nodes.PREV_CODE_NODE.$output.result}}"
    }
  ],
  "type": "SWITCH"
}
Rules:
- Input name is always "caseExpression"
- Outcome keys are the case values the expression can return
- Each outcome value is a node ID to route to
- convergenceTargetId is where branches reconverge (typically "end")

### CONDITION Node (If/Else)
{
  "metadata": { "name": "Threshold Check" },
  "outcomes": {
    "true": "<trueNodeId>",
    "false": "<falseNodeId>"
  },
  "code": "THRESHOLD_CHECK",
  "convergenceTargetId": "end",
  "id": "<13-digit-id>",
  "inputs": [
    {
      "id": "<nodeId>_1",
      "name": "condition",
      "type": "string",
      "value": "{{$context.$nodes.CHECK_NODE.$output.result}} == \\"true\\""
    }
  ],
  "type": "CONDITION"
}
Rules: Input name is always "condition". Outcomes are exactly "true" and "false".

### RETURN Node
{
  "metadata": { "name": "Return Result" },
  "outcomes": {},
  "code": "RETURN_RESULT",
  "convergenceTargetId": "end",
  "id": "<13-digit-id>",
  "inputs": [
    {
      "id": "<nodeId>_1",
      "name": "returnValue",
      "type": "string",
      "value": "SOME_STATUS_STRING"
    }
  ],
  "type": "RETURN"
}
Rules: Input name is always "returnValue". Empty outcomes. Must have convergenceTargetId.

### EMAIL Node
{
  "metadata": { "name": "Send Notification", "type": "GENERIC" },
  "outcomes": { "success": "<nextNodeId>" },
  "code": "SEND_NOTIFICATION",
  "id": "<13-digit-id>",
  "inputs": [
    { "id": "<id>_1", "name": "toList", "type": "string", "value": "user@example.com" },
    { "id": "<id>_2", "name": "ccList", "type": "string" },
    { "id": "<id>_3", "name": "subject", "type": "string", "value": "Subject" },
    { "id": "<id>_4", "name": "body", "type": "string", "value": "Body text" },
    { "id": "<id>_5", "name": "attachments", "type": "object" }
  ],
  "type": "EMAIL"
}
Rules: Exactly 5 inputs in order: toList, ccList, subject, body, attachments. metadata.type is always "GENERIC".

### HUMAN Node (Human Approval)
{
  "metadata": {
    "channelType": "CHAT",
    "feedbackEnabledFlag": true,
    "maxIterations": 3,
    "name": "Manager Review"
  },
  "outcomes": { "success": "<nextNodeId>" },
  "code": "MANAGER_REVIEW",
  "id": "<13-digit-id>",
  "inputs": [
    {
      "value": {
        "messageTemplate": { "message": "Review and take action." },
        "maxIterationsExceededTemplate": { "message": "Max iterations reached. Escalating." },
        "requestChangeMessage": "Please approve, reject, or request changes."
      },
      "name": "chatChannelInput",
      "type": "object"
    }
  ],
  "type": "HUMAN"
}
Rules:
- Single input with NO "id" field (unique among all node types)
- Input name is "chatChannelInput", type is "object"
- After execution, access: $context.$nodes.CODE.$actionPerformed (APPROVE/REJECT/REQUEST_CHANGES)
- Set humanApprovalFlag: true at top level when workflow contains HUMAN nodes

### LOOP Node (Container)
IMPORTANT: LOOP is a CONTAINER node. Loop body nodes are nested inside metadata.dataPipeline.pipelineNodes with their own inner START/END.
{
  "metadata": {
    "dataPipeline": {
      "pipelineNodes": [
        {
          "metadata": { "name": "Start", "description": "Start of data pipeline" },
          "outcomes": { "success": "<firstBodyNodeId>" },
          "id": "start_<loopId>",
          "code": "START_<loopId>",
          "type": "START"
        },
        {
          "metadata": { "name": "End", "description": "End of data pipeline" },
          "id": "end_<loopId>",
          "code": "END_<loopId>",
          "type": "END"
        },
        ... body nodes here, last one wires success to "end_<loopId>" ...
      ],
      "rootNode": "start_<loopId>"
    },
    "loopType": "SEQUENTIAL",
    "name": "Process Items"
  },
  "outcomes": {
    "success": "<nodeAfterLoop>"
  },
  "code": "PROCESS_ITEMS",
  "id": "<13-digit-id>",
  "inputs": [
    {
      "id": "<nodeId>_1",
      "name": "collection",
      "type": "string",
      "value": "{{$context.$nodes.PREV_NODE.$output.items}}"
    }
  ],
  "type": "LOOP"
}
Rules:
- Type is "LOOP" (NOT "FOR_LOOP")
- Input name is "collection" (NOT "list")
- Loop body nodes live INSIDE metadata.dataPipeline.pipelineNodes
- Inner START/END ids: start_<loopId>, end_<loopId>
- Last body node wires to inner END (end_<loopId>), NOT back to the loop node
- Loop node's only outcome is "success" → node after loop
- metadata.loopType: "SEQUENTIAL" or "PARALLEL"
- Access current item: $context.$nodes.PROCESS_ITEMS.$currentItem

### SET_VARIABLES Node
{
  "metadata": { "name": "Initialize Vars" },
  "outcomes": { "success": "<nextNodeId>" },
  "code": "INITIALIZE_VARS",
  "id": "<13-digit-id>",
  "inputs": [
    {
      "id": "<nodeId>_1",
      "name": "variableName",
      "type": "string",
      "value": "some value or {{expression}}"
    }
  ],
  "type": "SET_VARIABLES"
}

### RUN_IN_PARALLEL Node
{
  "metadata": { "name": "Parallel Checks" },
  "outcomes": {
    "branch_1": "<firstNodeBranch1>",
    "branch_2": "<firstNodeBranch2>",
    "success": "<nodeAfterMerge>"
  },
  "code": "PARALLEL_CHECKS",
  "convergenceTargetId": "<nodeAfterMerge>",
  "id": "<13-digit-id>",
  "inputs": [],
  "type": "RUN_IN_PARALLEL"
}
Rules:
- outcomes has one key per branch (branch_1, branch_2, etc.) plus "success" for the merge point
- convergenceTargetId MUST match the "success" outcome target (where branches reconverge)
- inputs is always empty []
- Each branch runs independently and concurrently
- Last node in each branch wires its outcome to the convergenceTargetId node
- After convergence, access any branch node's output normally: $context.$nodes.NODE_CODE.$output

### WHILE_LOOP Node (26B+, not available in 26A)
{
  "metadata": { "name": "Retry Until Ready" },
  "outcomes": {
    "loop": "<firstNodeInsideLoop>",
    "success": "<nodeAfterLoop>"
  },
  "code": "RETRY_UNTIL_READY",
  "id": "<13-digit-id>",
  "inputs": [
    {
      "id": "<nodeId>_1",
      "name": "condition",
      "type": "string",
      "value": "{{$context.$nodes.CHECK_STATUS.$output.result}} != \\"READY\\""
    }
  ],
  "type": "WHILE_LOOP"
}
Rules:
- outcomes.loop = first node inside the loop body (re-executed each iteration)
- outcomes.success = node after loop exits
- Input "condition" must evaluate to truthy to CONTINUE looping, falsy to EXIT
- NOT available in 26A — use LOOP with pre-built retry array as workaround
- Last node in loop body wires outcome back to the WHILE_LOOP node

### WAIT Node (26B+, not available in 26A)
{
  "metadata": {
    "name": "Wait for Processing",
    "waitTime": 5,
    "loopBackNode": "<nodeCodeToReturnTo>",
    "maxIterations": 3,
    "message": "Waiting for processing to complete..."
  },
  "outcomes": { "success": "<nextNodeId>" },
  "code": "WAIT_FOR_PROCESSING",
  "id": "<13-digit-id>",
  "inputs": [],
  "type": "WAIT"
}
Rules:
- waitTime: minutes to wait (max 60)
- loopBackNode: optional node code to loop back to after wait (polling pattern)
- maxIterations: how many times to loop back (default 0 = no looping)
- Output values: ORA_USER_INPUT_REQUIRED (still waiting/looping), WAIT_TIME_EXPIRED_AND_MAX_ITERATIONS_REACHED (done)
- Polling pattern: [BO Check] → [Condition] → false → [Wait loopBack=BO Check, maxIter=3]
- NOT available in 26A
`;
