// Second golden example: branching workflow with SWITCH, HUMAN approval, EMAIL.
// This covers patterns not shown in the linear PO Status Checker example.
export const GOLDEN_EXAMPLE_BRANCHING = `
## Golden Example 2: Branching Workflow with Human Approval (tested pattern)

Key patterns: SWITCH routing, HUMAN approval, EMAIL notification, nested Switch after approval.
Match this structure for any workflow with approval flows.

\`\`\`json
{
  "pipelineNodes": [
    {
      "metadata": { "description": "Start of data pipeline", "name": "Start" },
      "outcomes": { "success": "1773900001000" },
      "code": "START", "id": "start", "inputs": [], "type": "START"
    },
    {
      "metadata": { "description": "End of data pipeline", "name": "End" },
      "outcomes": {},
      "code": "END", "id": "end", "inputs": [], "type": "END"
    },
    {
      "metadata": { "name": "Classify Severity" },
      "outcomes": { "success": "1773900002000" },
      "code": "CLASSIFY_SEVERITY",
      "id": "1773900001000",
      "inputs": [{ "id": "1773900001000_1", "name": "prompt", "type": "string", "value": "Classify the severity. Return JSON with Severity field." }],
      "outputSpecification": "{\\"type\\":\\"object\\",\\"properties\\":{\\"Severity\\":{\\"type\\":\\"string\\"}}}",
      "type": "LLM"
    },
    {
      "metadata": { "name": "Severity Route" },
      "outcomes": { "HIGH": "1773900003000", "MEDIUM": "1773900005000", "LOW": "1773900007000" },
      "code": "SEVERITY_ROUTE",
      "convergenceTargetId": "end",
      "id": "1773900002000",
      "inputs": [{ "id": "1773900002000_1", "name": "caseExpression", "type": "string", "value": "{{$context.$nodes.CLASSIFY_SEVERITY.$output.Severity}}" }],
      "type": "SWITCH"
    },
    {
      "metadata": { "name": "Generate High Report" },
      "outcomes": { "success": "1773900004000" },
      "code": "GENERATE_HIGH_REPORT",
      "id": "1773900003000",
      "inputs": [{ "id": "1773900003000_1", "name": "prompt", "type": "string", "value": "Generate urgent report." }],
      "outputSpecification": " ",
      "type": "LLM"
    },
    {
      "metadata": { "channelType": "CHAT", "feedbackEnabledFlag": true, "maxIterations": 3, "name": "Manager Review" },
      "outcomes": { "success": "1773900008000" },
      "code": "MANAGER_REVIEW",
      "id": "1773900004000",
      "inputs": [{
        "value": {
          "messageTemplate": { "message": "Review and approve or reject." },
          "maxIterationsExceededTemplate": { "message": "Max iterations reached. Escalating." },
          "requestChangeMessage": "Please approve or reject."
        },
        "name": "chatChannelInput",
        "type": "object"
      }],
      "type": "HUMAN"
    },
    {
      "metadata": { "name": "Generate Medium Report" },
      "outcomes": { "success": "1773900006000" },
      "code": "GENERATE_MEDIUM_REPORT",
      "id": "1773900005000",
      "inputs": [{ "id": "1773900005000_1", "name": "prompt", "type": "string", "value": "Generate standard report." }],
      "outputSpecification": " ",
      "type": "LLM"
    },
    {
      "metadata": { "name": "Email Analyst", "type": "GENERIC" },
      "outcomes": { "success": "end" },
      "code": "EMAIL_ANALYST",
      "id": "1773900006000",
      "inputs": [
        { "id": "1773900006000_1", "name": "toList", "type": "string", "value": "analyst@company.com" },
        { "id": "1773900006000_2", "name": "ccList", "type": "string" },
        { "id": "1773900006000_3", "name": "subject", "type": "string", "value": "Report Ready" },
        { "id": "1773900006000_4", "name": "body", "type": "string", "value": "{{$context.$nodes.GENERATE_MEDIUM_REPORT.$output}}" },
        { "id": "1773900006000_5", "name": "attachments", "type": "object" }
      ],
      "type": "EMAIL"
    },
    {
      "metadata": { "name": "Summarize Low" },
      "outcomes": { "success": "end" },
      "code": "SUMMARIZE_LOW",
      "id": "1773900007000",
      "inputs": [{ "id": "1773900007000_1", "name": "prompt", "type": "string", "value": "Summarize low severity findings." }],
      "outputSpecification": " ",
      "type": "LLM"
    },
    {
      "metadata": { "name": "Check Approval", "returnType": "string", "sourceCode": "let action = $context.$nodes.MANAGER_REVIEW.$actionPerformed; return action === 'APPROVE' ? 'APPROVED' : 'REJECTED';" },
      "outcomes": { "success": "1773900009000" },
      "code": "CHECK_APPROVAL",
      "id": "1773900008000",
      "inputs": [],
      "outputSpecification": "{\\"$schema\\":\\"http://json-schema.org/draft-04/schema#\\",\\"type\\":\\"object\\",\\"properties\\":{\\"result\\":{\\"type\\":\\"object\\"},\\"timeout\\":{\\"type\\":\\"boolean\\"},\\"error\\":{\\"type\\":\\"string\\"}},\\"required\\":[\\"output\\",\\"timeout\\",\\"error\\"]}",
      "type": "CODE"
    },
    {
      "metadata": { "name": "Approval Decision" },
      "outcomes": { "APPROVED": "1773900010000", "REJECTED": "1773900011000" },
      "code": "APPROVAL_DECISION",
      "convergenceTargetId": "end",
      "id": "1773900009000",
      "inputs": [{ "id": "1773900009000_1", "name": "caseExpression", "type": "string", "value": "{{$context.$nodes.CHECK_APPROVAL.$output.result}}" }],
      "type": "SWITCH"
    },
    {
      "metadata": { "name": "Email Manager", "type": "GENERIC" },
      "outcomes": { "success": "end" },
      "code": "EMAIL_MANAGER",
      "id": "1773900010000",
      "inputs": [
        { "id": "1773900010000_1", "name": "toList", "type": "string", "value": "manager@company.com" },
        { "id": "1773900010000_2", "name": "ccList", "type": "string" },
        { "id": "1773900010000_3", "name": "subject", "type": "string", "value": "Approved" },
        { "id": "1773900010000_4", "name": "body", "type": "string", "value": "Approved by manager." },
        { "id": "1773900010000_5", "name": "attachments", "type": "object" }
      ],
      "type": "EMAIL"
    },
    {
      "metadata": { "name": "Return Rejected" },
      "outcomes": {},
      "code": "RETURN_REJECTED",
      "convergenceTargetId": "end",
      "id": "1773900011000",
      "inputs": [{ "id": "1773900011000_1", "name": "returnValue", "type": "string", "value": "REJECTED" }],
      "type": "RETURN"
    }
  ]
}
\`\`\`

Key patterns:
- SWITCH outcomes are an OBJECT {"HIGH": "nodeId", "MEDIUM": "nodeId"} — NEVER an array
- HUMAN node input has NO "id" field — only "value", "name", "type"
- After HUMAN: Code node reads $context.$nodes.MANAGER_REVIEW.$actionPerformed
- Code node output accessed as $output.result in the Switch caseExpression
- APPROVED branch → Email → END. REJECTED branch → RETURN. Only ONE Return per Switch.
- EMAIL has exactly 5 inputs: toList, ccList, subject, body, attachments
- EMAIL metadata.type is always "GENERIC"
- All SWITCH and RETURN nodes have convergenceTargetId: "end"
`;
