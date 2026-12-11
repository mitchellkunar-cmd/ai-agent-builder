import { describe, expect, it } from "vitest";
import { fixWorkflowJson } from "../src/lib/fix-workflow";
import { GOLDEN_EXAMPLE_BRANCHING } from "../src/lib/knowledge/golden-example-2";
import { GOLDEN_EXAMPLE_CONDITION } from "../src/lib/knowledge/golden-example-3";
import { GOLDEN_EXAMPLE_FOR_LOOP } from "../src/lib/knowledge/golden-example-4";
import { GOLDEN_EXAMPLE_PARALLEL_CONDITION } from "../src/lib/knowledge/golden-example-5";
import {
  type Workflow,
  type WorkflowNode,
  fix,
  loadTestImport,
  nodeByCode,
  nodesOf,
  readTestImport,
  removeNode,
  validate,
  wrapGoldenExample,
} from "./helpers/workflow-fixtures";

const CLEAN = { valid: true, errors: [], warnings: [] };

const ALL_TEST_IMPORTS = [
  "LOOP_REAL_EXPORT.json",
  "LOOP_GENERATOR_TEST.json",
  "INVENTORY_REORDER_CHECK.json",
  "SUPPLIER_QUALIFICATION.json",
  "PO_LINE_VALIDATOR.json",
];

const nodeById = (wf: Workflow, id: string) => nodesOf(wf).find((n) => n.id === id)!;
const golden2 = () => wrapGoldenExample(GOLDEN_EXAMPLE_BRANCHING);
const inventory = () => loadTestImport("INVENTORY_REORDER_CHECK.json");

/** Put a value the WorkflowNode type does not allow (e.g. an outcomes array) on a node. */
function setRawOutcomes(node: WorkflowNode, value: unknown): void {
  (node as { outcomes?: unknown }).outcomes = value;
}

/** LOOP_REAL_EXPORT.json with one extra top-level node routed in before SUMMARIZE. */
function withExtraNode(extra: WorkflowNode): Workflow {
  const wf = loadTestImport("LOOP_REAL_EXPORT.json");
  nodeByCode(wf, "LOOP_THROUGH_ITEMS").outcomes = { success: extra.id };
  nodesOf(wf).push({ outcomes: { success: "1775672786309" }, ...extra });
  return wf;
}

describe("fixWorkflowJson: input it cannot process", () => {
  it("returns text that is not valid JSON unchanged", () => {
    const truncated = readTestImport("LOOP_REAL_EXPORT.json").slice(0, 800);
    expect(fixWorkflowJson(truncated)).toBe(truncated);
  });

  it("returns JSON with no pipeline nodes unchanged, without reformatting it", () => {
    const json = '{"Name":"No pipeline","Specification":{}}';
    expect(fixWorkflowJson(json)).toBe(json);
  });
});

describe("fixWorkflowJson: known-good workflows", () => {
  it.each(ALL_TEST_IMPORTS)("does not change the content of test-imports/%s", (file) => {
    const raw = readTestImport(file);
    expect(JSON.parse(fixWorkflowJson(raw))).toEqual(JSON.parse(raw));
  });

  it.each([GOLDEN_EXAMPLE_BRANCHING, GOLDEN_EXAMPLE_CONDITION, GOLDEN_EXAMPLE_FOR_LOOP, GOLDEN_EXAMPLE_PARALLEL_CONDITION])(
    "does not change golden example %#",
    (text) => {
      const wf = wrapGoldenExample(text);
      expect(fix(wf)).toEqual(wf);
    },
  );
});

describe("fixWorkflowJson: node codes and names", () => {
  it("derives an UPPER_SNAKE_CASE code from the label, dropping punctuation", () => {
    const wf = withExtraNode({ id: "1775672800000", type: "LLM", label: "Look up on-hand balance (v2)", inputs: [] });
    const node = nodeById(fix(wf), "1775672800000");
    expect(node.code).toBe("LOOK_UP_ONHAND_BALANCE_V2");
    expect(node.metadata!.name).toBe("Look up on-hand balance (v2)");
    expect(node).not.toHaveProperty("label");
  });

  it("derives the code from metadata.name when there is no label", () => {
    const wf = withExtraNode({ id: "1775672800000", type: "LLM", metadata: { name: "Score Supplier" }, inputs: [] });
    expect(nodeById(fix(wf), "1775672800000").code).toBe("SCORE_SUPPLIER");
  });

  it('falls back to "UNKNOWN" when there is nothing to derive a code from', () => {
    const wf = withExtraNode({ id: "1775672800000", type: "LLM", inputs: [] });
    expect(nodeById(fix(wf), "1775672800000").code).toBe("UNKNOWN");
  });

  it("names the start and end nodes START and END and resets their metadata", () => {
    const wf = loadTestImport("LOOP_REAL_EXPORT.json");
    for (const id of ["start", "end"]) {
      const node = nodeById(wf, id);
      delete node.code;
      node.metadata = { name: "Something else" };
    }
    const fixed = fix(wf);
    expect(fixed).toEqual(loadTestImport("LOOP_REAL_EXPORT.json"));
  });

  it("keeps an existing code and metadata.name, and still drops the label", () => {
    const wf = loadTestImport("LOOP_REAL_EXPORT.json");
    nodeByCode(wf, "SUMMARIZE").label = "Write The Summary";
    const fixed = fix(wf);
    expect(nodeById(fixed, "1775672786309")).toEqual(nodeById(loadTestImport("LOOP_REAL_EXPORT.json"), "1775672786309"));
  });
});

describe("fixWorkflowJson: outcomes", () => {
  it('converts outcome arrays to objects, mapping "onSuccess" to "success" and keeping case labels', () => {
    const wf = golden2();
    const asArray = (outcomes: Record<string, string>, renameSuccess: string) =>
      Object.entries(outcomes).map(([label, targetId], i) => ({
        id: `x_${i}`,
        label: label === "success" ? renameSuccess : label,
        targetId,
      }));
    const route = nodeByCode(wf, "SEVERITY_ROUTE");
    const classify = nodeByCode(wf, "CLASSIFY_SEVERITY");
    const email = nodeByCode(wf, "EMAIL_ANALYST");
    setRawOutcomes(route, asArray(route.outcomes!, "onSuccess"));
    setRawOutcomes(classify, asArray(classify.outcomes!, "onSuccess"));
    setRawOutcomes(email, asArray(email.outcomes!, "success"));

    expect(fix(wf)).toEqual(golden2());
  });
});

describe("fixWorkflowJson: CODE nodes", () => {
  // The output schema every CODE node in a real export carries.
  const realCodeSpec = nodeByCode(inventory(), "BUILD_INVENTORY_QUERY").outputSpecification;

  it.each([
    ["missing", undefined],
    ["blank", " "],
    ["an empty object", "{}"],
  ])("fills an outputSpecification that is %s with the spec real exports use", (_label, spec) => {
    const wf = inventory();
    nodeByCode(wf, "BUILD_INVENTORY_QUERY").outputSpecification = spec;
    expect(nodeByCode(fix(wf), "BUILD_INVENTORY_QUERY").outputSpecification).toBe(realCodeSpec);
  });

  it("keeps a custom outputSpecification", () => {
    const custom = '{"type":"object","properties":{"result":{"type":"string"}}}';
    const wf = inventory();
    nodeByCode(wf, "BUILD_INVENTORY_QUERY").outputSpecification = custom;
    expect(nodeByCode(fix(wf), "BUILD_INVENTORY_QUERY").outputSpecification).toBe(custom);
  });

  it('defaults returnType to "object" but keeps one that is set', () => {
    const wf = inventory();
    delete nodeByCode(wf, "BUILD_INVENTORY_QUERY").metadata!.returnType;
    expect(nodeByCode(fix(wf), "BUILD_INVENTORY_QUERY").metadata!.returnType).toBe("object");

    // Golden Example 2's CHECK_APPROVAL returns a string for the Switch that follows it.
    expect(nodeByCode(fix(golden2()), "CHECK_APPROVAL").metadata!.returnType).toBe("string");
  });

  it("turns a multi-line function main() into one line of top-level statements", () => {
    const wf = golden2();
    nodeByCode(wf, "CHECK_APPROVAL").metadata!.sourceCode = [
      "function main(input) {",
      "  let review = input.pipelineData['1773900004000'];",
      "  let severity = input.pipelineData[\"1773900001000\"];",
      "  return review && severity ? 'APPROVED' : 'REJECTED';",
      "}",
    ].join("\n");
    expect(nodeByCode(fix(wf), "CHECK_APPROVAL").metadata!.sourceCode).toBe(
      "let review = $context.$nodes.MANAGER_REVIEW.$output; " +
        "let severity = $context.$nodes.CLASSIFY_SEVERITY.$output; " +
        "return review && severity ? 'APPROVED' : 'REJECTED';",
    );
  });

  it("uses UNKNOWN for a pipelineData id that matches no node", () => {
    const wf = golden2();
    nodeByCode(wf, "CHECK_APPROVAL").metadata!.sourceCode =
      "function main(input) { return input.pipelineData['1773900999000']; }";
    expect(nodeByCode(fix(wf), "CHECK_APPROVAL").metadata!.sourceCode).toBe("return $context.$nodes.UNKNOWN.$output;");
  });

  it("leaves a script without a function main() wrapper as it is", () => {
    const wf = inventory();
    const source = nodeByCode(wf, "BUILD_INVENTORY_QUERY").metadata!.sourceCode;
    expect(nodeByCode(fix(wf), "BUILD_INVENTORY_QUERY").metadata!.sourceCode).toBe(source);
  });
});

describe("fixWorkflowJson: CONDITION, SWITCH and RETURN", () => {
  it("leaves CONDITION outcomes alone unless there are exactly two non-boolean keys", () => {
    const wf = inventory();
    const condition = nodeByCode(wf, "STOCK_LEVEL_CHECK");
    condition.outcomes = { LOW: "1773900105000", OK: "1773900106000", UNKNOWN: "end" };
    expect(nodeByCode(fix(wf), "STOCK_LEVEL_CHECK").outcomes).toEqual(condition.outcomes);
  });

  it.each([
    ["SWITCH", "SEVERITY_ROUTE", golden2],
    ["CONDITION", "STOCK_LEVEL_CHECK", inventory],
    ["RETURN", "RETURN_ADEQUATE_STOCK", inventory],
  ] as [string, string, () => Workflow][])('adds convergenceTargetId "end" to a %s node that lacks one', (_type, code, load) => {
    const wf = load();
    delete nodeByCode(wf, code).convergenceTargetId;
    const fixed = fix(wf);
    expect(nodeByCode(fixed, code).convergenceTargetId).toBe("end");
    expect(validate(fixed)).toEqual(CLEAN);
  });

  it("keeps a convergenceTargetId that is already set", () => {
    const wf = golden2();
    nodeByCode(wf, "SEVERITY_ROUTE").convergenceTargetId = "1773900008000";
    expect(nodeByCode(fix(wf), "SEVERITY_ROUTE").convergenceTargetId).toBe("1773900008000");
  });

  it("clears the outcomes of a RETURN node", () => {
    const wf = inventory();
    nodeByCode(wf, "RETURN_ADEQUATE_STOCK").outcomes = { success: "end" };
    expect(fix(wf)).toEqual(inventory());
  });
});

describe("fixWorkflowJson: EMAIL nodes and humanApprovalFlag", () => {
  it('sets a missing EMAIL metadata.type to "GENERIC" and keeps one that is set', () => {
    const wf = golden2();
    delete nodeByCode(wf, "EMAIL_ANALYST").metadata!.type;
    nodeByCode(wf, "EMAIL_MANAGER").metadata!.type = "CUSTOM";
    const fixed = fix(wf);
    expect(nodeByCode(fixed, "EMAIL_ANALYST").metadata!.type).toBe("GENERIC");
    expect(nodeByCode(fixed, "EMAIL_MANAGER").metadata!.type).toBe("CUSTOM");
  });

  it("sets humanApprovalFlag to true when there is a HUMAN node", () => {
    const wf = golden2();
    wf.Specification.humanApprovalFlag = false;
    const fixed = fix(wf);
    expect(fixed.Specification.humanApprovalFlag).toBe(true);
    expect(validate(fixed)).toEqual(CLEAN);
  });

  it("sets humanApprovalFlag to false when there is no HUMAN node", () => {
    const wf = inventory();
    wf.Specification.humanApprovalFlag = true;
    expect(fix(wf).Specification.humanApprovalFlag).toBe(false);
  });
});

describe("fixWorkflowJson then validateWorkflowJson (the app's build pipeline)", () => {
  it("turns a generation with several fixable mistakes back into the working export", () => {
    const wf = inventory();
    const condition = nodeByCode(wf, "STOCK_LEVEL_CHECK");
    condition.inputs![0].name = "caseExpression";
    condition.outcomes = { BELOW_THRESHOLD: "1773900105000", ADEQUATE: "1773900106000" };
    delete condition.convergenceTargetId;
    const returnStep = nodeByCode(wf, "RETURN_ADEQUATE_STOCK");
    delete returnStep.convergenceTargetId;
    returnStep.outcomes = { success: "end" };
    const codeStep = nodeByCode(wf, "BUILD_INVENTORY_QUERY");
    codeStep.inputs = [{ id: "1773900102000_1", name: "data", value: "{{$context.$nodes.EXTRACT_ITEM_DETAILS.$output}}" }];
    codeStep.outputSpecification = " ";
    nodeByCode(wf, "LOOKUP_ON_HAND_BALANCE").outputSpecification = '{"type":"object"}';
    delete nodeByCode(wf, "SEND_REORDER_ALERT").metadata!.type;

    const before = validate(wf);
    expect(before.valid).toBe(false);
    expect(before.errors).toHaveLength(4);

    const fixed = fix(wf);
    expect(validate(fixed)).toEqual(CLEAN);
    expect(fixed).toEqual(inventory());
  });

  it("does not hide structural errors it cannot fix", () => {
    const broken: [string, Workflow][] = [];

    broken.push(["FOR_LOOP", loadTestImport("PO_LINE_VALIDATOR.json")]);

    const missingEnd = loadTestImport("SUPPLIER_QUALIFICATION.json");
    removeNode(missingEnd, "end");
    broken.push(["missing END", missingEnd]);

    const duplicate = loadTestImport("SUPPLIER_QUALIFICATION.json");
    nodeByCode(duplicate, "SUMMARIZE_QUALIFIED").code = "SCORE_SUPPLIER";
    broken.push(["duplicate code", duplicate]);

    const dangling = golden2();
    nodeByCode(dangling, "SEVERITY_ROUTE").outcomes!.LOW = "1773900999000";
    broken.push(["dangling SWITCH case", dangling]);

    for (const [label, wf] of broken) {
      const before = validate(wf);
      expect(before.valid, label).toBe(false);
      expect(validate(fix(wf)).errors, label).toEqual(before.errors);
    }
  });

  it("is idempotent", () => {
    const wf = golden2();
    const classify = nodeByCode(wf, "CLASSIFY_SEVERITY");
    delete classify.code;
    classify.label = "Classify Severity";
    setRawOutcomes(classify, [{ id: "1_1", label: "onSuccess", targetId: "1773900002000" }]);
    nodeByCode(wf, "MANAGER_REVIEW").inputs![0].id = "1_1";
    nodeByCode(wf, "CHECK_APPROVAL").metadata!.sourceCode =
      "function main(input) {\n  return input.pipelineData['1773900004000'].$actionPerformed;\n}";

    const once = fixWorkflowJson(JSON.stringify(wf));
    expect(fixWorkflowJson(once)).toBe(once);
  });
});

// Asserts the correct behavior and currently FAILS, so it is marked `it.fails`. When the fixer
// is fixed, Vitest reports this test as failing: remove `.fails` then.
describe("fixWorkflowJson: known bug", () => {
  // The pipelineData rewrite builds the reference from the referenced node's metadata.name
  // (ref.label || ref.metadata?.name || ref.code), so it only works when the name happens to
  // snake-case to the code. $context.$nodes.<X> must use the node's code.
  it.fails("rewrites pipelineData references to the referenced node's code, not its name", () => {
    const wf = golden2();
    nodeByCode(wf, "CLASSIFY_SEVERITY").metadata!.name = "Classify ticket severity";
    nodeByCode(wf, "CHECK_APPROVAL").metadata!.sourceCode =
      "function main(input) { return input.pipelineData['1773900001000'].Severity; }";
    expect(nodeByCode(fix(wf), "CHECK_APPROVAL").metadata!.sourceCode).toBe(
      "return $context.$nodes.CLASSIFY_SEVERITY.$output.Severity;",
    );
  });
});
