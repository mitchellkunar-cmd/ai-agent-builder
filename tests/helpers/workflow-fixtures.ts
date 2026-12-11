import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { validateWorkflowJson, type ValidationResult } from "../../src/lib/validate-workflow";
import { fixWorkflowJson } from "../../src/lib/fix-workflow";

// Loose but typed view of the AI Agent Studio workflow export format, enough for the tests to
// read and mutate fixtures without `any`.
export interface WorkflowInput {
  id?: string;
  name: string;
  type?: string;
  value?: unknown;
}

export interface WorkflowNode {
  id: string;
  type: string;
  code?: string;
  label?: string;
  inputs?: WorkflowInput[];
  outcomes?: Record<string, string>;
  convergenceTargetId?: string;
  outputSpecification?: string;
  metadata?: {
    name?: string;
    description?: string;
    sourceCode?: string;
    returnType?: string;
    businessObjectCode?: string;
    loopType?: string;
    type?: string;
    dataPipeline?: { pipelineNodes: WorkflowNode[]; rootNode?: string };
    [key: string]: unknown;
  };
}

export interface Workflow {
  Specification: {
    dataPipeline: { pipelineNodes: WorkflowNode[]; [key: string]: unknown };
    humanApprovalFlag?: boolean;
    [key: string]: unknown;
  };
  dependencies: { boFunctionNodes: { ObjectCode: string; [key: string]: unknown }[]; [key: string]: unknown };
  [key: string]: unknown;
}

const TEST_IMPORTS_DIR = fileURLToPath(new URL("../../test-imports/", import.meta.url));

/** Raw text of a file in test-imports/ (exactly what a user would paste or import). */
export function readTestImport(fileName: string): string {
  return readFileSync(TEST_IMPORTS_DIR + fileName, "utf8");
}

/** A fresh, independently mutable copy of a test-imports/ workflow. */
export function loadTestImport(fileName: string): Workflow {
  return JSON.parse(readTestImport(fileName)) as Workflow;
}

/** The first ```json block in a knowledge-base string, parsed. */
export function firstJsonBlock(knowledgeText: string): unknown {
  const match = knowledgeText.match(/```json\n([\s\S]*?)```/);
  if (!match) throw new Error("No ```json block found");
  return JSON.parse(match[1]);
}

/**
 * The golden examples in src/lib/knowledge/ show only the dataPipeline fragment. Put that
 * fragment into the envelope of the real AI Agent Studio export (LOOP_REAL_EXPORT.json), the
 * way the app's import rule 1 says a workflow must be built. The fragments omit the BO
 * dependency definitions, so a minimal dependency is added for each BO node's ObjectCode.
 */
export function wrapGoldenExample(knowledgeText: string): Workflow {
  const fragment = firstJsonBlock(knowledgeText) as { pipelineNodes: WorkflowNode[] };
  const wf = loadTestImport("LOOP_REAL_EXPORT.json");
  wf.Specification.dataPipeline.pipelineNodes = fragment.pipelineNodes;
  wf.Specification.humanApprovalFlag = fragment.pipelineNodes.some((n) => n.type === "HUMAN");
  wf.dependencies.boFunctionNodes = fragment.pipelineNodes
    .filter((n) => n.type === "BO_FUNCTION")
    .map((n) => ({ ObjectCode: String(n.metadata?.businessObjectCode) }));
  return wf;
}

export function nodesOf(wf: Workflow): WorkflowNode[] {
  return wf.Specification.dataPipeline.pipelineNodes;
}

/** Find a top-level node by its code. Throws, so a changed fixture fails loudly. */
export function nodeByCode(wf: Workflow, code: string): WorkflowNode {
  const found = nodesOf(wf).find((n) => n.code === code);
  if (!found) throw new Error(`Fixture has no node with code ${code}`);
  return found;
}

export function removeNode(wf: Workflow, id: string): void {
  const nodes = nodesOf(wf);
  const index = nodes.findIndex((n) => n.id === id);
  if (index === -1) throw new Error(`Fixture has no node with id ${id}`);
  nodes.splice(index, 1);
}

export function validate(wf: unknown): ValidationResult {
  return validateWorkflowJson(JSON.stringify(wf));
}

export function fix(wf: unknown): Workflow {
  return JSON.parse(fixWorkflowJson(JSON.stringify(wf))) as Workflow;
}

export interface NegativeExample {
  title: string;
  wrong: string;
  correct: string;
}

/** Split NEGATIVE_EXAMPLES into its "### WRONG: ..." sections: title, WRONG snippet, CORRECT snippet. */
export function parseNegativeExamples(text: string): NegativeExample[] {
  return text
    .split("### WRONG: ")
    .slice(1)
    .map((section) => {
      const title = section.slice(0, section.indexOf("\n")).trim();
      const blocks = [...section.matchAll(/```\n([\s\S]*?)\n```/g)].map((m) => m[1].trim());
      return { title, wrong: blocks[0], correct: blocks[1] };
    });
}

/**
 * Parse a WRONG/CORRECT snippet as JSON. The snippets are fragments such as
 * `"outcomes": {...}` with `[...]` / `{...}` / `, ...` placeholders, so the placeholders are
 * emptied and bare key/value fragments are wrapped in braces. Returns null for snippets that
 * are not JSON (for example raw JavaScript).
 */
export function snippetJson(snippet: string): Record<string, unknown> | null {
  let text = snippet
    .trim()
    .replace(/\[\.\.\.[^\]]*\]/g, "[]")
    .replace(/\{\.\.\.\}/g, "{}")
    .replace(/,\s*\.\.\.(?=\s*[}\]])/g, "");
  if (!text.startsWith("{")) text = `{${text}}`;
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return null;
  }
}
