export const BASE_TEMPLATE =
{
  "Specification": {
    "dataPipeline": {
      "pipelineNodes": [
        {
          "metadata": {
            "description": "Start of data pipeline",
            "name": "Start"
          },
          "outcomes": {
            "success": "1773670421698"
          },
          "code": "START",
          "id": "start",
          "inputs": [],
          "type": "START"
        },
        {
          "metadata": {
            "description": "End of data pipeline",
            "name": "End"
          },
          "outcomes": {},
          "code": "END",
          "id": "end",
          "inputs": [],
          "type": "END"
        },
        {
          "metadata": {
            "name": "Extract Email Attachment",
            "returnType": "object",
            "sourceCode": "let result = {}; result.source = \"EMAIL\"; result.subject = \"No subject\"; result.hasAttachment =\n  false; result.attachmentContent = null; return result;"
          },
          "outcomes": {
            "success": "1773670629768"
          },
          "code": "EXTRACT_EMAIL_ATTACHMENT",
          "id": "1773670421698",
          "inputs": [],
          "outputSpecification": "{\n  \"$schema\": \"http://json-schema.org/draft-04/schema#\",\n  \"type\": \"object\",\n  \"properties\": {\n    \"result\": {\n      \"type\": \"object\"\n    },\n    \"timeout\": {\n      \"type\": \"boolean\"\n    },\n    \"error\": {\n      \"type\": \"string\"\n    }\n  },\n  \"required\": [\n    \"output\",\n    \"timeout\",\n    \"error\"\n  ]\n}",
          "type": "CODE"
        },
        {
          "metadata": {
            "name": "Validate and Normalize Invoice"
          },
          "outcomes": {
            "success": "1773671552201"
          },
          "code": "VALIDATE_AND_NORMALIZE_INVOICE",
          "id": "1773670629768",
          "inputs": [
            {
              "id": "1773670629771_1",
              "name": "prompt",
              "type": "string",
              "value": "Validate and normalize the invoice data. Input:\n  {{$context.$system.$inputMessage}}. Return JSON matching the output\n  specification."
            }
          ],
          "outputSpecification": " {\n      \"type\": \"object\",\n      \"properties\": {\n          \"InvoiceNumber\": { \"type\": \"string\" },\n          \"InvoiceDate\": { \"type\": \"string\" },\n          \"SupplierName\": { \"type\": \"string\" },\n          \"PONumber\": { \"type\": \"string\" },\n          \"Currency\": { \"type\": \"string\" },\n          \"TotalAmount\": { \"type\": \"number\" },\n          \"Lines\": {\n              \"type\": \"array\",\n              \"items\": {\n                  \"type\": \"object\",\n                  \"properties\": {\n                      \"LineNumber\": { \"type\": \"number\" },\n                      \"Description\": { \"type\": \"string\" },\n                      \"Quantity\": { \"type\": \"number\" },\n                      \"UnitPrice\": { \"type\": \"number\" },\n                      \"Amount\": { \"type\": \"number\" }\n                  }\n              }\n          }\n      }\n  }",
          "type": "LLM"
        },
        {
          "metadata": {
            "name": "Build Lifecycle Lookup",
            "returnType": "object",
            "sourceCode": "let invoice = $context.$nodes.VALIDATE_AND_NORMALIZE_INVOICE.$output; let po =\n  invoice.PONumber; let supplier = invoice.SupplierName; let result = {};\n  result.poNumber = po ? po : null; result.supplierName = supplier ? supplier :\n  null; result.lookupStrategy = po ? \"DIRECT_PO_NUMBER\" : \"SUPPLIER_AMOUNT_SEARCH\";\n   result.queryString = po ? \"OrderNumber='\" + po + \"'\" : null; return result;"
          },
          "outcomes": {
            "success": "1773688645328"
          },
          "code": "BUILD_LIFECYCLE_LOOKUP",
          "id": "1773671552201",
          "inputs": [],
          "outputSpecification": "{\n  \"$schema\": \"http://json-schema.org/draft-04/schema#\",\n  \"type\": \"object\",\n  \"properties\": {\n    \"result\": {\n      \"type\": \"object\"\n    },\n    \"timeout\": {\n      \"type\": \"boolean\"\n    },\n    \"error\": {\n      \"type\": \"string\"\n    }\n  },\n  \"required\": [\n    \"output\",\n    \"timeout\",\n    \"error\"\n  ]\n}",
          "type": "CODE"
        },
        {
          "metadata": {
            "businessObjectCode": "ORA_PRC_PURCHASING_FETCHPOLIFECYCLEDETAILS",
            "errorNodeId": "1773672672762",
            "functionName": "get_purchaseOrderLifeCycleDetails",
            "name": "Fetch PO Lifecycle Details"
          },
          "outcomes": {
            "success": "1773672672762"
          },
          "code": "FETCH_PO_LIFECYCLE_DETAILS",
          "id": "1773672086124",
          "inputs": [
            {
              "id": "1773672113322_1",
              "name": "purchaseOrderLifeCycleDetails_Id",
              "type": "string",
              "value": "{{$context.$nodes.EXTRACT_PO_HEADER_ID.$output.result}}"
            }
          ],
          "outputSpecification": "{}",
          "type": "BO_FUNCTION"
        },
        {
          "metadata": {
            "name": "Check PO Result",
            "returnType": "string",
            "sourceCode": "let output = $context.$nodes.LOOKUP_PO_HEADER_ID.$output; let items = output ?\n  output.items : null; return items ? \"FOUND\" : \"NOT_FOUND\";"
          },
          "outcomes": {
            "success": "1773672939363"
          },
          "code": "CHECK_PO_RESULT",
          "id": "1773672672762",
          "inputs": [],
          "outputSpecification": "{\n  \"$schema\": \"http://json-schema.org/draft-04/schema#\",\n  \"type\": \"object\",\n  \"properties\": {\n    \"result\": {\n      \"type\": \"object\"\n    },\n    \"timeout\": {\n      \"type\": \"boolean\"\n    },\n    \"error\": {\n      \"type\": \"string\"\n    }\n  },\n  \"required\": [\n    \"output\",\n    \"timeout\",\n    \"error\"\n  ]\n}",
          "type": "CODE"
        },
        {
          "metadata": {
            "name": "PO Found Check"
          },
          "outcomes": {
            "FOUND": "1773673037855",
            "NOT_FOUND": "1773673073743"
          },
          "code": "PO_FOUND_CHECK",
          "convergenceTargetId": "end",
          "id": "1773672939363",
          "inputs": [
            {
              "id": "1773672939366_1",
              "name": "caseExpression",
              "type": "string",
              "value": "{{$context.$nodes.CHECK_PO_RESULT.$output.result}}"
            }
          ],
          "type": "SWITCH"
        },
        {
          "metadata": {
            "name": "Extract Lifecycle Data",
            "returnType": "string",
            "sourceCode": "let header = $context.$nodes.FETCH_PO_LIFECYCLE_DETAILS.$output; let delivered =\n  header.DeliveredAmount; let inReceiving = header.InReceivingAmount; let hasRec =\n  delivered ? true : false; let hasRec2 = inReceiving ? true : false; let result =\n  {}; result.poNumber = header.OrderNumber; result.poId = header.POHeaderId;\n  result.currency = header.CurrencyCode; result.orderedAmount =\n  header.OrderedAmount || 0; result.paidAmount = header.PaidAmount || 0;\n  result.unpaidAmount = header.UnpaidAmount || 0; result.hasReceipts = hasRec ?\n  true : hasRec2; result.totalAmount = header.OrderedAmount || 0; result.lines =\n  []; return result;"
          },
          "outcomes": {
            "success": "1773676190869"
          },
          "code": "EXTRACT_LIFECYCLE_DATA",
          "id": "1773673037855",
          "inputs": [],
          "outputSpecification": "{\n  \"$schema\": \"http://json-schema.org/draft-04/schema#\",\n  \"type\": \"object\",\n  \"properties\": {\n    \"result\": {\n      \"type\": \"object\"\n    },\n    \"timeout\": {\n      \"type\": \"boolean\"\n    },\n    \"error\": {\n      \"type\": \"string\"\n    }\n  },\n  \"required\": [\n    \"output\",\n    \"timeout\",\n    \"error\"\n  ]\n}",
          "type": "CODE"
        },
        {
          "metadata": {
            "name": "Return PO"
          },
          "outcomes": {},
          "code": "RETURN_PO",
          "convergenceTargetId": "end",
          "id": "1773673073743",
          "inputs": [
            {
              "id": "1773673073747_1",
              "name": "returnValue",
              "type": "string",
              "value": "NO_PO_FOUND"
            }
          ],
          "type": "RETURN"
        },
        {
          "metadata": {
            "name": "Check Receipt Result",
            "returnType": "string",
            "sourceCode": "  let header = $context.$nodes.FETCH_PO_LIFECYCLE_DETAILS.$output; let delivered =\n  header.DeliveredAmount; let inReceiving = header.InReceivingAmount; let hasRec =\n  delivered ? \"HAS_RECEIPT\" : \"NO_RECEIPT\"; let hasRec2 = inReceiving ?\n  \"HAS_RECEIPT\" : \"NO_RECEIPT\"; let finalResult = hasRec === \"HAS_RECEIPT\" ? hasRec\n   : hasRec2; return finalResult;"
          },
          "outcomes": {
            "success": "1773676256116"
          },
          "code": "CHECK_RECEIPT_RESULT",
          "id": "1773676190869",
          "inputs": [],
          "outputSpecification": "{\n  \"$schema\": \"http://json-schema.org/draft-04/schema#\",\n  \"type\": \"object\",\n  \"properties\": {\n    \"result\": {\n      \"type\": \"object\"\n    },\n    \"timeout\": {\n      \"type\": \"boolean\"\n    },\n    \"error\": {\n      \"type\": \"string\"\n    }\n  },\n  \"required\": [\n    \"output\",\n    \"timeout\",\n    \"error\"\n  ]\n}",
          "type": "CODE"
        },
        {
          "metadata": {
            "name": "Receipt Found Check"
          },
          "outcomes": {
            "HAS_RECEIPT": "1773676367944",
            "NO_RECEIPT": "1773676409839"
          },
          "code": "RECEIPT_FOUND_CHECK",
          "convergenceTargetId": "end",
          "id": "1773676256116",
          "inputs": [
            {
              "id": "1773676256119_1",
              "name": "caseExpression",
              "type": "string",
              "value": "{{$context.$nodes.CHECK_RECEIPT_RESULT.$output.result}}"
            }
          ],
          "type": "SWITCH"
        },
        {
          "metadata": {
            "name": "Perform Three Way Match",
            "returnType": "string",
            "sourceCode": " let invoice = $context.$nodes.VALIDATE_AND_NORMALIZE_INVOICE.$output; let\n  lifecycle = $context.$nodes.EXTRACT_LIFECYCLE_DATA.$output.result; let result =\n  {}; result.invoice = invoice; result.poData = lifecycle; result.tolerancePct =\n  $context.$variables.TolerancePercent || 2; result.toleranceAmt =\n  $context.$variables.ToleranceAmount || 100; return result;"
          },
          "outcomes": {
            "success": "1773676544404"
          },
          "code": "PERFORM_THREE_WAY_MATCH",
          "id": "1773676367944",
          "inputs": [],
          "outputSpecification": "{\n  \"$schema\": \"http://json-schema.org/draft-04/schema#\",\n  \"type\": \"object\",\n  \"properties\": {\n    \"result\": {\n      \"type\": \"object\"\n    },\n    \"timeout\": {\n      \"type\": \"boolean\"\n    },\n    \"error\": {\n      \"type\": \"string\"\n    }\n  },\n  \"required\": [\n    \"output\",\n    \"timeout\",\n    \"error\"\n  ]\n}",
          "type": "CODE"
        },
        {
          "metadata": {
            "name": "Return No Receipt"
          },
          "outcomes": {},
          "code": "RETURN_NO_RECEIPT",
          "convergenceTargetId": "end",
          "id": "1773676409839",
          "inputs": [
            {
              "id": "1773676409843_1",
              "name": "returnValue",
              "type": "string",
              "value": "NO_RECEIPT_FOUND"
            }
          ],
          "type": "RETURN"
        },
        {
          "metadata": {
            "name": "Analyze Discrepancies"
          },
          "outcomes": {
            "success": "1773676651890"
          },
          "code": "ANALYZE_DISCREPANCIES",
          "id": "1773676544404",
          "inputs": [
            {
              "id": "1773676544409_1",
              "name": "prompt",
              "type": "string",
              "value": "You are an AP matching analyst. Analyze the 3-way match results and classify the outcome. Invoice:\n  {{$context.$nodes.VALIDATE_AND_NORMALIZE_INVOICE.$output}}. PO Data:\n  {{$context.$nodes.EXTRACT_LIFECYCLE_DATA.$output.result}}. Match Data:\n  {{$context.$nodes.PERFORM_THREE_WAY_MATCH.$output.result}}. Classify as MATCHED, PARTIAL_MATCH, or\n  MISMATCH. Return JSON matching the output specification."
            }
          ],
          "outputSpecification": "{\n      \"type\": \"object\",\n      \"properties\": {\n          \"MatchStatus\": {\n              \"type\": \"string\"\n          },\n          \"OverallConfidence\": {\n              \"type\": \"number\"\n          },\n          \"TotalVarianceAmount\": {\n              \"type\": \"number\"\n          },\n          \"TotalVariancePercent\": {\n              \"type\": \"number\"\n          },\n          \"RecommendedAction\": {\n              \"type\": \"string\"\n          },\n          \"ReviewAssignee\": {\n              \"type\": \"string\"\n          },\n          \"Summary\": {\n              \"type\": \"string\"\n          }\n      }\n  }",
          "type": "LLM"
        },
        {
          "metadata": {
            "name": "Match Outcome"
          },
          "outcomes": {
            "MATCHED": "1773676716243",
            "PARTIAL_MATCH": "1773676805420",
            "MISMATCH": "1773676874824"
          },
          "code": "MATCH_OUTCOME",
          "convergenceTargetId": "end",
          "id": "1773676651890",
          "inputs": [
            {
              "id": "1773676651895_1",
              "name": "caseExpression",
              "type": "string",
              "value": "{{$context.$nodes.ANALYZE_DISCREPANCIES.$output.MatchStatus}}"
            }
          ],
          "type": "SWITCH"
        },
        {
          "metadata": {
            "name": "Notify Auto Approve",
            "type": "GENERIC"
          },
          "outcomes": {
            "success": "1773683238046"
          },
          "code": "NOTIFY_AUTO_APPROVE",
          "id": "1773676716243",
          "inputs": [
            {
              "id": "1773676716247_1",
              "name": "toList",
              "type": "string",
              "value": "alerts@example.com"
            },
            {
              "id": "1773676716248_2",
              "name": "ccList",
              "type": "string"
            },
            {
              "id": "1773676716248_3",
              "name": "subject",
              "type": "string",
              "value": "Invoice Auto-Approved — 3-Way Match Passed"
            },
            {
              "id": "1773676716249_4",
              "name": "body",
              "type": "string",
              "value": "3-Way match passed. All lines matched within tolerance. Invoice is approved for payment processing."
            },
            {
              "id": "1773676716250_5",
              "name": "attachments",
              "type": "object"
            }
          ],
          "type": "EMAIL"
        },
        {
          "metadata": {
            "name": "Generate Exception Summary"
          },
          "outcomes": {
            "success": "1773682447646"
          },
          "code": "GENERATE_EXCEPTION_SUMMARY",
          "id": "1773676805420",
          "inputs": [
            {
              "id": "1773676805424_1",
              "name": "prompt",
              "type": "string",
              "value": "You are an AP workflow assistant. Generate a concise exception summary for AP Manager review. Match\n  Analysis: {{$context.$nodes.ANALYZE_DISCREPANCIES.$output}}. Invoice:\n  {{$context.$nodes.VALIDATE_AND_NORMALIZE_INVOICE.$output}}. List what matched, what didn't, variance\n   amounts, root causes, and recommended action. Return as formatted text, not JSON."
            }
          ],
          "type": "LLM"
        },
        {
          "metadata": {
            "name": "Generate Mismatch Report"
          },
          "outcomes": {
            "success": "1773682748148"
          },
          "code": "GENERATE_MISMATCH_REPORT",
          "id": "1773676874824",
          "inputs": [
            {
              "id": "1773676874827_1",
              "name": "prompt",
              "type": "string",
              "value": "Generate a formal mismatch report. Match Analysis:\n  {{$context.$nodes.ANALYZE_DISCREPANCIES.$output}}. Invoice:\n  {{$context.$nodes.VALIDATE_AND_NORMALIZE_INVOICE.$output}}. Include discrepancy details and action\n  items by team. Return as formatted text."
            }
          ],
          "type": "LLM"
        },
        {
          "metadata": {
            "channelType": "CHAT",
            "feedbackEnabledFlag": true,
            "maxIterations": 3,
            "name": "AP Manager Review"
          },
          "outcomes": {
            "success": "1773683276565"
          },
          "code": "AP_MANAGER_REVIEW",
          "id": "1773682447646",
          "inputs": [
            {
              "value": {
                "messageTemplate": {
                  "message": " Review the exception details and take action. "
                },
                "maxIterationsExceededTemplate": {
                  "message": "Maximum review iterations reached. Escalating to AP Supervisor."
                },
                "requestChangeMessage": "Please review the invoice exception summary and approve, reject, or request changes."
              },
              "name": "chatChannelInput",
              "type": "object"
            }
          ],
          "type": "HUMAN"
        },
        {
          "metadata": {
            "name": "Notify Mismatch",
            "type": "GENERIC"
          },
          "outcomes": {
            "success": "1773682978436"
          },
          "code": "NOTIFY_MISMATCH",
          "id": "1773682748148",
          "inputs": [
            {
              "id": "1773682748150_1",
              "name": "toList",
              "type": "string",
              "value": "alerts@example.com"
            },
            {
              "id": "1773682748151_2",
              "name": "ccList",
              "type": "string"
            },
            {
              "id": "1773682748151_3",
              "name": "subject",
              "type": "string",
              "value": "HOLD: Invoice — 3-Way Match Failed  "
            },
            {
              "id": "1773682748152_4",
              "name": "body",
              "type": "string",
              "value": "3-Way match failed. Invoice is on hold pending resolution."
            },
            {
              "id": "1773682748152_5",
              "name": "attachments",
              "type": "object"
            }
          ],
          "type": "EMAIL"
        },
        {
          "metadata": {
            "name": "Return Match Result"
          },
          "outcomes": {},
          "code": "RETURN_MATCH_RESULT",
          "convergenceTargetId": "end",
          "id": "1773682978436",
          "inputs": [
            {
              "id": "1773682978439_1",
              "name": "returnValue",
              "type": "string",
              "value": " {{$context.$variables.MatchStatus}}"
            }
          ],
          "type": "RETURN"
        },
        {
          "metadata": {
            "name": "Return Match Result_1 "
          },
          "outcomes": {},
          "code": "RETURN_MATCH_RESULT1_",
          "convergenceTargetId": "end",
          "id": "1773683238046",
          "inputs": [
            {
              "id": "1773683238051_1",
              "name": "returnValue",
              "type": "string",
              "value": "placeholder"
            }
          ],
          "type": "RETURN"
        },
        {
          "metadata": {
            "name": "Check Approval Decision",
            "returnType": "string",
            "sourceCode": "let action = $context.$nodes.AP_MANAGER_REVIEW.$actionPerformed; return action ? action : \"REJECT\";"
          },
          "outcomes": {
            "success": "1773683333217"
          },
          "code": "CHECK_APPROVAL_DECISION",
          "id": "1773683276565",
          "inputs": [],
          "outputSpecification": "{\n  \"$schema\": \"http://json-schema.org/draft-04/schema#\",\n  \"type\": \"object\",\n  \"properties\": {\n    \"result\": {\n      \"type\": \"object\"\n    },\n    \"timeout\": {\n      \"type\": \"boolean\"\n    },\n    \"error\": {\n      \"type\": \"string\"\n    }\n  },\n  \"required\": [\n    \"output\",\n    \"timeout\",\n    \"error\"\n  ]\n}",
          "type": "CODE"
        },
        {
          "metadata": {
            "name": "Approval Decision"
          },
          "outcomes": {
            "APPROVE": "1773683385866",
            "REJECT": "1773683477614"
          },
          "code": "APPROVAL_DECISION",
          "convergenceTargetId": "end",
          "id": "1773683333217",
          "inputs": [
            {
              "id": "1773683333219_1",
              "name": "caseExpression",
              "type": "string",
              "value": "{{$context.$nodes.CHECK_APPROVAL_DECISION.$output.result}}"
            }
          ],
          "type": "SWITCH"
        },
        {
          "metadata": {
            "name": "Notify Approved",
            "type": "GENERIC"
          },
          "outcomes": {
            "success": "end"
          },
          "code": "NOTIFY_APPROVED",
          "id": "1773683385866",
          "inputs": [
            {
              "id": "1773683385870_1",
              "name": "toList",
              "type": "string",
              "value": "alerts@example.com"
            },
            {
              "id": "1773683385871_2",
              "name": "ccList",
              "type": "string"
            },
            {
              "id": "1773683385872_3",
              "name": "subject",
              "type": "string",
              "value": "Invoice Approved After Review"
            },
            {
              "id": "1773683385873_4",
              "name": "body",
              "type": "string"
            },
            {
              "id": "1773683385873_5",
              "name": "attachments",
              "type": "object"
            }
          ],
          "type": "EMAIL"
        },
        {
          "metadata": {
            "name": "Notify Rejected",
            "type": "GENERIC"
          },
          "outcomes": {
            "success": "1773683599402"
          },
          "code": "NOTIFY_REJECTED",
          "id": "1773683477614",
          "inputs": [
            {
              "id": "1773683477617_1",
              "name": "toList",
              "type": "string",
              "value": "alerts@example.com"
            },
            {
              "id": "1773683477618_2",
              "name": "ccList",
              "type": "string"
            },
            {
              "id": "1773683477619_3",
              "name": "subject",
              "type": "string",
              "value": "Invoice Rejected"
            },
            {
              "id": "1773683477620_4",
              "name": "body",
              "type": "string",
              "value": "Invoice Rejected by AP Manager."
            },
            {
              "id": "1773683477621_5",
              "name": "attachments",
              "type": "object"
            }
          ],
          "type": "EMAIL"
        },
        {
          "metadata": {
            "name": "Return Rejected"
          },
          "outcomes": {},
          "code": "RETURN_REJECTED",
          "convergenceTargetId": "end",
          "id": "1773683599402",
          "inputs": [
            {
              "id": "1773683599407_1",
              "name": "returnValue",
              "type": "string",
              "value": "REJECTED "
            }
          ],
          "type": "RETURN"
        },
        {
          "metadata": {
            "businessObjectCode": "ORA_PRC_PURCHASING_LOOKUPPOHEADERID",
            "functionName": "getall_purchaseOrders",
            "name": "Lookup PO Header ID"
          },
          "outcomes": {
            "success": "1773689240639"
          },
          "code": "LOOKUP_PO_HEADER_ID",
          "id": "1773688645328",
          "inputs": [
            {
              "id": "1773688664343_1",
              "name": "q",
              "type": "string",
              "value": "{{$context.$nodes.BUILD_LIFECYCLE_LOOKUP.$output.result.queryString}}"
            }
          ],
          "outputSpecification": "{}",
          "type": "BO_FUNCTION"
        },
        {
          "metadata": {
            "name": "Extract PO Header ID",
            "returnType": "string",
            "sourceCode": "let lookup = $context.$nodes.LOOKUP_PO_HEADER_ID.$output; let headerId =\n  lookup.items[0].POHeaderId; return headerId;"
          },
          "outcomes": {
            "success": "1773672086124"
          },
          "code": "EXTRACT_PO_HEADER_ID",
          "id": "1773689240639",
          "inputs": [],
          "outputSpecification": "{\n  \"$schema\": \"http://json-schema.org/draft-04/schema#\",\n  \"type\": \"object\",\n  \"properties\": {\n    \"result\": {\n      \"type\": \"object\"\n    },\n    \"timeout\": {\n      \"type\": \"boolean\"\n    },\n    \"error\": {\n      \"type\": \"string\"\n    }\n  },\n  \"required\": [\n    \"output\",\n    \"timeout\",\n    \"error\"\n  ]\n}",
          "type": "CODE"
        }
      ],
      "rootNode": "start",
      "variables": [
        {
          "id": "1773670376770",
          "name": "ToleranceAmount",
          "type": "number"
        },
        {
          "id": "1773670357970",
          "name": "TolerancePercent",
          "type": "number"
        },
        {
          "id": "1773670341385",
          "name": "MatchStatus",
          "type": "string"
        }
      ],
      "errorHandlers": [
        {
          "type": "EMAIL",
          "inputs": [
            {
              "name": "toList",
              "type": "string",
              "value": ""
            },
            {
              "name": "ccList",
              "type": "string",
              "value": ""
            },
            {
              "name": "subject",
              "type": "string",
              "value": ""
            },
            {
              "name": "body",
              "type": "string",
              "value": ""
            }
          ]
        }
      ]
    },
    "jsonSchemaName": "Workflow.spec",
    "jsonSchemaVersion": "1",
    "inputs": [],
    "outputSpecification": " ",
    "agentsValueMappings": [],
    "humanApprovalFlag": true,
    "triggers": [
      {
        "type": "REST",
        "inputs": []
      }
    ],
    "chatExpTPFileUploadEnabledFlag": false,
    "chatExpThirdPartyDetails": [],
    "policyIds": []
  },
  "dependencies": {
    "boFunctionNodes": [
      {
        "ObjectProperties": {
          "jsonSchemaName": "SupportedBusinessObject.objectProperties",
          "jsonSchemaVersion": 1,
          "tools": [
            {
              "bodyTemplate": "",
              "description": "Get life cycle details for one purchase order",
              "id": 0,
              "isNew": true,
              "name": "get_purchaseOrderLifeCycleDetails",
              "operationType": "GET",
              "parameterDefinitions": [
                {
                  "dataType": "string",
                  "description": "The value of this parameter could be a hash of the key that is used to uniquely identify the resource item. The client should not generate the hash key value.  Instead, the client should query on the collection resource with a filter to navigate to a specific resource item. For example: products?q=InventoryItemId=<value1>",
                  "id": 12,
                  "isToken": true,
                  "name": "purchaseOrderLifeCycleDetails_Id"
                },
                {
                  "dataType": "number",
                  "description": "Ordered amount that has been received.",
                  "id": 13,
                  "isToken": false,
                  "name": "schedules.ReceivedAmount"
                },
                {
                  "dataType": "number",
                  "description": "Ordered quantity that has been received.",
                  "id": 14,
                  "isToken": false,
                  "name": "schedules.ReceivedQuantity"
                },
                {
                  "dataType": "number",
                  "description": "Total amount ordered for this purchase order schedule.",
                  "id": 15,
                  "isToken": false,
                  "name": "schedules.OrderedAmount"
                },
                {
                  "dataType": "number",
                  "description": "Total quantity ordered for this purchase order schedule.",
                  "id": 16,
                  "isToken": false,
                  "name": "schedules.OrderedQuantity"
                },
                {
                  "dataType": "string",
                  "description": "Unit of measure that the item uses for quantity.",
                  "id": 17,
                  "isToken": false,
                  "name": "schedules.UOM"
                },
                {
                  "dataType": "number",
                  "description": "Number that uniquely identifies the purchase order line.",
                  "id": 18,
                  "isToken": false,
                  "name": "schedules.LineNumber"
                },
                {
                  "dataType": "string",
                  "description": "Description of the item that the purchase order references.",
                  "id": 19,
                  "isToken": false,
                  "name": "schedules.LineDescription"
                },
                {
                  "dataType": "number",
                  "description": "Ordered amount that has been invoiced.",
                  "id": 20,
                  "isToken": false,
                  "name": "schedules.InvoicedAmount"
                },
                {
                  "dataType": "number",
                  "description": "Ordered quantity that has been invoiced.",
                  "id": 21,
                  "isToken": false,
                  "name": "schedules.InvoicedQuantity"
                },
                {
                  "dataType": "string",
                  "description": "Code that identifies the purchase order currency.",
                  "id": 9,
                  "isToken": false,
                  "name": "CurrencyCode"
                },
                {
                  "dataType": "string",
                  "description": "Number that uniquely identifies the purchase order in the sold-to legal entity.",
                  "id": 1,
                  "isToken": false,
                  "name": "OrderNumber"
                }
              ],
              "resourcePath": "/fscmRestApi/resources/11.13.18.05/purchaseOrderLifeCycleDetails/{purchaseOrderLifeCycleDetails_Id}",
              "resourceType": "ADF_BC_FIXED_QUERY",
              "sampleQueries": [
                {
                  "query": {
                    "OrderNumber": "PO-2026-00451",
                    "CurrencyCode": "USD",
                    "schedules": [
                      {
                        "LineNumber": 1,
                        "LineDescription": "Laptop Computer - Dell Latitude 5540",
                        "OrderedQuantity": 10,
                        "OrderedAmount": 12500,
                        "ReceivedQuantity": 10,
                        "DeliveredQuantity": 10,
                        "InvoicedQuantity": 0,
                        "InvoicedAmount": 0,
                        "UOM": "Ea"
                      },
                      {
                        "LineNumber": 2,
                        "LineDescription": "Docking Station - Dell WD19S",
                        "OrderedQuantity": 10,
                        "OrderedAmount": 2500,
                        "ReceivedQuantity": 8,
                        "DeliveredQuantity": 8,
                        "InvoicedQuantity": 0,
                        "InvoicedAmount": 0,
                        "UOM": "Ea"
                      }
                    ]
                  },
                  "description": "Look up a purchase order by number and return schedule-level quantities for 3-way match: ordered, received, delivered, and invoiced. Used to compare\n  against incoming supplier invoice",
                  "id": 11,
                  "stringValue": "{\"OrderNumber\":\"PO-2026-00451\",\"CurrencyCode\":\"USD\",\"schedules\":[{\"LineNumber\":1,\"LineDescription\":\"Laptop Computer - Dell Latitude 5540\",\"OrderedQuantity\":10,\"OrderedAmount\":12500,\"ReceivedQuantity\":10,\"DeliveredQuantity\":10,\"InvoicedQuantity\":0,\"InvoicedAmount\":0,\"UOM\":\"Ea\"},{\"LineNumber\":2,\"LineDescription\":\"Docking Station - Dell WD19S\",\"OrderedQuantity\":10,\"OrderedAmount\":2500,\"ReceivedQuantity\":8,\"DeliveredQuantity\":8,\"InvoicedQuantity\":0,\"InvoicedAmount\":0,\"UOM\":\"Ea\"}]}"
                }
              ],
              "type": "BUS_OBJECT",
              "useNativeAuthentication": true
            }
          ]
        },
        "ObjectCode": "ORA_PRC_PURCHASING_FETCHPOLIFECYCLEDETAILS",
        "Family": "PRC",
        "Product": "PURCHASING",
        "ObjectSource": "ADF_BC",
        "Category": null,
        "RestResourcePath": "/fscmRestApi/resources/11.13.18.05/purchaseOrderLifeCycleDetails",
        "RestResourceIdentifier": "identifier_not_known",
        "RestSupportedOperations": "{\"allowedOperations\": {\"GET\": true, \"POST\": true, \"PATCH\": true, \"DELETE\": true}}",
        "ParentSupptObjectId": null,
        "MandatoryFlag": false,
        "SeededFlag": false,
        "ObjectDisplayName": "Fetch PO Lifecycle Details ",
        "Name": "Fetch PO Lifecycle Details ",
        "Description": " Retrieve lifecycle details for a specific purchase order by PO number. Returns the PO header with schedule-level breakdown including ordered, received,\n  delivered, and invoiced quantities and amounts. Used for 3-way match validation of supplier invoices against PO and receipt data.",
        "CreatedBy": "SCM_IMPL",
        "CreationDate": "2026-03-13T19:16:05.596+00:00"
      },
      {
        "ObjectProperties": {
          "jsonSchemaName": "SupportedBusinessObject.objectProperties",
          "jsonSchemaVersion": 1,
          "tools": [
            {
              "bodyTemplate": "",
              "description": "Get all purchase orders",
              "id": 9,
              "isNew": true,
              "name": "getall_purchaseOrders",
              "operationType": "GET",
              "parameterDefinitions": [
                {
                  "dataType": "string",
                  "description": "Query filter to search purchase orders by OrderNumber",
                  "id": 13,
                  "isToken": true,
                  "name": "q"
                },
                {
                  "dataType": "string",
                  "description": "Number that uniquely identifies the purchase order in the sold-to legal entity.",
                  "id": 14,
                  "isToken": false,
                  "name": "OrderNumber"
                },
                {
                  "dataType": "integer",
                  "description": "Value that uniquely identifies the purchase order.",
                  "id": 15,
                  "isToken": false,
                  "name": "POHeaderId"
                }
              ],
              "resourcePath": "/fscmRestApi/resources/11.13.18.05/purchaseOrders?q={q}&fields=POHeaderId,OrderNumber",
              "resourceType": "ADF_BC_FIXED_QUERY",
              "sampleQueries": [],
              "type": "BUS_OBJECT",
              "useNativeAuthentication": true
            }
          ]
        },
        "ObjectCode": "ORA_PRC_PURCHASING_LOOKUPPOHEADERID",
        "Family": "PRC",
        "Product": "PURCHASING",
        "ObjectSource": "ADF_BC",
        "Category": null,
        "RestResourcePath": "/fscmRestApi/resources/11.13.18.05/purchaseOrders",
        "RestResourceIdentifier": "identifier_not_known",
        "RestSupportedOperations": "{\"allowedOperations\": {\"GET\": true, \"POST\": true, \"PATCH\": true, \"DELETE\": true}}",
        "ParentSupptObjectId": null,
        "MandatoryFlag": false,
        "SeededFlag": false,
        "ObjectDisplayName": "Lookup PO HeaderID",
        "Name": "Lookup PO HeaderID",
        "Description": "Lookup Purchase Order header to get POHeaderId from OrderNumber",
        "CreatedBy": "SCM_IMPL",
        "CreationDate": "2026-03-16T19:13:46.898+00:00"
      }
    ],
    "agentNodes": [],
    "workflowNodes": [],
    "documentProcessorNodes": [],
    "ragDocumentToolNodes": [],
    "toolNodes": [],
    "externalRestNodes": []
  },
  "WorkflowCode": "AP_THREE_WAY_MATCH_COPY",
  "Name": "MKUN 3Way Match COPY",
  "Description": "This is the AP Three Way Match Workflow Agent Designed to Assist Financials with Three Way Match E2E Process.",
  "Family": "FIN",
  "Product": "PAYABLES",
  "HiddenFlag": false,
  "UseCaseId": "NA",
  "SourceWorkflowId": null,
  "AccessModifier": "public",
  "StartQuestionOne": null,
  "StartQuestionTwo": null,
  "StartQuestionThree": null,
  "FollowUpPromptEnabledFlag": false,
  "FollowUpPrompt": "Based on the following conversion: $param.system_context.chat_history generate $param.system_context.number_of_follow_up_questions\nfollow up questions only while strictly adhering to the JSON Schema format mentioned below. Remove the ```json markdown from the output.\nHere is the JSON Schema format the output should adhere to:\n[{\"question\": \"<put first question generated here>\"}, {\"question\": \"<put second question generated here>\"}, {\"question\": \"<put third question generated here>\"}",
  "Architecture": "data_pipeline",
  "MaximumInteractions": null,
  "StartAgentId": null,
  "agents": [],
  "agentMappings": [],
  "partnerMetadata": {
    "Description": "MKUN AP Three Way Match Agent",
    "Name": "Mitch Kunar"
  }
} as const;
