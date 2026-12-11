import { describe, expect, it } from "vitest";
import { buildContextSummary, parseAgentFromJson, type AgentContext } from "../src/lib/agent-context";
import { generateDesignDoc } from "../src/lib/export-utils";
import { GOLDEN_EXAMPLE_BRANCHING } from "../src/lib/knowledge/golden-example-2";
import { readTestImport, wrapGoldenExample } from "./helpers/workflow-fixtures";

describe("parseAgentFromJson", () => {
  it("reads the name, code, description and counts from an export", () => {
    const json = readTestImport("INVENTORY_REORDER_CHECK.json");
    expect(parseAgentFromJson(json)).toEqual({
      name: "MKUN Inventory Reorder Check",
      description: "Checks inventory on-hand quantity and triggers reorder alert if below threshold",
      workflowCode: "INVENTORY_REORDER_CHECK_MKUN",
      nodeCount: 8,
      boCount: 1,
      json,
    });
  });

  it("counts only top-level nodes, not the body of a LOOP container", () => {
    expect(parseAgentFromJson(readTestImport("LOOP_REAL_EXPORT.json"))?.nodeCount).toBe(5);
  });

  it("fills in defaults for missing fields and returns null for invalid JSON", () => {
    expect(parseAgentFromJson("{}")).toEqual({
      name: "Unnamed",
      description: "",
      workflowCode: "UNKNOWN",
      nodeCount: 0,
      boCount: 0,
      json: "{}",
    });
    expect(parseAgentFromJson("{not json")).toBeNull();
  });
});

describe("buildContextSummary", () => {
  it("summarizes the selected agent", () => {
    const agent: AgentContext = {
      name: "MKUN Inventory Reorder Check",
      description: "Checks on-hand quantity",
      workflowCode: "INVENTORY_REORDER_CHECK_MKUN",
      nodeCount: 8,
      boCount: 1,
      json: "{}",
      status: "testing",
    };
    expect(buildContextSummary(agent)).toBe(
      "Current Agent: MKUN Inventory Reorder Check (INVENTORY_REORDER_CHECK_MKUN)\n" +
        "Status: testing\n" +
        "8 nodes, 1 BOs\n" +
        "Description: Checks on-hand quantity",
    );
    expect(buildContextSummary(null)).toBe("No agent selected.");
  });
});

describe("generateDesignDoc", () => {
  it("documents the nodes, business objects and post-import steps of an export", () => {
    const doc = generateDesignDoc(readTestImport("INVENTORY_REORDER_CHECK.json"));
    expect(doc).toContain("# MKUN Inventory Reorder Check\n");
    expect(doc).toContain("| 3 | LLM | Extract Item Details | EXTRACT_ITEM_DETAILS |");
    expect(doc).toContain("| 8 | RETURN | Return Adequate Stock | RETURN_ADEQUATE_STOCK |");
    expect(doc).toContain("- **ObjectCode:** ORA_SCM_INVENTORY_ONHANDBALANCES_MKUN");
    expect(doc).toContain("- **Function:** getall_inventoryOnhandBalances (GET)");
    expect(doc).toContain("  - q (string) [query param]: Query filter");
    expect(doc).toContain("- [ ] Configure email addresses");
    expect(doc).not.toContain("Configure Human Approval routing");
  });

  it("adds the approval-routing step when the workflow has a HUMAN node", () => {
    const doc = generateDesignDoc(JSON.stringify(wrapGoldenExample(GOLDEN_EXAMPLE_BRANCHING)));
    expect(doc).toContain("- [ ] Configure Human Approval routing");
    expect(doc).not.toContain("## Business Objects");
  });

  it("returns an error document for invalid JSON", () => {
    expect(generateDesignDoc("{not json")).toBe("# Error\n\nCould not parse workflow JSON.");
  });
});
