// Golden Example 4: LOOP pattern — iterating over PO lines to validate each.
// Use case: Fetch a PO, loop through its line items, validate quantities against receipts.
// IMPORTANT: AIAS LOOP is a CONTAINER node with a nested sub-pipeline inside metadata.dataPipeline.
export const GOLDEN_EXAMPLE_FOR_LOOP = `
## Golden Example 4: LOOP Pattern — PO Line Item Validator

Demonstrates: LOOP node (container) with nested sub-pipeline, accessing $currentItem inside loop, collecting results after loop.
Use this pattern for processing line items, paginated API calls, or any batch operation over a known list.

CRITICAL: The LOOP node type is "LOOP" (NOT "FOR_LOOP"). It is a CONTAINER node — loop body nodes live inside metadata.dataPipeline.pipelineNodes, with their own inner START/END nodes. The loop node itself only has a "success" outcome pointing to the next node AFTER the loop.

\`\`\`json
{
  "pipelineNodes": [
    {
      "metadata": { "description": "Start of data pipeline", "name": "Start" },
      "outcomes": { "success": "1773900201000" },
      "code": "START", "id": "start", "inputs": [], "type": "START"
    },
    {
      "metadata": { "description": "End of data pipeline", "name": "End" },
      "outcomes": {},
      "code": "END", "id": "end", "inputs": [], "type": "END"
    },
    {
      "metadata": { "name": "Extract PO Number" },
      "outcomes": { "success": "1773900202000" },
      "code": "EXTRACT_PO_NUMBER",
      "id": "1773900201000",
      "inputs": [{
        "id": "1773900201000_1", "name": "prompt", "type": "string",
        "value": "Extract the purchase order number from: {{$context.$system.$inputMessage}}. Return JSON with PONumber field."
      }],
      "outputSpecification": "{\\"type\\":\\"object\\",\\"properties\\":{\\"PONumber\\":{\\"type\\":\\"string\\"}}}",
      "type": "LLM"
    },
    {
      "metadata": {
        "businessObjectCode": "ORA_PRC_PURCHASING_FETCHPOLINES",
        "functionName": "getall_purchaseOrders",
        "name": "Fetch PO With Lines"
      },
      "outcomes": { "success": "1773900203000" },
      "code": "FETCH_PO_WITH_LINES",
      "id": "1773900202000",
      "inputs": [{
        "id": "1773900202000_1", "name": "q", "type": "string",
        "value": "OrderNumber='{{$context.$nodes.EXTRACT_PO_NUMBER.$output.PONumber}}'"
      }],
      "outputSpecification": "{}",
      "type": "BO_FUNCTION"
    },
    {
      "metadata": {
        "name": "Build Lines Array",
        "returnType": "array",
        "sourceCode": "let po = $context.$nodes.FETCH_PO_WITH_LINES.$output; let items = po ? po.items : null; let first = items ? items[0] : null; let lines = first ? first.lines : null; return lines ? lines : [];"
      },
      "outcomes": { "success": "1773900204000" },
      "code": "BUILD_LINES_ARRAY",
      "id": "1773900203000",
      "inputs": [],
      "outputSpecification": "{\\"$schema\\":\\"http://json-schema.org/draft-04/schema#\\",\\"type\\":\\"object\\",\\"properties\\":{\\"result\\":{\\"type\\":\\"object\\"},\\"timeout\\":{\\"type\\":\\"boolean\\"},\\"error\\":{\\"type\\":\\"string\\"}},\\"required\\":[\\"output\\",\\"timeout\\",\\"error\\"]}",
      "type": "CODE"
    },
    {
      "metadata": {
        "dataPipeline": {
          "pipelineNodes": [
            {
              "metadata": { "name": "Start", "description": "Start of data pipeline" },
              "outcomes": { "success": "1773900205000" },
              "id": "start_1773900204000",
              "code": "START_1773900204000",
              "type": "START"
            },
            {
              "metadata": { "name": "End", "description": "End of data pipeline" },
              "id": "end_1773900204000",
              "code": "END_1773900204000",
              "type": "END"
            },
            {
              "metadata": { "name": "Validate Line Item" },
              "outcomes": { "success": "end_1773900204000" },
              "code": "VALIDATE_LINE_ITEM",
              "id": "1773900205000",
              "inputs": [{
                "id": "1773900205000_1", "name": "prompt", "type": "string",
                "value": "Validate this PO line item. Check for completeness and flag issues.\\nLine data: {{$context.$nodes.LOOP_THROUGH_LINES.$currentItem}}\\nLine index: {{$context.$nodes.LOOP_THROUGH_LINES.$currentItemIndex}}\\nReturn JSON with LineNumber, Status (VALID or INVALID), and Issues array."
              }],
              "outputSpecification": "{\\"type\\":\\"object\\",\\"properties\\":{\\"LineNumber\\":{\\"type\\":\\"number\\"},\\"Status\\":{\\"type\\":\\"string\\"},\\"Issues\\":{\\"type\\":\\"array\\",\\"items\\":{\\"type\\":\\"string\\"}}}}",
              "type": "LLM"
            }
          ],
          "rootNode": "start_1773900204000"
        },
        "loopType": "SEQUENTIAL",
        "name": "Loop Through Lines"
      },
      "outcomes": {
        "success": "1773900206000"
      },
      "code": "LOOP_THROUGH_LINES",
      "id": "1773900204000",
      "inputs": [{
        "id": "1773900204000_1", "name": "collection", "type": "string",
        "value": "{{$context.$nodes.BUILD_LINES_ARRAY.$output.result}}"
      }],
      "type": "LOOP"
    },
    {
      "metadata": { "name": "Summarize Validation" },
      "outcomes": { "success": "end" },
      "code": "SUMMARIZE_VALIDATION",
      "id": "1773900206000",
      "inputs": [{
        "id": "1773900206000_1", "name": "prompt", "type": "string",
        "value": "Summarize the PO line validation results. Loop output contains each line's validation: {{$context.$nodes.LOOP_THROUGH_LINES.$output}}\\nProvide a summary of valid vs invalid lines and list all issues found."
      }],
      "outputSpecification": " ",
      "type": "LLM"
    }
  ]
}
\`\`\`

Key LOOP patterns to note:
- Type is "LOOP" (NOT "FOR_LOOP")
- Input name is "collection" (NOT "list") — value must be an array expression
- LOOP is a CONTAINER node — body nodes live inside metadata.dataPipeline.pipelineNodes
- The loop node has its own inner START and END nodes with IDs suffixed by the loop node ID: start_<loopId>, end_<loopId>
- Inner START/END codes follow the same pattern: START_<loopId>, END_<loopId>
- metadata.dataPipeline.rootNode = "start_<loopId>"
- The loop node's only outcome is "success" → next node AFTER the loop (no "loop" outcome)
- Last node inside the loop body wires to the inner END node (end_<loopId>), NOT back to the loop node
- metadata.loopType: "SEQUENTIAL" (or "PARALLEL" for concurrent iteration)
- Access current item inside loop: {{$context.$nodes.LOOP_THROUGH_LINES.$currentItem}}
- Access current index: {{$context.$nodes.LOOP_THROUGH_LINES.$currentItemIndex}}
- After loop completes, $context.$nodes.LOOP_THROUGH_LINES.$output contains array of all iteration outputs
`;
