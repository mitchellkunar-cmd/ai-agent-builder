// Golden Example 5: RUN_IN_PARALLEL + CONDITION combo — parallel data fetches then binary decision.
// Use case: Supplier qualification — fetch supplier details, recent POs, and compliance docs in parallel,
// then score the supplier and check if they meet the qualification threshold.
export const GOLDEN_EXAMPLE_PARALLEL_CONDITION = `
## Golden Example 5: RUN_IN_PARALLEL + CONDITION Combo — Supplier Qualification Check

Demonstrates: RUN_IN_PARALLEL for concurrent data fetches, CONDITION for binary pass/fail decision.
Use this pattern when you need multiple independent lookups before making a decision.

\`\`\`json
{
  "pipelineNodes": [
    {
      "metadata": { "description": "Start of data pipeline", "name": "Start" },
      "outcomes": { "success": "1773900301000" },
      "code": "START", "id": "start", "inputs": [], "type": "START"
    },
    {
      "metadata": { "description": "End of data pipeline", "name": "End" },
      "outcomes": {},
      "code": "END", "id": "end", "inputs": [], "type": "END"
    },
    {
      "metadata": { "name": "Extract Supplier Name" },
      "outcomes": { "success": "1773900302000" },
      "code": "EXTRACT_SUPPLIER_NAME",
      "id": "1773900301000",
      "inputs": [{
        "id": "1773900301000_1", "name": "prompt", "type": "string",
        "value": "Extract the supplier name from: {{$context.$system.$inputMessage}}. Return JSON with SupplierName field."
      }],
      "outputSpecification": "{\\"type\\":\\"object\\",\\"properties\\":{\\"SupplierName\\":{\\"type\\":\\"string\\"}}}",
      "type": "LLM"
    },
    {
      "metadata": { "name": "Parallel Supplier Lookups" },
      "outcomes": {
        "branch_1": "1773900303000",
        "branch_2": "1773900304000",
        "success": "1773900305000"
      },
      "code": "PARALLEL_SUPPLIER_LOOKUPS",
      "convergenceTargetId": "1773900305000",
      "id": "1773900302000",
      "inputs": [],
      "type": "RUN_IN_PARALLEL"
    },
    {
      "metadata": {
        "businessObjectCode": "ORA_PRC_SUPPLIER_GETDETAILS",
        "functionName": "getall_suppliers",
        "name": "Fetch Supplier Details"
      },
      "outcomes": { "success": "1773900305000" },
      "code": "FETCH_SUPPLIER_DETAILS",
      "id": "1773900303000",
      "inputs": [{
        "id": "1773900303000_1", "name": "q", "type": "string",
        "value": "Supplier='{{$context.$nodes.EXTRACT_SUPPLIER_NAME.$output.SupplierName}}'"
      }],
      "outputSpecification": "{}",
      "type": "BO_FUNCTION"
    },
    {
      "metadata": {
        "businessObjectCode": "ORA_PRC_PURCHASING_SUPPLIERPOS",
        "functionName": "getall_purchaseOrders",
        "name": "Fetch Supplier POs"
      },
      "outcomes": { "success": "1773900305000" },
      "code": "FETCH_SUPPLIER_POS",
      "id": "1773900304000",
      "inputs": [{
        "id": "1773900304000_1", "name": "q", "type": "string",
        "value": "Supplier='{{$context.$nodes.EXTRACT_SUPPLIER_NAME.$output.SupplierName}}'"
      }],
      "outputSpecification": "{}",
      "type": "BO_FUNCTION"
    },
    {
      "metadata": { "name": "Score Supplier" },
      "outcomes": { "success": "1773900306000" },
      "code": "SCORE_SUPPLIER",
      "id": "1773900305000",
      "inputs": [{
        "id": "1773900305000_1", "name": "prompt", "type": "string",
        "value": "Score this supplier on a scale of 0-100 based on:\\n\\nSupplier Details: {{$context.$nodes.FETCH_SUPPLIER_DETAILS.$output}}\\n\\nRecent PO History: {{$context.$nodes.FETCH_SUPPLIER_POS.$output}}\\n\\nScore criteria: active status (+30), valid sites/contacts (+20), 5+ recent POs (+25), no cancelled POs (+25).\\nReturn JSON with Score (number) and Findings (string summary)."
      }],
      "outputSpecification": "{\\"type\\":\\"object\\",\\"properties\\":{\\"Score\\":{\\"type\\":\\"number\\"},\\"Findings\\":{\\"type\\":\\"string\\"}}}",
      "type": "LLM"
    },
    {
      "metadata": { "name": "Qualification Threshold" },
      "outcomes": {
        "true": "1773900307000",
        "false": "1773900308000"
      },
      "code": "QUALIFICATION_THRESHOLD",
      "convergenceTargetId": "end",
      "id": "1773900306000",
      "inputs": [{
        "id": "1773900306000_1", "name": "condition", "type": "string",
        "value": "{{$context.$nodes.SCORE_SUPPLIER.$output.Score}} >= 70"
      }],
      "type": "CONDITION"
    },
    {
      "metadata": { "name": "Summarize Qualified" },
      "outcomes": { "success": "end" },
      "code": "SUMMARIZE_QUALIFIED",
      "id": "1773900307000",
      "inputs": [{
        "id": "1773900307000_1", "name": "prompt", "type": "string",
        "value": "Supplier QUALIFIED with score {{$context.$nodes.SCORE_SUPPLIER.$output.Score}}/100.\\nFindings: {{$context.$nodes.SCORE_SUPPLIER.$output.Findings}}\\n\\nGenerate a brief qualification summary suitable for procurement records."
      }],
      "outputSpecification": " ",
      "type": "LLM"
    },
    {
      "metadata": { "name": "Return Not Qualified" },
      "outcomes": {},
      "code": "RETURN_NOT_QUALIFIED",
      "convergenceTargetId": "end",
      "id": "1773900308000",
      "inputs": [{
        "id": "1773900308000_1", "name": "returnValue", "type": "string",
        "value": "SUPPLIER_NOT_QUALIFIED"
      }],
      "type": "RETURN"
    }
  ]
}
\`\`\`

Key RUN_IN_PARALLEL + CONDITION patterns to note:
- RUN_IN_PARALLEL: inputs is ALWAYS empty [], outcomes has branch keys + "success" merge point
- convergenceTargetId on the parallel node points to the merge node (SCORE_SUPPLIER)
- Each branch's last node wires its outcome to the convergenceTargetId (1773900305000)
- Both branches run concurrently — no dependency between FETCH_SUPPLIER_DETAILS and FETCH_SUPPLIER_POS
- After convergence, downstream nodes access BOTH branch outputs: $context.$nodes.FETCH_SUPPLIER_DETAILS.$output AND $context.$nodes.FETCH_SUPPLIER_POS.$output
- CONDITION follows the scoring LLM: "Score >= 70" evaluates to true/false
- true branch → LLM summary → END. false branch → RETURN (one RETURN per branching node rule)
- This is the "Parallel Multi-Signal Decision" pattern from the design patterns guide
`;
