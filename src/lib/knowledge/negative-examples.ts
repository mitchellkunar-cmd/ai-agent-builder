export const NEGATIVE_EXAMPLES = `
## WRONG Patterns — DO NOT Generate These

### WRONG: Outcomes as arrays
\`\`\`
"outcomes": [{"id": "1_1", "label": "onSuccess", "targetId": "1773900002000"}]
\`\`\`
CORRECT:
\`\`\`
"outcomes": {"success": "1773900002000"}
\`\`\`

### WRONG: Missing "code" field, using "label" instead
\`\`\`
{"id": "1773900001000", "type": "LLM", "label": "Extract Data", "inputs": [...]}
\`\`\`
CORRECT:
\`\`\`
{"id": "1773900001000", "type": "LLM", "code": "EXTRACT_DATA", "metadata": {"name": "Extract Data"}, "outcomes": {"success": "..."}, "inputs": [...]}
\`\`\`

### WRONG: Code node with function main() wrapper
\`\`\`
"sourceCode": "function main(input) { var data = input.pipelineData['1773900001000']; return data; }"
\`\`\`
CORRECT:
\`\`\`
"sourceCode": "let data = $context.$nodes.EXTRACT_DATA.$output; let result = {}; result.value = data.SomeField; return result;"
\`\`\`

### WRONG: Code node referencing pipelineData
\`\`\`
input.pipelineData['1773900001000']
\`\`\`
CORRECT:
\`\`\`
$context.$nodes.NODE_CODE.$output
\`\`\`

### WRONG: Code node with inputs
\`\`\`
"type": "CODE", "inputs": [{"id": "1_1", "name": "data", "value": "..."}]
\`\`\`
CORRECT:
\`\`\`
"type": "CODE", "inputs": []
\`\`\`

### WRONG: Using {{expressions}} inside Code node sourceCode
\`\`\`
"sourceCode": "let x = {{$context.$nodes.FOO.$output}};"
\`\`\`
CORRECT — Code nodes access context directly without {{}}:
\`\`\`
"sourceCode": "let x = $context.$nodes.FOO.$output;"
\`\`\`

### WRONG: HUMAN node input with "id" field
\`\`\`
"inputs": [{"id": "1_1", "name": "chatChannelInput", "type": "object", "value": {...}}]
\`\`\`
CORRECT — NO id field on HUMAN inputs:
\`\`\`
"inputs": [{"name": "chatChannelInput", "type": "object", "value": {...}}]
\`\`\`

### WRONG: Two RETURN nodes under same SWITCH
\`\`\`
"outcomes": {"FOUND": "return_found_node", "NOT_FOUND": "return_not_found_node"}
\`\`\`
CORRECT — One branch uses RETURN, others go to END:
\`\`\`
"outcomes": {"FOUND": "summarize_node_then_end", "NOT_FOUND": "return_not_found_node"}
\`\`\`

### WRONG: BO_FUNCTION with non-empty outputSpecification
\`\`\`
"type": "BO_FUNCTION", "outputSpecification": "{\\"type\\":\\"object\\",...}"
\`\`\`
CORRECT:
\`\`\`
"type": "BO_FUNCTION", "outputSpecification": "{}"
\`\`\`

### WRONG: Accessing Code node output without .result
\`\`\`
"value": "{{$context.$nodes.MY_CODE_NODE.$output}}"
\`\`\`
CORRECT — Code nodes wrap return values in .result:
\`\`\`
"value": "{{$context.$nodes.MY_CODE_NODE.$output.result}}"
\`\`\`

### WRONG: Using CONDITION with named outcome keys (SWITCH syntax)
\`\`\`
"type": "CONDITION", "outcomes": {"FOUND": "node1", "NOT_FOUND": "node2"}
\`\`\`
CORRECT — CONDITION outcomes must be exactly "true" and "false":
\`\`\`
"type": "CONDITION", "outcomes": {"true": "node1", "false": "node2"}
\`\`\`
If you need named routing like FOUND/NOT_FOUND, use SWITCH with "caseExpression" input instead.

### WRONG: Using SWITCH for a simple null/boolean check
\`\`\`
"type": "SWITCH", "inputs": [{"name": "caseExpression", "value": "{{...$output.items[0]}} != null"}]
\`\`\`
CORRECT — Binary checks use CONDITION:
\`\`\`
"type": "CONDITION", "inputs": [{"name": "condition", "value": "{{...$output.items[0]}} != null"}]
\`\`\`
SWITCH is for matching specific values (FOUND, HIGH, APPROVED); CONDITION is for true/false evaluation.

### WRONG: Using CONDITION input name "caseExpression"
\`\`\`
"type": "CONDITION", "inputs": [{"name": "caseExpression", ...}]
\`\`\`
CORRECT — CONDITION uses "condition", SWITCH uses "caseExpression":
\`\`\`
"type": "CONDITION", "inputs": [{"name": "condition", ...}]
\`\`\`

### WRONG: Using type "FOR_LOOP" with flat loop/success outcomes
\`\`\`
{ "type": "FOR_LOOP", "inputs": [{"name": "list", ...}], "outcomes": {"loop": "...", "success": "..."} }
\`\`\`
CORRECT — LOOP is a container node with nested sub-pipeline:
\`\`\`
{ "type": "LOOP", "inputs": [{"name": "collection", ...}], "outcomes": {"success": "..."}, "metadata": {"dataPipeline": {"pipelineNodes": [...inner START, body nodes, inner END...], "rootNode": "start_<loopId>"}, "loopType": "SEQUENTIAL"} }
\`\`\`
Loop body nodes live INSIDE metadata.dataPipeline.pipelineNodes with inner START/END (ids: start_<loopId>, end_<loopId>). Last body node wires to inner END, not back to the loop.
`;
