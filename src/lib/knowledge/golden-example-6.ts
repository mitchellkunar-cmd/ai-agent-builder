// Golden Example 6: SWITCH + Multiple LOOPs + RAG + BO_FUNCTION combo — Intent classification with 5 branches.
// Use case: Planning Measure Expression Assistant — classify user intent, extract measure names via LLM,
// validate measures against Fusion REST API in loops, retrieve documentation via RAG, build/explain/check expressions.
// TESTED AND CONFIRMED WORKING in Oracle AIAS (April 2026).
export const GOLDEN_EXAMPLE_SWITCH_LOOP_RAG = `
## Golden Example 6: SWITCH + LOOP + RAG + BO_FUNCTION — Planning Measure Expression Assistant

Demonstrates: SWITCH with 5 branches, LOOP containers with nested BO_FUNCTION calls, RAG_DOCUMENT_TOOL for knowledge retrieval,
LLM→Code→Loop→RAG→LLM pipeline pattern, intent classification with structured JSON output.

This is the most complex tested pattern — use it when you need multi-branch routing with data validation loops.

### Architecture Overview

\`\`\`
START → Classify Intent (LLM) → Extract Intent (CODE) → Route By Intent (SWITCH)
  ├── CREATE_EXPRESSION:     LLM extract names → CODE parse array → LOOP(BO lookup) → RAG doc → LLM build → LLM compile
  ├── EXPLAIN_EXPRESSION:    RAG doc → LLM explain
  ├── TROUBLESHOOT:          RAG doc → LLM troubleshoot
  ├── CHECK_MEASURE:         LLM extract names → CODE parse array → LOOP(CODE encode → BO lookup) → LLM format
  └── EXPLAIN_EXISTING:      LLM extract names → CODE parse array → LOOP(CODE encode → BO lookup) → LLM explain
→ END
\`\`\`

### Key Patterns Demonstrated

**1. Intent Classification → SWITCH**
- LLM returns structured JSON: \`{"intent": "CREATE_EXPRESSION"}\`
- CODE node extracts the string value
- SWITCH routes on the extracted string (5 cases, convergence to END)

**2. LLM → CODE Array Extraction (for Loop Collection)**
- LLM extracts measure names: \`{"measureNames": ["name1", "name2"]}\`
- CODE node parses: \`let output = $context.$nodes.LLM_NODE.$output; let names = output ? output.measureNames : []; return names ? names : [];\`
- Loop collection references: \`{{$context.$nodes.CODE_NODE.$output.result}}\`
- IMPORTANT: LLM output needs a CODE intermediary — loop collection cannot directly consume LLM output

**3. LOOP with Nested BO_FUNCTION**
- Loop iterates over measure name array
- Inside loop: CODE node passes \`$currentItem\` to BO parameter
- BO uses LIKE query: \`?q=Name LIKE '%{MeasureName}%'&onlyData=true&limit=500\`
- \`&limit=500\` prevents default 25-record pagination cutoff

**4. RAG_DOCUMENT_TOOL Placement**
- Place AFTER measure validation loop (not before) when building expressions
- LLM then has both validated measure data AND syntax documentation
- Question field: \`{{$context.$system.$inputMessage}}\` for dynamic queries
- Output: \`$output.value\` for answer text, \`$output.citations[0].citedText\` for citations

**5. BO_FUNCTION with isToken Parameter**
- MeasureName parameter: \`isToken: true\` — substituted directly into URL path
- Do NOT manually URL-encode (\`.split(" ").join("%20")\`) — BO handles encoding natively
- Value from loop: \`{{$context.$nodes.LOOP_CODE.$currentItem}}\`

### Critical Lessons Learned (from testing)

1. **Node codes with trailing underscores/prefixes**: AIAS may add underscores to codes (e.g., \`EXTRACT_CHECK_MEASURE_NAME_\`, \`_EXTRACT_CHECK_MEASURE_NAMES_ARRAY\`). Always verify exact code before referencing in expressions.

2. **LLM function grounding**: LLMs will use general knowledge functions (Max, Min, OFFSET, SHIFT) instead of domain-specific ones (Greatest, Least, Lag). Fix by explicitly listing valid functions in the prompt AND stating which functions are NOT valid.

3. **RAG retrieval**: Semantic search may not surface the right document chunks. Place RAG after data validation so the LLM can cross-reference retrieved syntax with actual system data.

4. **Code node restrictions**: No if/else, no for loops, no arrow functions. Single-line semicolon-separated. \`return result;\` not \`return JSON.stringify(result);\`

5. **Loop collection empty string bug**: If the loop collection expression resolves to empty string \`""\`, the BO runs unfiltered and returns the ENTIRE measure catalog (253K+ tokens). Always verify the collection expression matches the exact upstream node code.

### Partial JSON Structure (key nodes only)

\`\`\`json
{
  "pipelineNodes": [
    {
      "metadata": { "name": "Classify Intent" },
      "outcomes": { "success": "<extract_intent_id>" },
      "code": "CLASSIFY_INTENT",
      "id": "<id>",
      "inputs": [{
        "id": "<id>_1", "name": "prompt", "type": "string",
        "value": "Classify the user's request into exactly one of these intents:\\n- CREATE_EXPRESSION\\n- EXPLAIN_EXPRESSION\\n- TROUBLESHOOT_EXPRESSION\\n- CHECK_MEASURE\\n- EXPLAIN_EXISTING_MEASURE\\n\\nUser input: {{$context.$system.$inputMessage}}\\n\\nReturn JSON only: {\\"intent\\": \\"\\"}"
      }],
      "outputSpecification": "{\\"type\\":\\"object\\",\\"properties\\":{\\"intent\\":{\\"type\\":\\"string\\"}}}",
      "type": "LLM"
    },
    {
      "metadata": {
        "name": "Extract Intent",
        "returnType": "string",
        "sourceCode": "let output = $context.$nodes.CLASSIFY_INTENT.$output; let result = output ? output.intent : \\"EXPLAIN_EXPRESSION\\"; return result;"
      },
      "code": "EXTRACT_INTENT",
      "type": "CODE"
    },
    {
      "metadata": { "name": "Route By Intent" },
      "outcomes": {
        "CREATE_EXPRESSION": "<create_branch_first_node>",
        "EXPLAIN_EXPRESSION": "<explain_branch_first_node>",
        "TROUBLESHOOT_EXPRESSION": "<troubleshoot_branch_first_node>",
        "CHECK_MEASURE": "<check_branch_first_node>",
        "EXPLAIN_EXISTING_MEASURE": "<existing_branch_first_node>"
      },
      "code": "ROUTE_BY_INTENT",
      "convergenceTargetId": "end",
      "inputs": [{
        "id": "<id>_1", "name": "caseExpression", "type": "string",
        "value": "{{$context.$nodes.EXTRACT_INTENT.$output.result}}"
      }],
      "type": "SWITCH"
    },
    {
      "metadata": {
        "dataPipeline": {
          "pipelineNodes": [
            {
              "id": "start_<loop_id>", "code": "START_<loop_id>", "type": "START",
              "outcomes": { "success": "<encode_node_id>" }
            },
            {
              "id": "end_<loop_id>", "code": "END_<loop_id>", "type": "END"
            },
            {
              "metadata": {
                "name": "Encode Measure Name",
                "returnType": "object",
                "sourceCode": "let name = $context.$nodes.VALIDATE_MEASURES.$currentItem; let result = {}; result.encodedName = name; return result;"
              },
              "code": "ENCODE_MEASURE_NAME",
              "outcomes": { "success": "<bo_node_id>" },
              "type": "CODE"
            },
            {
              "metadata": {
                "businessObjectCode": "ORA_SCM_SUPPLYCHAI_PLANNINGMEASURE_MKUN",
                "functionName": "getall_planningMeasures",
                "name": "Lookup Measure"
              },
              "code": "LOOKUP_MEASURE",
              "inputs": [{
                "name": "MeasureName", "type": "string",
                "value": "{{$context.$nodes.VALIDATE_MEASURES.$currentItem}}"
              }],
              "outcomes": { "success": "end_<loop_id>" },
              "outputSpecification": "{}",
              "type": "BO_FUNCTION"
            }
          ],
          "rootNode": "start_<loop_id>"
        },
        "loopType": "SEQUENTIAL",
        "name": "Validate Measures"
      },
      "code": "VALIDATE_MEASURES",
      "inputs": [{
        "name": "collection", "type": "string",
        "value": "{{$context.$nodes.EXTRACT_MEASURE_NAMES.$output.result}}"
      }],
      "type": "LOOP"
    },
    {
      "metadata": {
        "name": "RAG Document Tool",
        "toolCode": "ORA_PLANNING_MEASURE_EXPRESSION_DOCUMENT"
      },
      "code": "PLANNING_MEASURE_EXPRESSION_DOCUMENT_V4",
      "inputs": [{
        "name": "question", "type": "string",
        "value": "{{$context.$system.$inputMessage}}"
      }],
      "outputSpecification": "{\\"title\\":\\"AnswerWithCitations\\",\\"type\\":\\"object\\",\\"properties\\":{\\"value\\":{\\"type\\":\\"string\\"},\\"citations\\":{\\"type\\":\\"array\\",\\"items\\":{\\"type\\":\\"object\\",\\"properties\\":{\\"citedText\\":{\\"type\\":\\"string\\"}}}}}}",
      "type": "RAG_DOCUMENT_TOOL"
    }
  ]
}
\`\`\`

### Full Tested JSON
The complete importable JSON is at: \`agents/planning-measure-expression/PLANNING_MEASURE_EXPRESSION_WF_TER.json\` in the training repo.

### BO Dependency
\`\`\`json
{
  "ObjectCode": "ORA_SCM_SUPPLYCHAI_PLANNINGMEASURE_MKUN",
  "Family": "SCM",
  "Product": "SUPPLY_CHAIN_PLANNING",
  "ObjectSource": "ADF_BC",
  "RestResourcePath": "/fscmRestApi/resources/11.13.18.05/planningMeasures",
  "ObjectDisplayName": "Planning Measure Expression MKUN",
  "tools": [{
    "name": "getall_planningMeasures",
    "operationType": "GET",
    "resourcePath": "/fscmRestApi/resources/11.13.18.05/planningMeasures?q=Name LIKE '%{MeasureName}%'&onlyData=true&limit=500",
    "parameterDefinitions": [
      { "name": "MeasureName", "dataType": "string", "isToken": true }
    ]
  }]
}
\`\`\`
`;
