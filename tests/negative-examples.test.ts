import { describe, expect, it } from "vitest";
import { NEGATIVE_EXAMPLES } from "../src/lib/knowledge/negative-examples";
import { GOLDEN_EXAMPLE_BRANCHING } from "../src/lib/knowledge/golden-example-2";
import {
  type Workflow,
  type WorkflowInput,
  type WorkflowNode,
  fix,
  loadTestImport,
  nodeByCode,
  nodesOf,
  parseNegativeExamples,
  removeNode,
  snippetJson,
  validate,
  wrapGoldenExample,
} from "./helpers/workflow-fixtures";

// Each WRONG/CORRECT pair in src/lib/knowledge/negative-examples.ts is applied to a real
// workflow (a test-imports/ file or a golden example) and run through the fixer and validator.
// The snippets are read from the knowledge file itself, so the tests follow it when it changes.

const CLEAN = { valid: true, errors: [], warnings: [] };
const PAIRS = parseNegativeExamples(NEGATIVE_EXAMPLES);

// What guards against each WRONG pattern. "prompt only" means neither the fixer nor the
// validator checks it: the model is only told not to do it.
const COVERAGE: Record<string, string> = {
  "Outcomes as arrays": "validator rejects, fixer converts",
  'Missing "code" field, using "label" instead': "fixer derives the code",
  "Code node with function main() wrapper": "fixer unwraps",
  "Code node referencing pipelineData": "fixer rewrites, inside a function main() wrapper",
  "Code node with inputs": "validator warns, fixer clears",
  "Using {{expressions}} inside Code node sourceCode": "prompt only",
  'HUMAN node input with "id" field': "validator rejects, fixer removes",
  "Two RETURN nodes under same SWITCH": "validator rejects",
  "BO_FUNCTION with non-empty outputSpecification": "fixer resets",
  "Accessing Code node output without .result": "prompt only",
  "Using CONDITION with named outcome keys (SWITCH syntax)": "validator rejects, fixer renames",
  "Using SWITCH for a simple null/boolean check": "validator warns when outcomes are true/false",
  'Using CONDITION input name "caseExpression"': "validator rejects, fixer renames",
  'Using type "FOR_LOOP" with flat loop/success outcomes': "validator rejects",
};

function pair(titleStart: string) {
  const found = PAIRS.find((p) => p.title.startsWith(titleStart));
  if (!found) throw new Error(`negative-examples.ts has no pair starting "${titleStart}"`);
  return {
    ...found,
    wrongJson: snippetJson(found.wrong) ?? {},
    correctJson: snippetJson(found.correct) ?? {},
  };
}

const golden2 = () => wrapGoldenExample(GOLDEN_EXAMPLE_BRANCHING);
const inventory = () => loadTestImport("INVENTORY_REORDER_CHECK.json");
const nodeById = (wf: Workflow, id: string) => nodesOf(wf).find((n) => n.id === id)!;

describe("negative-examples.ts", () => {
  it("lists every pair this suite covers, each with a WRONG and a CORRECT snippet", () => {
    expect(PAIRS.map((p) => p.title)).toEqual(Object.keys(COVERAGE));
    for (const p of PAIRS) {
      expect(p.wrong, p.title).toBeTruthy();
      expect(p.correct, p.title).toBeTruthy();
    }
  });
});

describe("WRONG: Outcomes as arrays", () => {
  const p = pair("Outcomes as arrays");
  const broken = () => {
    const wf = golden2();
    // The snippet's targetId 1773900002000 is CLASSIFY_SEVERITY's real successor in Golden Example 2.
    nodeByCode(wf, "CLASSIFY_SEVERITY").outcomes = p.wrongJson.outcomes as Record<string, string>;
    return wf;
  };

  it("is rejected by the validator", () => {
    const result = validate(broken());
    expect(result.valid).toBe(false);
    expect(result.errors).toEqual([expect.stringContaining('Node "CLASSIFY_SEVERITY" outcome "0"')]);
  });

  it("is converted by the fixer to the CORRECT object form", () => {
    const fixed = fix(broken());
    expect(nodeByCode(fixed, "CLASSIFY_SEVERITY").outcomes).toEqual(p.correctJson.outcomes);
    expect(fixed).toEqual(golden2());
    expect(validate(fixed)).toEqual(CLEAN);
  });
});

describe('WRONG: Missing "code" field, using "label" instead', () => {
  const p = pair("Missing");
  const broken = () => {
    const wf = golden2();
    const original = nodeById(wf, "1773900001000");
    removeNode(wf, "1773900001000");
    // The WRONG node from the snippet (no code, no metadata, a label), with the real node's wiring.
    nodesOf(wf).push({
      ...(p.wrongJson as unknown as WorkflowNode),
      inputs: original.inputs,
      outcomes: original.outcomes,
      outputSpecification: original.outputSpecification,
    });
    return wf;
  };

  it("is fixed: code and metadata.name are derived from the label, and the label is dropped", () => {
    const correct = p.correctJson as unknown as WorkflowNode;
    const fixedNode = nodeById(fix(broken()), "1773900001000");
    expect(fixedNode.code).toBe(correct.code);
    expect(fixedNode.metadata).toEqual(correct.metadata);
    expect(fixedNode).not.toHaveProperty("label");
    expect(validate(fix(broken()))).toEqual(CLEAN);
  });

  // Regression: validateWorkflowJson used to throw "Cannot read properties of undefined (reading
  // 'toUpperCase')" in its UPPER_SNAKE_CASE check when a node had no code.
  it("is reported by the validator instead of crashing it", () => {
    expect(() => validate(broken())).not.toThrow();
    const result = validate(broken());
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Node "1773900001000" missing code');
  });
});

describe("WRONG: Code node with function main() wrapper / referencing pipelineData", () => {
  const wrapper = pair("Code node with function main()");
  const pipelineData = pair("Code node referencing pipelineData");

  it("is fixed: the wrapper is removed and pipelineData becomes a $context.$nodes reference", () => {
    const wf = golden2();
    // The snippet reads pipelineData['1773900001000'], which is CLASSIFY_SEVERITY in Golden Example 2.
    nodeByCode(wf, "CHECK_APPROVAL").metadata!.sourceCode = wrapper.wrongJson.sourceCode as string;
    const source = nodeByCode(fix(wf), "CHECK_APPROVAL").metadata!.sourceCode!;

    expect(source).toBe("var data = $context.$nodes.CLASSIFY_SEVERITY.$output; return data;");
    expect(source).toContain(pipelineData.correct.replace("NODE_CODE", "CLASSIFY_SEVERITY"));
    expect(source).not.toContain(pipelineData.wrong);
    expect(source).not.toContain("function main");
  });
});

describe("WRONG: Code node with inputs", () => {
  const p = pair("Code node with inputs");
  const broken = () => {
    const wf = golden2();
    nodeByCode(wf, "CHECK_APPROVAL").inputs = p.wrongJson.inputs as WorkflowInput[];
    return wf;
  };

  it("draws a validator warning", () => {
    expect(validate(broken())).toEqual({
      valid: true,
      errors: [],
      warnings: ['Code node "CHECK_APPROVAL" has inputs (should be empty [])'],
    });
  });

  it("is fixed to the CORRECT empty inputs", () => {
    const fixed = fix(broken());
    expect(nodeByCode(fixed, "CHECK_APPROVAL").inputs).toEqual(p.correctJson.inputs);
    expect(validate(fixed)).toEqual(CLEAN);
  });
});

describe("WRONG: Using {{expressions}} inside Code node sourceCode (prompt only)", () => {
  it("leaves the CORRECT plain $context form untouched and valid", () => {
    const p = pair("Using {{expressions}}");
    const wf = golden2();
    nodeByCode(wf, "CHECK_APPROVAL").metadata!.sourceCode = p.correctJson.sourceCode as string;
    expect(nodeByCode(fix(wf), "CHECK_APPROVAL").metadata!.sourceCode).toBe(p.correctJson.sourceCode);
    expect(validate(wf)).toEqual(CLEAN);
  });
});

describe('WRONG: HUMAN node input with "id" field', () => {
  const p = pair("HUMAN node input");
  const broken = () => {
    const wf = golden2();
    nodeByCode(wf, "MANAGER_REVIEW").inputs![0].id = (p.wrongJson.inputs as WorkflowInput[])[0].id;
    return wf;
  };

  it("is rejected by the validator", () => {
    expect(validate(broken()).errors).toEqual(['Human node "MANAGER_REVIEW" input should NOT have an "id" field']);
  });

  it("is fixed by removing the id", () => {
    const fixed = fix(broken());
    const correctInput = (p.correctJson.inputs as WorkflowInput[])[0];
    expect(Object.keys(nodeByCode(fixed, "MANAGER_REVIEW").inputs![0]).sort()).toEqual(
      Object.keys(correctInput).sort(),
    );
    expect(fixed).toEqual(golden2());
  });
});

describe("WRONG: Two RETURN nodes under same SWITCH", () => {
  const p = pair("Two RETURN nodes");
  const returnNode = (id: string, code: string): WorkflowNode => ({
    id,
    code,
    type: "RETURN",
    metadata: { name: code },
    outcomes: {},
    convergenceTargetId: "end",
    inputs: [{ id: `${id}_1`, name: "returnValue", type: "string", value: code }],
  });
  // Rewire Golden Example 2's APPROVAL_DECISION switch to the snippet's outcomes.
  const withOutcomes = (outcomes: Record<string, string>, extraNodes: WorkflowNode[]) => {
    const wf = golden2();
    removeNode(wf, "1773900010000"); // EMAIL_MANAGER
    removeNode(wf, "1773900011000"); // RETURN_REJECTED
    nodeByCode(wf, "APPROVAL_DECISION").outcomes = outcomes;
    nodesOf(wf).push(...extraNodes);
    return wf;
  };
  const broken = () =>
    withOutcomes(p.wrongJson.outcomes as Record<string, string>, [
      returnNode("return_found_node", "RETURN_FOUND"),
      returnNode("return_not_found_node", "RETURN_NOT_FOUND"),
    ]);

  it("is rejected by the validator", () => {
    expect(validate(broken()).errors).toEqual([
      'Switch "APPROVAL_DECISION" has 2 branches ending in RETURN (max 1 allowed). Branches: FOUND, NOT_FOUND',
    ]);
  });

  it("is still rejected after the fixer runs (the fixer cannot rewire branches)", () => {
    expect(validate(fix(broken())).valid).toBe(false);
  });

  it("accepts the CORRECT form: one RETURN, the other branch continues to END", () => {
    const wf = withOutcomes(p.correctJson.outcomes as Record<string, string>, [
      {
        id: "summarize_node_then_end",
        code: "SUMMARIZE_FOUND",
        type: "LLM",
        metadata: { name: "Summarize Found" },
        outcomes: { success: "end" },
        inputs: [{ id: "summarize_node_then_end_1", name: "prompt", type: "string", value: "Summarize." }],
      },
      returnNode("return_not_found_node", "RETURN_NOT_FOUND"),
    ]);
    expect(validate(wf)).toEqual(CLEAN);
  });
});

describe("WRONG: BO_FUNCTION with non-empty outputSpecification", () => {
  it('is fixed to the CORRECT "{}"', () => {
    const p = pair("BO_FUNCTION with non-empty");
    const wf = inventory();
    nodeByCode(wf, "LOOKUP_ON_HAND_BALANCE").outputSpecification = p.wrongJson.outputSpecification as string;
    const fixed = fix(wf);
    expect(nodeByCode(fixed, "LOOKUP_ON_HAND_BALANCE").outputSpecification).toBe(p.correctJson.outputSpecification);
    expect(fixed).toEqual(inventory());
  });
});

describe("WRONG: Accessing Code node output without .result (prompt only)", () => {
  it("Golden Example 2 follows the CORRECT form, and the fixer and validator keep it", () => {
    const p = pair("Accessing Code node output");
    const expected = (p.correctJson.value as string).replace("MY_CODE_NODE", "CHECK_APPROVAL");
    const wf = golden2();
    expect(nodeByCode(wf, "APPROVAL_DECISION").inputs![0].value).toBe(expected);
    expect(nodeByCode(fix(wf), "APPROVAL_DECISION").inputs![0].value).toBe(expected);
    expect(validate(wf)).toEqual(CLEAN);
  });
});

describe("WRONG: Using CONDITION with named outcome keys", () => {
  const p = pair("Using CONDITION with named outcome keys");
  const broken = () => {
    const wf = inventory();
    const condition = nodeByCode(wf, "STOCK_LEVEL_CHECK");
    const [firstKey, secondKey] = Object.keys(p.wrongJson.outcomes as object); // FOUND, NOT_FOUND
    condition.outcomes = { [firstKey]: condition.outcomes!.true, [secondKey]: condition.outcomes!.false };
    return wf;
  };

  it("is rejected by the validator", () => {
    expect(validate(broken()).errors).toEqual([
      expect.stringContaining(
        'Condition node "STOCK_LEVEL_CHECK" has outcomes [FOUND, NOT_FOUND] (must be exactly "true" and "false")',
      ),
    ]);
  });

  it("is fixed to true/false, mapped in order", () => {
    const fixed = fix(broken());
    expect(Object.keys(nodeByCode(fixed, "STOCK_LEVEL_CHECK").outcomes!)).toEqual(
      Object.keys(p.correctJson.outcomes as object),
    );
    expect(fixed).toEqual(inventory());
    expect(validate(fixed)).toEqual(CLEAN);
  });
});

describe("WRONG: Using SWITCH for a simple null/boolean check", () => {
  const p = pair("Using SWITCH for a simple");
  const withCheck = (snippet: Record<string, unknown>) => {
    const wf = inventory();
    const node = nodeByCode(wf, "STOCK_LEVEL_CHECK"); // keeps its true/false outcomes
    const input = (snippet.inputs as WorkflowInput[])[0];
    node.type = snippet.type as string;
    node.inputs = [{ id: node.inputs![0].id, name: input.name, type: "string", value: input.value }];
    return wf;
  };

  it("draws a validator warning when the SWITCH routes on true/false", () => {
    expect(validate(withCheck(p.wrongJson))).toEqual({
      valid: true,
      errors: [],
      warnings: ['Switch node "STOCK_LEVEL_CHECK" has "true"/"false" outcomes — consider using CONDITION type instead'],
    });
  });

  it("accepts the CORRECT CONDITION form", () => {
    expect(validate(withCheck(p.correctJson))).toEqual(CLEAN);
  });
});

describe('WRONG: Using CONDITION input name "caseExpression"', () => {
  const p = pair("Using CONDITION input name");
  const broken = () => {
    const wf = inventory();
    nodeByCode(wf, "STOCK_LEVEL_CHECK").inputs![0].name = (p.wrongJson.inputs as WorkflowInput[])[0].name;
    return wf;
  };

  it("is rejected by the validator", () => {
    expect(validate(broken()).errors).toEqual([
      expect.stringContaining('Condition node "STOCK_LEVEL_CHECK" uses input name "caseExpression" (should be "condition")'),
    ]);
  });

  it("is fixed to the CORRECT input name", () => {
    const fixed = fix(broken());
    expect(nodeByCode(fixed, "STOCK_LEVEL_CHECK").inputs![0].name).toBe(
      (p.correctJson.inputs as WorkflowInput[])[0].name,
    );
    expect(fixed).toEqual(inventory());
  });
});

describe('WRONG: Using type "FOR_LOOP" with flat loop/success outcomes', () => {
  const p = pair('Using type "FOR_LOOP"');
  // LOOP_REAL_EXPORT.json flattened into the WRONG shape: the body node moves to the top level
  // and loops back to the FOR_LOOP node, which has "loop"/"success" outcomes and a "list" input.
  const broken = () => {
    const wf = loadTestImport("LOOP_REAL_EXPORT.json");
    const loop = nodeByCode(wf, "LOOP_THROUGH_ITEMS");
    const body = loop.metadata!.dataPipeline!.pipelineNodes.find((n) => n.code === "DESCRIBE_ITEM")!;
    delete loop.metadata!.dataPipeline;
    loop.type = p.wrongJson.type as string;
    loop.inputs![0].name = (p.wrongJson.inputs as WorkflowInput[])[0].name;
    loop.outcomes = { loop: body.id, success: loop.outcomes!.success };
    body.outcomes = { success: loop.id };
    nodesOf(wf).push(body);
    return wf;
  };

  it("is rejected by the validator, before and after the fixer", () => {
    const expected = [
      'Node "LOOP_THROUGH_ITEMS" uses type "FOR_LOOP" which is invalid — use "LOOP" (container node with nested sub-pipeline)',
    ];
    expect(validate(broken()).errors).toEqual(expected);
    expect(validate(fix(broken())).errors).toEqual(expected);
  });

  it("the real LOOP export matches the CORRECT container shape", () => {
    const loop = nodeByCode(loadTestImport("LOOP_REAL_EXPORT.json"), "LOOP_THROUGH_ITEMS");
    expect(loop.type).toBe(p.correctJson.type);
    expect(loop.inputs![0].name).toBe((p.correctJson.inputs as WorkflowInput[])[0].name);
    expect(Object.keys(loop.outcomes!)).toEqual(Object.keys(p.correctJson.outcomes as object));
    expect(loop.metadata!.loopType).toBe((p.correctJson.metadata as { loopType: string }).loopType);
    expect(loop.metadata!.dataPipeline!.rootNode).toBe(`start_${loop.id}`);
  });
});
