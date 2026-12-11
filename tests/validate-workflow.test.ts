import { describe, expect, it } from "vitest";
import { validateWorkflowJson } from "../src/lib/validate-workflow";
import { GOLDEN_EXAMPLE_BRANCHING } from "../src/lib/knowledge/golden-example-2";
import { GOLDEN_EXAMPLE_CONDITION } from "../src/lib/knowledge/golden-example-3";
import { GOLDEN_EXAMPLE_FOR_LOOP } from "../src/lib/knowledge/golden-example-4";
import { GOLDEN_EXAMPLE_PARALLEL_CONDITION } from "../src/lib/knowledge/golden-example-5";
import {
  type Workflow,
  type WorkflowNode,
  loadTestImport,
  nodeByCode,
  nodesOf,
  readTestImport,
  removeNode,
  validate,
  wrapGoldenExample,
} from "./helpers/workflow-fixtures";

const CLEAN = { valid: true, errors: [], warnings: [] };

// Workflow files in test-imports/ that are expected to import. LOOP_REAL_EXPORT.json is a real
// AI Agent Studio export; LOOP_GENERATOR_TEST.json is generated output confirmed to import.
const GOOD_TEST_IMPORTS = [
  "LOOP_REAL_EXPORT.json",
  "LOOP_GENERATOR_TEST.json",
  "INVENTORY_REORDER_CHECK.json",
  "SUPPLIER_QUALIFICATION.json",
];

const GOLDEN_EXAMPLES: [string, string][] = [
  ["Golden Example 2 (SWITCH, HUMAN approval, EMAIL)", GOLDEN_EXAMPLE_BRANCHING],
  ["Golden Example 3 (CONDITION)", GOLDEN_EXAMPLE_CONDITION],
  ["Golden Example 4 (LOOP container)", GOLDEN_EXAMPLE_FOR_LOOP],
  ["Golden Example 5 (RUN_IN_PARALLEL + CONDITION)", GOLDEN_EXAMPLE_PARALLEL_CONDITION],
];

const LOOP_ID = "1775672579497"; // the LOOP node in LOOP_REAL_EXPORT.json

function loopExport(): { wf: Workflow; loop: WorkflowNode } {
  const wf = loadTestImport("LOOP_REAL_EXPORT.json");
  return { wf, loop: nodeByCode(wf, "LOOP_THROUGH_ITEMS") };
}

function returnNode(id: string, code: string, value: string): WorkflowNode {
  return {
    id,
    code,
    type: "RETURN",
    metadata: { name: code },
    outcomes: {},
    convergenceTargetId: "end",
    inputs: [{ id: `${id}_1`, name: "returnValue", type: "string", value }],
  };
}

describe("validateWorkflowJson: known-good workflows", () => {
  it.each(GOOD_TEST_IMPORTS)("accepts test-imports/%s with no errors or warnings", (file) => {
    expect(validateWorkflowJson(readTestImport(file))).toEqual(CLEAN);
  });

  it.each(GOLDEN_EXAMPLES)("accepts %s from the knowledge base", (_name, text) => {
    expect(validate(wrapGoldenExample(text))).toEqual(CLEAN);
  });
});

describe("validateWorkflowJson: input it cannot read", () => {
  it("rejects a truncated generation as invalid JSON", () => {
    const truncated = readTestImport("LOOP_REAL_EXPORT.json").slice(0, 800);
    expect(validateWorkflowJson(truncated)).toEqual({ valid: false, errors: ["Invalid JSON"], warnings: [] });
  });

  it("rejects JSON that has no pipeline nodes", () => {
    const expected = { valid: false, errors: ["No pipeline nodes found"], warnings: [] };
    expect(validateWorkflowJson("{}")).toEqual(expected);

    const { wf } = loopExport();
    wf.Specification.dataPipeline.pipelineNodes = [];
    expect(validate(wf)).toEqual(expected);
  });
});

describe("validateWorkflowJson: START, END and wiring", () => {
  it("catches a missing END node and the edge that pointed at it", () => {
    const { wf } = loopExport();
    removeNode(wf, "end");
    const result = validate(wf);
    expect(result.valid).toBe(false);
    expect(result.errors).toEqual([
      "Missing END node (id must be 'end')",
      'Node "SUMMARIZE" outcome "success" points to non-existent node ID: end',
    ]);
  });

  it("catches a missing START node, which leaves every node unreachable", () => {
    const { wf } = loopExport();
    removeNode(wf, "start");
    const result = validate(wf);
    expect(result.errors).toEqual(["Missing START node (id must be 'start')"]);
    expect(result.warnings).toEqual([
      'Node "PARSE_INPUT_LIST" is not reachable from START (orphaned)',
      'Node "LOOP_THROUGH_ITEMS" is not reachable from START (orphaned)',
      'Node "SUMMARIZE" is not reachable from START (orphaned)',
    ]);
  });

  it("catches a duplicate node code", () => {
    const { wf } = loopExport();
    nodeByCode(wf, "SUMMARIZE").code = "PARSE_INPUT_LIST";
    expect(validate(wf)).toEqual({
      valid: false,
      errors: ["Duplicate node code: PARSE_INPUT_LIST"],
      warnings: [],
    });
  });

  it("catches an outcome that points to a node that does not exist", () => {
    const { wf } = loopExport();
    nodeByCode(wf, "SUMMARIZE").outcomes = { success: "1775672999999" };
    expect(validate(wf).errors).toEqual([
      'Node "SUMMARIZE" outcome "success" points to non-existent node ID: 1775672999999',
    ]);
  });

  it("catches a SWITCH case wired to a deleted node and reports the stranded branch", () => {
    const wf = wrapGoldenExample(GOLDEN_EXAMPLE_BRANCHING);
    removeNode(wf, "1773900005000"); // GENERATE_MEDIUM_REPORT, target of the MEDIUM case
    const result = validate(wf);
    expect(result.errors).toEqual([
      'Node "SEVERITY_ROUTE" outcome "MEDIUM" points to non-existent node ID: 1773900005000',
    ]);
    expect(result.warnings).toEqual(['Node "EMAIL_ANALYST" is not reachable from START (orphaned)']);
  });

  it("warns about a node that nothing routes to", () => {
    const { wf } = loopExport();
    nodesOf(wf).push({
      id: "1775672999000",
      type: "LLM",
      code: "UNUSED_STEP",
      metadata: { name: "Unused Step" },
      outcomes: { success: "end" },
      inputs: [{ id: "1775672999000_1", name: "prompt", type: "string", value: "Unused." }],
    });
    expect(validate(wf)).toEqual({
      valid: true,
      errors: [],
      warnings: ['Node "UNUSED_STEP" is not reachable from START (orphaned)'],
    });
  });

  it("warns about a node code that is not upper case", () => {
    const { wf } = loopExport();
    nodeByCode(wf, "SUMMARIZE").code = "summarize";
    expect(validate(wf)).toEqual({
      valid: true,
      errors: [],
      warnings: ['Node code "summarize" is not UPPER_SNAKE_CASE'],
    });
  });
});

describe("validateWorkflowJson: SWITCH, CONDITION and RETURN", () => {
  const convergenceCases: [string, string, () => Workflow][] = [
    ["SWITCH", "SEVERITY_ROUTE", () => wrapGoldenExample(GOLDEN_EXAMPLE_BRANCHING)],
    ["CONDITION", "STOCK_LEVEL_CHECK", () => loadTestImport("INVENTORY_REORDER_CHECK.json")],
    ["RETURN", "RETURN_ADEQUATE_STOCK", () => loadTestImport("INVENTORY_REORDER_CHECK.json")],
  ];

  it.each(convergenceCases)("requires convergenceTargetId on a %s node", (type, code, load) => {
    const wf = load();
    delete nodeByCode(wf, code).convergenceTargetId;
    expect(validate(wf).errors).toEqual([`Node "${code}" (${type}) missing convergenceTargetId`]);
  });

  it("rejects two SWITCH cases that go straight to RETURN nodes", () => {
    const wf = wrapGoldenExample(GOLDEN_EXAMPLE_BRANCHING);
    removeNode(wf, "1773900010000"); // EMAIL_MANAGER on the APPROVED case
    nodesOf(wf).push(returnNode("1773900010000", "RETURN_APPROVED", "APPROVED"));
    expect(validate(wf).errors).toEqual([
      'Switch "APPROVAL_DECISION" has 2 branches ending in RETURN (max 1 allowed). Branches: APPROVED, REJECTED',
    ]);
  });

  it("follows each SWITCH branch through intermediate nodes to find a RETURN", () => {
    const wf = wrapGoldenExample(GOLDEN_EXAMPLE_BRANCHING);
    nodeByCode(wf, "EMAIL_ANALYST").outcomes = { success: "1773900012000" };
    nodeByCode(wf, "SUMMARIZE_LOW").outcomes = { success: "1773900013000" };
    nodesOf(wf).push(returnNode("1773900012000", "RETURN_MEDIUM", "MEDIUM"));
    nodesOf(wf).push(returnNode("1773900013000", "RETURN_LOW", "LOW"));
    expect(validate(wf).errors).toEqual([
      'Switch "SEVERITY_ROUTE" has 2 branches ending in RETURN (max 1 allowed). Branches: MEDIUM, LOW',
    ]);
  });

  it("accepts one RETURN branch per SWITCH", () => {
    const wf = wrapGoldenExample(GOLDEN_EXAMPLE_BRANCHING);
    nodeByCode(wf, "SUMMARIZE_LOW").outcomes = { success: "1773900013000" };
    nodesOf(wf).push(returnNode("1773900013000", "RETURN_LOW", "LOW"));
    expect(validate(wf)).toEqual(CLEAN);
  });

  it("warns when a SWITCH uses the CONDITION input name", () => {
    const wf = wrapGoldenExample(GOLDEN_EXAMPLE_BRANCHING);
    nodeByCode(wf, "SEVERITY_ROUTE").inputs![0].name = "condition";
    expect(validate(wf)).toEqual({
      valid: true,
      errors: [],
      warnings: ['Switch node "SEVERITY_ROUTE" uses input name "condition" (should be "caseExpression")'],
    });
  });
});

describe("validateWorkflowJson: LOOP containers", () => {
  it("rejects a LOOP typed FOR_LOOP", () => {
    const { wf, loop } = loopExport();
    loop.type = "FOR_LOOP";
    expect(validate(wf).errors).toEqual([
      'Node "LOOP_THROUGH_ITEMS" uses type "FOR_LOOP" which is invalid — use "LOOP" (container node with nested sub-pipeline)',
    ]);
  });

  it("rejects PO_LINE_VALIDATOR.json, which uses the flat FOR_LOOP shape", () => {
    expect(validateWorkflowJson(readTestImport("PO_LINE_VALIDATOR.json"))).toEqual({
      valid: false,
      errors: [
        'Node "LOOP_THROUGH_LINES" uses type "FOR_LOOP" which is invalid — use "LOOP" (container node with nested sub-pipeline)',
      ],
      warnings: [],
    });
  });

  it("rejects a LOOP with no nested sub-pipeline", () => {
    const { wf, loop } = loopExport();
    delete loop.metadata!.dataPipeline;
    expect(validate(wf).errors).toEqual([
      'Loop node "LOOP_THROUGH_ITEMS" missing nested sub-pipeline in metadata.dataPipeline.pipelineNodes — LOOP is a container node',
    ]);
  });

  it("rejects inner START and END nodes whose ids are not derived from the loop id", () => {
    const { wf, loop } = loopExport();
    const inner = loop.metadata!.dataPipeline!.pipelineNodes;
    inner.find((n) => n.id === `start_${LOOP_ID}`)!.id = "start";
    inner.find((n) => n.id === `end_${LOOP_ID}`)!.id = "end";
    expect(validate(wf).errors).toEqual([
      `Loop node "LOOP_THROUGH_ITEMS" missing inner START node (id should be "start_${LOOP_ID}")`,
      `Loop node "LOOP_THROUGH_ITEMS" missing inner END node (id should be "end_${LOOP_ID}")`,
    ]);
  });

  it("rejects a LOOP with no success outcome, which strands the node after it", () => {
    const { wf, loop } = loopExport();
    loop.outcomes = {};
    const result = validate(wf);
    expect(result.errors).toEqual([
      'Loop node "LOOP_THROUGH_ITEMS" missing "success" outcome (should point to node after loop)',
    ]);
    expect(result.warnings).toEqual(['Node "SUMMARIZE" is not reachable from START (orphaned)']);
  });

  it('warns when the LOOP input is not named "collection"', () => {
    const { wf, loop } = loopExport();
    loop.inputs![0].name = "list";
    expect(validate(wf)).toEqual({
      valid: true,
      errors: [],
      warnings: ['Loop node "LOOP_THROUGH_ITEMS" input should be named "collection" (has "list")'],
    });
  });

  it("warns when the LOOP has no loopType", () => {
    const { wf, loop } = loopExport();
    delete loop.metadata!.loopType;
    expect(validate(wf)).toEqual({
      valid: true,
      errors: [],
      warnings: ['Loop node "LOOP_THROUGH_ITEMS" missing metadata.loopType (should be "SEQUENTIAL" or "PARALLEL")'],
    });
  });
});

describe("validateWorkflowJson: BO, CODE, EMAIL, HUMAN and RUN_IN_PARALLEL nodes", () => {
  it("rejects a BO node whose ObjectCode lost the suffix its dependency has", () => {
    const wf = loadTestImport("INVENTORY_REORDER_CHECK.json");
    nodeByCode(wf, "LOOKUP_ON_HAND_BALANCE").metadata!.businessObjectCode = "ORA_SCM_INVENTORY_ONHANDBALANCES";
    expect(validate(wf).errors).toEqual([
      'BO node "LOOKUP_ON_HAND_BALANCE" references ObjectCode "ORA_SCM_INVENTORY_ONHANDBALANCES" not found in dependencies',
    ]);
  });

  it("rejects a BO node with no businessObjectCode", () => {
    const wf = loadTestImport("INVENTORY_REORDER_CHECK.json");
    delete nodeByCode(wf, "LOOKUP_ON_HAND_BALANCE").metadata!.businessObjectCode;
    expect(validate(wf).errors).toEqual(['BO node "LOOKUP_ON_HAND_BALANCE" missing metadata.businessObjectCode']);
  });

  it("rejects a CODE node with no sourceCode", () => {
    const wf = loadTestImport("INVENTORY_REORDER_CHECK.json");
    delete nodeByCode(wf, "BUILD_INVENTORY_QUERY").metadata!.sourceCode;
    expect(validate(wf).errors).toEqual(['Code node "BUILD_INVENTORY_QUERY" missing metadata.sourceCode']);
  });

  it("warns when an EMAIL node does not have exactly five inputs", () => {
    const wf = loadTestImport("INVENTORY_REORDER_CHECK.json");
    nodeByCode(wf, "SEND_REORDER_ALERT").inputs!.pop(); // drop "attachments"
    expect(validate(wf)).toEqual({
      valid: true,
      errors: [],
      warnings: ['Email node "SEND_REORDER_ALERT" should have exactly 5 inputs (has 4)'],
    });
  });

  it("warns when a workflow with a HUMAN node does not set humanApprovalFlag", () => {
    const wf = wrapGoldenExample(GOLDEN_EXAMPLE_BRANCHING);
    wf.Specification.humanApprovalFlag = false;
    expect(validate(wf)).toEqual({
      valid: true,
      errors: [],
      warnings: ["Workflow has HUMAN nodes but humanApprovalFlag is not true"],
    });
  });

  it("rejects a RUN_IN_PARALLEL node with no convergenceTargetId", () => {
    const wf = loadTestImport("SUPPLIER_QUALIFICATION.json");
    delete nodeByCode(wf, "PARALLEL_SUPPLIER_LOOKUPS").convergenceTargetId;
    expect(validate(wf).errors).toEqual(['Parallel node "PARALLEL_SUPPLIER_LOOKUPS" missing convergenceTargetId']);
  });

  it("rejects a RUN_IN_PARALLEL node with no success (merge) outcome", () => {
    const wf = loadTestImport("SUPPLIER_QUALIFICATION.json");
    delete nodeByCode(wf, "PARALLEL_SUPPLIER_LOOKUPS").outcomes!.success;
    expect(validate(wf).errors).toEqual([
      'Parallel node "PARALLEL_SUPPLIER_LOOKUPS" missing "success" outcome (merge point after all branches)',
    ]);
  });

  it("warns when a RUN_IN_PARALLEL node has a single branch", () => {
    const wf = loadTestImport("SUPPLIER_QUALIFICATION.json");
    delete nodeByCode(wf, "PARALLEL_SUPPLIER_LOOKUPS").outcomes!.branch_2;
    expect(validate(wf)).toEqual({
      valid: true,
      errors: [],
      warnings: [
        'Node "FETCH_SUPPLIER_POS" is not reachable from START (orphaned)',
        'Parallel node "PARALLEL_SUPPLIER_LOOKUPS" has fewer than 2 branches (1)',
      ],
    });
  });
});

// Regression tests for validator gaps that used to be marked `it.fails`.
describe("validateWorkflowJson: formerly known gaps", () => {
  it("flags a SWITCH case whose target is left empty", () => {
    const wf = wrapGoldenExample(GOLDEN_EXAMPLE_BRANCHING);
    nodeByCode(wf, "SEVERITY_ROUTE").outcomes!.MEDIUM = "";
    const result = validate(wf);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Switch node "SEVERITY_ROUTE" case "MEDIUM" has no target node');
  });

  it("flags a SWITCH case whose target is null", () => {
    const wf = wrapGoldenExample(GOLDEN_EXAMPLE_BRANCHING);
    (nodeByCode(wf, "SEVERITY_ROUTE").outcomes as Record<string, unknown>).MEDIUM = null;
    const result = validate(wf);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Switch node "SEVERITY_ROUTE" case "MEDIUM" has no target node');
  });

  it("flags a node inside a LOOP body that points to a node that does not exist", () => {
    const { wf, loop } = loopExport();
    const body = loop.metadata!.dataPipeline!.pipelineNodes.find((n) => n.code === "DESCRIBE_ITEM")!;
    body.outcomes = { success: "1775672999999" };
    expect(validate(wf)).toEqual({
      valid: false,
      errors: [
        'Node "DESCRIBE_ITEM" in loop "LOOP_THROUGH_ITEMS" outcome "success" points to non-existent node ID: 1775672999999',
      ],
      warnings: [],
    });
  });

  it("flags a LOOP body node that points to a top-level node instead of the inner END", () => {
    const { wf, loop } = loopExport();
    const body = loop.metadata!.dataPipeline!.pipelineNodes.find((n) => n.code === "DESCRIBE_ITEM")!;
    body.outcomes = { success: "end" };
    expect(validate(wf).errors).toEqual([
      'Node "DESCRIBE_ITEM" in loop "LOOP_THROUGH_ITEMS" outcome "success" points to non-existent node ID: end',
    ]);
  });

  it(`accepts LOOP body references to the inner start_${LOOP_ID} and end_${LOOP_ID} ids`, () => {
    const { wf, loop } = loopExport();
    const body = loop.metadata!.dataPipeline!.pipelineNodes;
    expect(body.find((n) => n.code === "DESCRIBE_ITEM")!.outcomes).toEqual({ success: `end_${LOOP_ID}` });
    expect(validate(wf)).toEqual(CLEAN);
  });
});

describe("validateWorkflowJson: malformed input does not throw", () => {
  it("reports JSON null as having no pipeline nodes", () => {
    expect(validateWorkflowJson("null")).toEqual({ valid: false, errors: ["No pipeline nodes found"], warnings: [] });
  });

  it("reports pipelineNodes that is not an array", () => {
    const expected = {
      valid: false,
      errors: ["Specification.dataPipeline.pipelineNodes is not an array"],
      warnings: [],
    };
    for (const value of [{ start: {} }, "start", 42, true]) {
      const { wf } = loopExport();
      (wf.Specification.dataPipeline as Record<string, unknown>).pipelineNodes = value;
      expect(validate(wf)).toEqual(expected);
    }
  });

  it("reports a node with no code instead of crashing", () => {
    const { wf } = loopExport();
    delete nodeByCode(wf, "SUMMARIZE").code;
    expect(validate(wf)).toEqual({ valid: false, errors: ['Node "1775672786309" missing code'], warnings: [] });
  });
});
