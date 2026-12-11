import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildSystemPrompt, detectsAgenticAppIntent } from "../src/lib/system-prompt";
import { AGENTIC_APPS_CONTRACTS } from "../src/lib/knowledge/agentic-apps/contracts";
import { AGENTIC_APPS_OVERVIEW } from "../src/lib/knowledge/agentic-apps/overview";

describe("detectsAgenticAppIntent", () => {
  it.each([
    "Build an agentic app for supplier onboarding",
    "Make this work in Agentic Applications",
    "It should route on the Message Hint",
    "Handle all MessageHints",
    "Return the findings in an <oraInsight> block",
    "Implement InitDisplay and FillParameters",
    "Add a section to the Sourcing Command Center",
    "surface it in the procurement command center",
    "Show the totals as a widget",
    "Turn on Expose to Agentic Apps",
    "Set AiAppsCompatibleFlag",
    "ASK ORACLE should answer follow-ups",
    "an agenticapp backend",
  ])("detects agentic-app intent in %j", (message) => {
    expect(detectsAgenticAppIntent(message)).toBe(true);
  });

  it.each([
    "Build a PO status checker that emails the buyer",
    "Use an agentic approach to three-way match",
    "Review each loan application and route it for approval",
    "Loop through the PO lines and validate each one",
  ])("does not flag a standalone workflow request: %j", (message) => {
    expect(detectsAgenticAppIntent(message)).toBe(false);
  });

  it("returns false for an empty or missing message", () => {
    expect(detectsAgenticAppIntent(undefined)).toBe(false);
    expect(detectsAgenticAppIntent("")).toBe(false);
  });

  it("gives the same answer on repeated calls (the trigger regex keeps no state)", () => {
    const message = "Build an agentic app";
    expect([1, 2, 3].map(() => detectsAgenticAppIntent(message))).toEqual([true, true, true]);
  });
});

describe("buildSystemPrompt", () => {
  // Point every Redis variable at nothing, so the learned-rules lookup fails fast and offline.
  beforeEach(() => {
    for (const name of ["REDIS_URL", "KV_URL", "UPSTASH_REDIS_URL", "REDIS_TLS_URL"]) vi.stubEnv(name, "");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("adds the agentic-apps contracts only when the message asks for an agentic app", async () => {
    const standalone = await buildSystemPrompt("Build a PO status checker that emails the buyer");
    const agentic = await buildSystemPrompt("Build an agentic app section for the Sourcing Command Center");

    expect(standalone).toContain(AGENTIC_APPS_OVERVIEW);
    expect(standalone).not.toContain(AGENTIC_APPS_CONTRACTS);
    expect(agentic).toContain(AGENTIC_APPS_CONTRACTS);
    // The contracts block is the only difference between the two prompts.
    expect(agentic.replace(`\n${AGENTIC_APPS_CONTRACTS}\n`, "")).toBe(standalone);
  });

  it("builds the standalone prompt when there is no user message", async () => {
    expect(await buildSystemPrompt()).toBe(await buildSystemPrompt("Build a PO status checker"));
  });
});
