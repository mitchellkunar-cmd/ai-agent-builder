export const BO_FORMAT = `
## Business Object (BO) Dependency Format

Every BO_FUNCTION node requires a matching entry in dependencies.boFunctionNodes[].

### Full BO Structure
{
  "ObjectProperties": {
    "jsonSchemaName": "SupportedBusinessObject.objectProperties",
    "jsonSchemaVersion": 1,
    "tools": [{
      "bodyTemplate": "",
      "description": "Description of what this function does",
      "id": 0,
      "isNew": true,
      "name": "functionName_matching_node_metadata",
      "operationType": "GET",
      "parameterDefinitions": [
        {
          "dataType": "string",
          "description": "Parameter description",
          "id": 1,
          "isToken": true,
          "name": "q"
        }
      ],
      "resourcePath": "/fscmRestApi/resources/11.13.18.05/{resourceName}?q={q}",
      "resourceType": "ADF_BC_FIXED_QUERY",
      "sampleQueries": [],
      "type": "BUS_OBJECT",
      "useNativeAuthentication": true
    }]
  },
  "ObjectCode": "UNIQUE_OBJECT_CODE",
  "Family": "PRC",
  "Product": "PURCHASING",
  "ObjectSource": "ADF_BC",
  "Category": null,
  "RestResourcePath": "/fscmRestApi/resources/11.13.18.05/{resourceName}",
  "RestResourceIdentifier": "identifier_not_known",
  "RestSupportedOperations": "{\\"allowedOperations\\": {\\"GET\\": true, \\"POST\\": true, \\"PATCH\\": true, \\"DELETE\\": true}}",
  "ParentSupptObjectId": null,
  "MandatoryFlag": false,
  "SeededFlag": false,
  "ObjectDisplayName": "Display Name",
  "Name": "Display Name",
  "Description": "What this BO does",
  "CreatedBy": "SCM_IMPL",
  "CreationDate": "2026-03-25T00:00:00.000+00:00"
}

### Parameter Definition Rules
- isToken: true → Path/query parameter (e.g., {q} in URL, {id} in path)
- isToken: false → Response field the agent can see (only include CONFIRMED field names)
- dataType: "string", "integer", "number", "boolean", "date", "array"

### ObjectCode Naming Convention
Format: ORA_{FAMILY}_{PRODUCT}_{FUNCTION}
Examples:
- ORA_PRC_PURCHASING_LOOKUPPOHEADERID
- ORA_SCM_PLANNING_DEMANDSUPPLYPLAN
- ORA_FIN_PAYABLES_INVOICELOOKUP

### BO Function Naming Convention
- GET all: getall_{resourceName}
- GET one: get_{resourceName}
- POST: create_{resourceName}
- PATCH: update_{resourceName}

### Common Fusion REST Resources
- purchaseOrders — PO headers
- purchaseOrderLifeCycleDetails — PO with receipt/invoice data
- payablesInvoices — AP invoices
- receivingReceiptHeaders — Receiving receipts
- inventoryOnhandBalances — Inventory levels
- demandAndSupplyPlans — Planning plans (with child PlanningDemands)
- suppliers — Supplier master
- employees — HCM employees

### CRITICAL: Do NOT guess field names
Only include response fields (isToken: false parameters) if they come from confirmed API exports. When unsure, only include the query parameter (isToken: true) and instruct the user to "Add Fields from Specification" post-import.

### Confirmed Field Names (from real exports)
purchaseOrders: POHeaderId, OrderNumber, Status, Supplier, OrderedAmount, Currency, Description
purchaseOrderLifeCycleDetails: POHeaderId, OrderNumber, OrderedAmount, DeliveredAmount, InReceivingAmount, InTransitAmount, PaidAmount, UnpaidAmount, CurrencyCode
purchaseOrderLifeCycleDetails.schedules: LineNumber, LineDescription, OrderedQuantity, OrderedAmount, ReceivedQuantity, ReceivedAmount, InvoicedQuantity, InvoicedAmount, UOM
`;
