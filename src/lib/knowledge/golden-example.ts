// A minimal but complete example of a working AIAS workflow agent.
// This PO Status Checker has been tested and confirmed importable.
// The model should reference this structure when generating new agents.
export const GOLDEN_EXAMPLE = `
## Golden Example: Working PO Status Checker (tested, importable)

This is a REAL working agent. Match this structure exactly.

\`\`\`json
{
  "Specification": {
    "dataPipeline": {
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
          "metadata": { "name": "Extract PO Number" },
          "outcomes": { "success": "1773900002000" },
          "code": "EXTRACT_PO_NUMBER",
          "id": "1773900001000",
          "inputs": [{
            "id": "1773900001000_1", "name": "prompt", "type": "string",
            "value": "Extract the purchase order number from: {{$context.$system.$inputMessage}}. Return JSON with PONumber field."
          }],
          "outputSpecification": "{\\"type\\":\\"object\\",\\"properties\\":{\\"PONumber\\":{\\"type\\":\\"string\\"}}}",
          "type": "LLM"
        },
        {
          "metadata": {
            "name": "Build PO Query",
            "returnType": "object",
            "sourceCode": "let po = $context.$nodes.EXTRACT_PO_NUMBER.$output.PONumber; let result = {}; result.queryString = po ? \\"OrderNumber='\\" + po + \\"'\\" : null; return result;"
          },
          "outcomes": { "success": "1773900003000" },
          "code": "BUILD_PO_QUERY",
          "id": "1773900002000",
          "inputs": [],
          "outputSpecification": "{\\"$schema\\":\\"http://json-schema.org/draft-04/schema#\\",\\"type\\":\\"object\\",\\"properties\\":{\\"result\\":{\\"type\\":\\"object\\"},\\"timeout\\":{\\"type\\":\\"boolean\\"},\\"error\\":{\\"type\\":\\"string\\"}},\\"required\\":[\\"output\\",\\"timeout\\",\\"error\\"]}",
          "type": "CODE"
        },
        {
          "metadata": {
            "businessObjectCode": "ORA_PRC_PURCHASING_POSTATUSLOOKUP",
            "functionName": "getall_purchaseOrders",
            "name": "Lookup Purchase Order"
          },
          "outcomes": { "success": "1773900004000" },
          "code": "LOOKUP_PURCHASE_ORDER",
          "id": "1773900003000",
          "inputs": [{
            "id": "1773900003000_1", "name": "q", "type": "string",
            "value": "{{$context.$nodes.BUILD_PO_QUERY.$output.result.queryString}}"
          }],
          "outputSpecification": "{}",
          "type": "BO_FUNCTION"
        },
        {
          "metadata": {
            "name": "Check PO Found",
            "returnType": "string",
            "sourceCode": "let output = $context.$nodes.LOOKUP_PURCHASE_ORDER.$output; let items = output ? output.items : null; let first = items ? items[0] : null; return first ? \\"FOUND\\" : \\"NOT_FOUND\\";"
          },
          "outcomes": { "success": "1773900005000" },
          "code": "CHECK_PO_FOUND",
          "id": "1773900004000",
          "inputs": [],
          "outputSpecification": "{\\"$schema\\":\\"http://json-schema.org/draft-04/schema#\\",\\"type\\":\\"object\\",\\"properties\\":{\\"result\\":{\\"type\\":\\"object\\"},\\"timeout\\":{\\"type\\":\\"boolean\\"},\\"error\\":{\\"type\\":\\"string\\"}},\\"required\\":[\\"output\\",\\"timeout\\",\\"error\\"]}",
          "type": "CODE"
        },
        {
          "metadata": { "name": "PO Found Check" },
          "outcomes": { "FOUND": "1773900006000", "NOT_FOUND": "1773900007000" },
          "code": "PO_FOUND_CHECK",
          "convergenceTargetId": "end",
          "id": "1773900005000",
          "inputs": [{
            "id": "1773900005000_1", "name": "caseExpression", "type": "string",
            "value": "{{$context.$nodes.CHECK_PO_FOUND.$output.result}}"
          }],
          "type": "SWITCH"
        },
        {
          "metadata": { "name": "Summarize PO Status" },
          "outcomes": { "success": "end" },
          "code": "SUMMARIZE_PO_STATUS",
          "id": "1773900006000",
          "inputs": [{
            "id": "1773900006000_1", "name": "prompt", "type": "string",
            "value": "Summarize PO status: {{$context.$nodes.LOOKUP_PURCHASE_ORDER.$output}}"
          }],
          "outputSpecification": " ",
          "type": "LLM"
        },
        {
          "metadata": { "name": "Return Not Found" },
          "outcomes": {},
          "code": "RETURN_NOT_FOUND",
          "convergenceTargetId": "end",
          "id": "1773900007000",
          "inputs": [{
            "id": "1773900007000_1", "name": "returnValue", "type": "string",
            "value": "PO_NOT_FOUND"
          }],
          "type": "RETURN"
        }
      ],
      "rootNode": "start",
      "variables": [],
      "errorHandlers": [{ "type": "EMAIL", "inputs": [{ "name": "toList", "type": "string", "value": "" }, { "name": "ccList", "type": "string", "value": "" }, { "name": "subject", "type": "string", "value": "" }, { "name": "body", "type": "string", "value": "" }] }]
    },
    "jsonSchemaName": "Workflow.spec",
    "jsonSchemaVersion": "1",
    "inputs": [],
    "outputSpecification": " ",
    "agentsValueMappings": [],
    "humanApprovalFlag": false,
    "triggers": [{ "type": "REST", "inputs": [] }],
    "chatExpTPFileUploadEnabledFlag": false,
    "chatExpThirdPartyDetails": [],
    "policyIds": []
  },
  "dependencies": {
    "boFunctionNodes": [{
      "ObjectProperties": {
        "jsonSchemaName": "SupportedBusinessObject.objectProperties",
        "jsonSchemaVersion": 1,
        "tools": [{
          "bodyTemplate": "",
          "description": "Get all purchase orders",
          "id": 0, "isNew": true,
          "name": "getall_purchaseOrders",
          "operationType": "GET",
          "parameterDefinitions": [{ "dataType": "string", "description": "Query filter", "id": 1, "isToken": true, "name": "q" }],
          "resourcePath": "/fscmRestApi/resources/11.13.18.05/purchaseOrders?q={q}",
          "resourceType": "ADF_BC_FIXED_QUERY",
          "sampleQueries": [],
          "type": "BUS_OBJECT",
          "useNativeAuthentication": true
        }]
      },
      "ObjectCode": "ORA_PRC_PURCHASING_POSTATUSLOOKUP",
      "Family": "PRC", "Product": "PURCHASING", "ObjectSource": "ADF_BC",
      "Category": null,
      "RestResourcePath": "/fscmRestApi/resources/11.13.18.05/purchaseOrders",
      "RestResourceIdentifier": "identifier_not_known",
      "RestSupportedOperations": "{\\"allowedOperations\\": {\\"GET\\": true, \\"POST\\": true, \\"PATCH\\": true, \\"DELETE\\": true}}",
      "ParentSupptObjectId": null, "MandatoryFlag": false, "SeededFlag": false,
      "ObjectDisplayName": "PO Status Lookup",
      "Name": "PO Status Lookup",
      "Description": "Look up purchase order by OrderNumber",
      "CreatedBy": "SCM_IMPL",
      "CreationDate": "2026-03-25T00:00:00.000+00:00"
    }],
    "agentNodes": [], "workflowNodes": [], "documentProcessorNodes": [],
    "ragDocumentToolNodes": [], "toolNodes": [], "externalRestNodes": []
  },
  "WorkflowCode": "PO_STATUS_CHECKER",
  "Name": "PO Status Checker",
  "Description": "Checks purchase order status by number",
  "Family": "PRC", "Product": "PURCHASING",
  "HiddenFlag": false, "UseCaseId": "NA", "SourceWorkflowId": null,
  "AccessModifier": "public",
  "StartQuestionOne": null, "StartQuestionTwo": null, "StartQuestionThree": null,
  "FollowUpPromptEnabledFlag": false,
  "FollowUpPrompt": "Based on the following conversion: $param.system_context.chat_history generate $param.system_context.number_of_follow_up_questions\\nfollow up questions only while strictly adhering to the JSON Schema format mentioned below. Remove the \\\`\\\`\\\`json markdown from the output.\\nHere is the JSON Schema format the output should adhere to:\\n[{\\"question\\": \\"\\"}, {\\"question\\": \\"\\"}, {\\"question\\": \\"\\"}",
  "Architecture": "data_pipeline",
  "MaximumInteractions": null, "StartAgentId": null,
  "agents": [], "agentMappings": [],
  "partnerMetadata": { "Description": "PO Status Checker", "Name": "Mitch Kunar" }
}
\`\`\`

Key patterns to note:
- START id is always "start" (string), END id is always "end"
- CODE nodes: inputs is ALWAYS [], sourceCode in metadata, standard outputSpecification with result/timeout/error
- CODE node output accessed via $output.result (not $output directly)
- BO_FUNCTION: outputSpecification is always "{}"
- SWITCH: convergenceTargetId required, caseExpression input, outcome keys match Code node return values
- RETURN: convergenceTargetId required, empty outcomes {}
- LLM with structured output: outputSpecification is a JSON schema string
- LLM with free text: outputSpecification is " " (single space)
- One FOUND branch goes to LLM → END, one NOT_FOUND branch goes to RETURN (never two RETURNs under same Switch)
- BO dependency ObjectCode matches metadata.businessObjectCode in the node
`;
