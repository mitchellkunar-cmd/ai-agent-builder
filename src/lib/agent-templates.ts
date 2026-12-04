export interface AgentTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  complexity: "Low" | "Medium" | "High";
  prompt: string;
}

export const AGENT_TEMPLATES: AgentTemplate[] = [
  {
    id: "cycle-count-variance",
    name: "Cycle Count Variance Analyzer",
    category: "Inventory",
    complexity: "High",
    description: "Analyzes cycle count variances, classifies severity, routes for approval on major discrepancies",
    prompt: `Build a Cycle Count Variance Analyzer agent for Oracle Fusion Inventory Management. When a user provides a cycle count name or ID and an organization, the agent should:
1. Use an LLM to extract the cycle count name and organization from the user input
2. Use a Code node to build the query string
3. Look up the cycle count header using the inventoryCountTasks REST API
4. Check if the cycle count was found, route via Switch (FOUND/NOT_FOUND)
5. If not found, Return an error message
6. If found, use a Code node to calculate variances: for each entry compare CountQuantity vs SystemQuantity, compute absolute and percentage variance, flag entries exceeding a tolerance threshold stored in workflow variable VarianceTolerancePercent (default 5%)
7. Use an LLM to classify the overall count result as CLEAN (no variances exceed tolerance), MINOR_VARIANCE (some entries exceed tolerance but total variance under 10%), or MAJOR_VARIANCE (total variance exceeds 10%)
8. Switch on the classification:
   - CLEAN: Summarize the clean count results back to the user and route to END
   - MINOR_VARIANCE: Generate a variance report with LLM listing each discrepant item, then email the inventory analyst
   - MAJOR_VARIANCE: Generate a detailed exception report with LLM, send to Human Approval for inventory manager review, if approved email the warehouse supervisor, if rejected Return REJECTED
9. Use workflow variables for VarianceTolerancePercent and AnalystEmail
10. Set Family to SCM and Product to INVENTORY_MANAGEMENT`,
  },
  {
    id: "receiving-discrepancy",
    name: "Receiving Discrepancy Handler",
    category: "Inventory",
    complexity: "Medium",
    description: "Compares receipts vs POs, flags quantity/item mismatches, routes exceptions",
    prompt: `Build a Receiving Discrepancy Handler agent. When a user provides a receipt number or PO number:
1. Extract receipt/PO info from user input with LLM
2. Look up the receipt using receivingReceiptRequests REST API
3. Look up the corresponding PO using purchaseOrders REST API
4. Use a Code node to compare receipt quantities vs PO line quantities, flag any lines where received qty differs from ordered qty by more than a tolerance
5. Classify discrepancies as MATCH (all within tolerance), OVER_RECEIPT (received more than ordered), SHORT_RECEIPT (received less than ordered), or WRONG_ITEM
6. Switch on classification:
   - MATCH: Summarize clean receipt to user, route to END
   - OVER_RECEIPT or SHORT_RECEIPT: Generate discrepancy report, email procurement team
   - WRONG_ITEM: Generate alert, send to Human Approval for warehouse manager, then email supplier
7. Set Family to SCM, Product to RECEIVING`,
  },
  {
    id: "inventory-aging",
    name: "Inventory Aging & Dead Stock Advisor",
    category: "Inventory",
    complexity: "Medium",
    description: "Identifies aging/dead stock, recommends disposition actions",
    prompt: `Build an Inventory Aging & Dead Stock Advisor. When a user provides an organization or item category:
1. Extract organization and optional item filter from user input with LLM
2. Look up on-hand balances using inventoryOnhandBalances REST API
3. Use a Code node to categorize each item by age: CURRENT (< 90 days), AGING (90-180 days), SLOW_MOVING (180-365 days), DEAD_STOCK (> 365 days) based on last transaction date
4. Use an LLM to analyze the results and generate disposition recommendations (transfer to another org, mark down, scrap, return to supplier)
5. Check if any DEAD_STOCK items exist with a Code node
6. If DEAD_STOCK found: Generate detailed dead stock report with LLM, send to Human Approval for inventory manager, if approved email procurement for disposition action
7. If no DEAD_STOCK: Summarize inventory health with aging breakdown, route to END
8. Set Family to SCM, Product to INVENTORY_MANAGEMENT
9. Use workflow variable AgingThresholdDays (default 365)`,
  },
  {
    id: "interorg-transfer-optimizer",
    name: "Inter-Org Transfer Optimizer",
    category: "Inventory",
    complexity: "High",
    description: "Compares on-hand across orgs, recommends transfers to balance stock",
    prompt: `Build an Inter-Org Transfer Optimizer. When a user provides an item number:
1. Extract item number from user input with LLM
2. Look up on-hand balances across all organizations using inventoryOnhandBalances REST API
3. Use a Code node to identify orgs with excess stock (above max) and orgs with shortages (below min), using workflow variables MinStockLevel and MaxStockLevel
4. Run in Parallel: fetch demand data from demandAndSupplyPlans for the item, and fetch open transfer orders from transferOrders
5. Use an LLM to analyze supply/demand imbalance and recommend specific transfers (from org, to org, quantity)
6. Classify as BALANCED (no action needed), MINOR_IMBALANCE (suggest transfers), CRITICAL_SHORTAGE (urgent transfers needed)
7. Switch:
   - BALANCED: Summarize balance status, END
   - MINOR_IMBALANCE: Generate transfer recommendations with LLM, email supply chain planner
   - CRITICAL_SHORTAGE: Generate urgent transfer plan, Human Approval from supply chain director, if approved create movement request and email logistics
8. Set Family to SCM, Product to INVENTORY_MANAGEMENT`,
  },
  {
    id: "min-max-planning",
    name: "Min-Max Planning Assistant",
    category: "Inventory",
    complexity: "Medium",
    description: "Reviews and recommends min-max level adjustments based on demand patterns",
    prompt: `Build a Min-Max Planning Assistant. When a user provides an organization and optional item category:
1. Extract organization and category from user input with LLM
2. Look up current replenish parameters using inventoryReplenishParameters REST API
3. Look up recent on-hand balances using inventoryOnhandBalances
4. Use a Code node to analyze current min/max vs actual consumption: calculate average daily usage, days of supply at current levels, stockout risk percentage
5. Use an LLM to evaluate each item and recommend adjusted min/max levels with justification
6. Classify overall as OPTIMAL (current levels adequate), NEEDS_ADJUSTMENT (some items need changes), CRITICAL (high stockout risk)
7. Switch:
   - OPTIMAL: Summarize current planning health, END
   - NEEDS_ADJUSTMENT: Generate adjustment report with specific new min/max values, email planner
   - CRITICAL: Generate urgent report, Human Approval, email supply chain manager
8. Set Family to SCM, Product to INVENTORY_MANAGEMENT`,
  },
  {
    id: "inventory-adjustment",
    name: "Inventory Adjustment Processor",
    category: "Inventory",
    complexity: "Medium",
    description: "Handles miscellaneous receipts/issues with approval workflow",
    prompt: `Build an Inventory Adjustment Processor. When a user requests an inventory adjustment (miscellaneous receipt or issue):
1. Extract item, organization, quantity, adjustment type (receipt/issue), reason from user input with LLM
2. Look up current on-hand balance using inventoryOnhandBalances
3. Use a Code node to validate: check item exists, org is valid, quantity is reasonable (not > 10x current on-hand)
4. If validation fails, return error with specific issue
5. Use an LLM to classify adjustment value as LOW (< $1000), MEDIUM ($1000-$10000), HIGH (> $10000)
6. Switch on value:
   - LOW: Generate adjustment summary, email warehouse clerk for processing, END
   - MEDIUM: Generate detailed justification, email inventory supervisor
   - HIGH: Generate full adjustment report, Human Approval from inventory manager, if approved email finance team and warehouse, if rejected Return REJECTED
7. Set Family to SCM, Product to INVENTORY_MANAGEMENT`,
  },
  {
    id: "consigned-inventory-monitor",
    name: "Consigned Inventory Monitor",
    category: "Inventory",
    complexity: "Medium",
    description: "Tracks consigned inventory aging, triggers ownership transfer alerts",
    prompt: `Build a Consigned Inventory Monitor. When triggered or when a user asks about consigned inventory status:
1. Extract organization from user input with LLM
2. Look up on-hand balances using inventoryOnhandBalances REST API, filtering for consigned items
3. Use a Code node to calculate aging for each consigned lot: days since receipt, consumption rate, estimated days until consumed
4. Classify each item as ACTIVE (being consumed regularly), STALE (no consumption in 60+ days), EXPIRING (approaching ownership transfer threshold)
5. Use an LLM to generate a consigned inventory status report
6. If any STALE or EXPIRING items: Generate ownership transfer recommendation, email procurement buyer and supplier manager
7. If all ACTIVE: Summarize healthy consignment status, END
8. Set Family to SCM, Product to INVENTORY_MANAGEMENT`,
  },
  {
    id: "item-setup-validator",
    name: "Item Setup Validator",
    category: "Inventory",
    complexity: "Low",
    description: "Checks item master data completeness across organizations",
    prompt: `Build an Item Setup Validator. When a user provides an item number or range:
1. Extract item number from user input with LLM
2. Look up item details using itemsV2 REST API
3. Use a Code node to check completeness: primary UOM set, item status active, planning method assigned, buyer assigned, category assigned, weight/volume populated
4. Generate a validation report with LLM listing all missing or incomplete fields with recommended values
5. If all checks pass: Confirm item setup is complete, END
6. If issues found: Email item master data steward with the validation report
7. Set Family to SCM, Product to PRODUCT_MANAGEMENT`,
  },
  {
    id: "po-status-checker",
    name: "PO Status Checker",
    category: "Procurement",
    complexity: "Low",
    description: "Looks up PO by number and returns status, supplier, amounts",
    prompt: `Build a PO Status Checker agent. When a user provides a purchase order number:
1. Extract PO number from user input with LLM
2. Build query string with Code node
3. Look up the PO using purchaseOrders REST API
4. Check if found with Code node, route via Switch
5. If found: Use LLM to summarize PO status including OrderNumber, Status, Supplier, Ordered amount, Currency
6. If not found: Return error message
7. Set Family to PRC, Product to PURCHASING`,
  },
  {
    id: "warehouse-utilization",
    name: "Warehouse Utilization Advisor",
    category: "Inventory",
    complexity: "Medium",
    description: "Analyzes subinventory usage, suggests consolidation or rebalancing",
    prompt: `Build a Warehouse Utilization Advisor. When a user provides an organization:
1. Extract organization from user input with LLM
2. Look up all subinventories using subinventories REST API
3. Look up on-hand balances per subinventory using inventoryOnhandBalances
4. Use a Code node to calculate utilization metrics: items per subinventory, total quantity, value distribution, identify empty or near-empty subinventories
5. Use an LLM to analyze utilization patterns and recommend: consolidation opportunities, rebalancing suggestions, underutilized space
6. If consolidation opportunities found: Generate detailed recommendation, email warehouse manager
7. If utilization is balanced: Summarize healthy warehouse utilization, END
8. Set Family to SCM, Product to INVENTORY_MANAGEMENT`,
  },
];
