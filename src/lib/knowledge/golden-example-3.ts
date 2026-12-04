// Golden Example 3: CONDITION node pattern — binary branching on a threshold check.
// Use case: Check inventory on-hand quantity and trigger reorder if below minimum.
export const GOLDEN_EXAMPLE_CONDITION = `
## Golden Example 3: CONDITION Pattern — Inventory Reorder Check

Demonstrates: CONDITION node for binary true/false branching, LLM extraction, BO lookup, threshold evaluation.
Use this pattern whenever a workflow needs a simple yes/no decision (null checks, threshold checks, boolean evaluations).

\`\`\`json
{
  "pipelineNodes": [
    {
      "metadata": { "description": "Start of data pipeline", "name": "Start" },
      "outcomes": { "success": "1773900101000" },
      "code": "START", "id": "start", "inputs": [], "type": "START"
    },
    {
      "metadata": { "description": "End of data pipeline", "name": "End" },
      "outcomes": {},
      "code": "END", "id": "end", "inputs": [], "type": "END"
    },
    {
      "metadata": { "name": "Extract Item Details" },
      "outcomes": { "success": "1773900102000" },
      "code": "EXTRACT_ITEM_DETAILS",
      "id": "1773900101000",
      "inputs": [{
        "id": "1773900101000_1", "name": "prompt", "type": "string",
        "value": "Extract the item number and organization from: {{$context.$system.$inputMessage}}. Return JSON with ItemNumber and OrganizationId fields."
      }],
      "outputSpecification": "{\\"type\\":\\"object\\",\\"properties\\":{\\"ItemNumber\\":{\\"type\\":\\"string\\"},\\"OrganizationId\\":{\\"type\\":\\"string\\"}}}",
      "type": "LLM"
    },
    {
      "metadata": {
        "name": "Build Inventory Query",
        "returnType": "object",
        "sourceCode": "let item = $context.$nodes.EXTRACT_ITEM_DETAILS.$output; let result = {}; result.queryString = \\"ItemNumber='\\" + item.ItemNumber + \\"';OrganizationId=\\" + item.OrganizationId; return result;"
      },
      "outcomes": { "success": "1773900103000" },
      "code": "BUILD_INVENTORY_QUERY",
      "id": "1773900102000",
      "inputs": [],
      "outputSpecification": "{\\"$schema\\":\\"http://json-schema.org/draft-04/schema#\\",\\"type\\":\\"object\\",\\"properties\\":{\\"result\\":{\\"type\\":\\"object\\"},\\"timeout\\":{\\"type\\":\\"boolean\\"},\\"error\\":{\\"type\\":\\"string\\"}},\\"required\\":[\\"output\\",\\"timeout\\",\\"error\\"]}",
      "type": "CODE"
    },
    {
      "metadata": {
        "businessObjectCode": "ORA_SCM_INVENTORY_ONHANDBALANCES",
        "functionName": "getall_inventoryOnhandBalances",
        "name": "Lookup On Hand Balance"
      },
      "outcomes": { "success": "1773900104000" },
      "code": "LOOKUP_ON_HAND_BALANCE",
      "id": "1773900103000",
      "inputs": [{
        "id": "1773900103000_1", "name": "q", "type": "string",
        "value": "{{$context.$nodes.BUILD_INVENTORY_QUERY.$output.result.queryString}}"
      }],
      "outputSpecification": "{}",
      "type": "BO_FUNCTION"
    },
    {
      "metadata": { "name": "Stock Level Check" },
      "outcomes": {
        "true": "1773900105000",
        "false": "1773900106000"
      },
      "code": "STOCK_LEVEL_CHECK",
      "convergenceTargetId": "end",
      "id": "1773900104000",
      "inputs": [{
        "id": "1773900104000_1", "name": "condition", "type": "string",
        "value": "{{$context.$nodes.LOOKUP_ON_HAND_BALANCE.$output.items[0].StockingOnhandQuantity}} < 100"
      }],
      "type": "CONDITION"
    },
    {
      "metadata": { "name": "Send Reorder Alert", "type": "GENERIC" },
      "outcomes": { "success": "end" },
      "code": "SEND_REORDER_ALERT",
      "id": "1773900105000",
      "inputs": [
        { "id": "1773900105000_1", "name": "toList", "type": "string", "value": "buyer@company.com" },
        { "id": "1773900105000_2", "name": "ccList", "type": "string" },
        { "id": "1773900105000_3", "name": "subject", "type": "string", "value": "Reorder Alert: {{$context.$nodes.EXTRACT_ITEM_DETAILS.$output.ItemNumber}}" },
        { "id": "1773900105000_4", "name": "body", "type": "string", "value": "On-hand quantity is below minimum threshold. Current stock: {{$context.$nodes.LOOKUP_ON_HAND_BALANCE.$output.items[0].StockingOnhandQuantity}}. Please initiate reorder." },
        { "id": "1773900105000_5", "name": "attachments", "type": "object" }
      ],
      "type": "EMAIL"
    },
    {
      "metadata": { "name": "Return Adequate Stock" },
      "outcomes": {},
      "code": "RETURN_ADEQUATE_STOCK",
      "convergenceTargetId": "end",
      "id": "1773900106000",
      "inputs": [{
        "id": "1773900106000_1", "name": "returnValue", "type": "string",
        "value": "STOCK_ADEQUATE"
      }],
      "type": "RETURN"
    }
  ]
}
\`\`\`

Key CONDITION patterns to note:
- Input name is "condition" (NOT "caseExpression" — that's SWITCH)
- Outcome keys are exactly "true" and "false" (NOT custom labels)
- Condition expression evaluates to truthy/falsy: \`StockingOnhandQuantity < 100\`
- true branch → Email alert → END. false branch → RETURN (only one RETURN allowed per branching node)
- Use CONDITION for binary decisions: null checks, threshold checks, comparisons
- Use SWITCH instead when you need to route on specific named values (FOUND, HIGH, APPROVED, etc.)
`;
