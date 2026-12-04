// Minimal structural skeleton — only the outer wrapper fields that AIAS import requires.
// The model generates its own pipelineNodes and dependencies.
export const BASE_TEMPLATE_SLIM = {
  "Specification": {
    "dataPipeline": {
      "pipelineNodes": [],
      "rootNode": "start",
      "variables": [],
      "errorHandlers": [
        {
          "type": "EMAIL",
          "inputs": [
            { "name": "toList", "type": "string", "value": "" },
            { "name": "ccList", "type": "string", "value": "" },
            { "name": "subject", "type": "string", "value": "" },
            { "name": "body", "type": "string", "value": "" }
          ]
        }
      ]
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
    "boFunctionNodes": [],
    "agentNodes": [],
    "workflowNodes": [],
    "documentProcessorNodes": [],
    "ragDocumentToolNodes": [],
    "toolNodes": [],
    "externalRestNodes": []
  },
  "WorkflowCode": "WORKFLOW_CODE_HERE",
  "Name": "Workflow Name Here",
  "Description": "Workflow description here",
  "Family": "SCM",
  "Product": "INVENTORY",
  "HiddenFlag": false,
  "UseCaseId": "NA",
  "SourceWorkflowId": null,
  "AccessModifier": "public",
  "StartQuestionOne": null,
  "StartQuestionTwo": null,
  "StartQuestionThree": null,
  "FollowUpPromptEnabledFlag": false,
  "FollowUpPrompt": "Based on the following conversion: $param.system_context.chat_history generate $param.system_context.number_of_follow_up_questions\nfollow up questions only while strictly adhering to the JSON Schema format mentioned below. Remove the ```json markdown from the output.\nHere is the JSON Schema format the output should adhere to:\n[{\"question\": \"\"}, {\"question\": \"\"}, {\"question\": \"\"}",
  "Architecture": "data_pipeline",
  "MaximumInteractions": null,
  "StartAgentId": null,
  "agents": [],
  "agentMappings": [],
  "partnerMetadata": {
    "Description": "Workflow Description",
    "Name": "Partner Name"
  }
};
