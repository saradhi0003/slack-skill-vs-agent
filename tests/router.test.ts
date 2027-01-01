import { beforeEach, describe, expect, it } from "vitest";
import { classifyRequest } from "../src/router/classify.js";
import { handleMessage } from "../src/router/handle.js";
import { freshCrm } from "./helpers.js";

describe("routing rules", () => {
  beforeEach(() => {
    freshCrm();
  });

  it("keeps account summary on the skill path", () => {
    const crm = freshCrm();
    const decision = classifyRequest(crm, "Account summary for Brightwell Logistics");
    expect(decision.path).toBe("skill");
    expect(decision.skill).toBe("account_summary");
    expect(decision.reason).toMatch(/single lookup/i);
    expect(decision.estimatedCostUsd).toBe(0);
  });

  it("keeps pipeline lookup on the skill path", () => {
    const crm = freshCrm();
    const decision = classifyRequest(crm, "Show the pipeline");
    expect(decision.path).toBe("skill");
    expect(decision.skill).toBe("pipeline");
  });

  it("keeps a filtered pipeline on the skill path", () => {
    const crm = freshCrm();
    const decision = classifyRequest(crm, "pipeline for Meridian Health Partners");
    expect(decision.path).toBe("skill");
    expect(decision.skill).toBe("pipeline");
  });

  it("keeps a combined account brief as a skill", () => {
    const crm = freshCrm();
    const decision = classifyRequest(crm, "account brief for Cedar & Oak Retail");
    expect(decision.path).toBe("skill");
    expect(decision.skill).toBe("account_brief");
    expect(decision.reason).toMatch(/fixed recipe/i);
  });

  it("treats summary plus pipeline as the brief skill", () => {
    const crm = freshCrm();
    const decision = classifyRequest(crm, "account summary and pipeline for Brightwell Logistics");
    expect(decision.path).toBe("skill");
    expect(decision.skill).toBe("account_brief");
  });

  it("routes greetings and help to the help skill", () => {
    const crm = freshCrm();
    expect(classifyRequest(crm, "hello").skill).toBe("help");
    expect(classifyRequest(crm, "help").path).toBe("skill");
  });

  it("does not treat 'help me prepare' as the help skill", () => {
    const crm = freshCrm();
    const decision = classifyRequest(crm, "Help me prepare for tomorrow's QBR");
    expect(decision.path).toBe("agent");
    expect(decision.signals).toContain("planning");
  });

  it("escalates comparisons to the agent path", () => {
    const crm = freshCrm();
    const decision = classifyRequest(
      crm,
      "Compare Brightwell Logistics and Northstar Freight and recommend who to call first",
    );
    expect(decision.path).toBe("agent");
    expect(decision.signals).toEqual(expect.arrayContaining(["comparison", "recommendation"]));
    expect(decision.estimatedCostUsd).toBeGreaterThan(0);
  });

  it("escalates stalled-deal review plus drafting", () => {
    const crm = freshCrm();
    const decision = classifyRequest(crm, "Which deals are stalled, and draft a follow-up for the riskiest one");
    expect(decision.path).toBe("agent");
    expect(decision.signals).toEqual(expect.arrayContaining(["risk_analysis", "drafting"]));
  });

  it("escalates investigation requests", () => {
    const crm = freshCrm();
    const decision = classifyRequest(crm, "Why did we lose the Northstar Freight deal?");
    expect(decision.path).toBe("agent");
    expect(decision.signals).toContain("investigation");
  });

  it("escalates multi-step sequencing", () => {
    const crm = freshCrm();
    const decision = classifyRequest(crm, "Look up Brightwell Logistics and then draft a follow-up");
    expect(decision.path).toBe("agent");
  });

  it("escalates a request that names two accounts", () => {
    const crm = freshCrm();
    const decision = classifyRequest(crm, "Cedar & Oak Retail and Pinnacle Foods");
    expect(decision.path).toBe("agent");
    expect(decision.signals).toContain("multi_account");
  });

  it("treats a short named-account lookup as a skill", () => {
    const crm = freshCrm();
    const decision = classifyRequest(crm, "Brightwell Logistics");
    expect(decision.path).toBe("skill");
    expect(decision.skill).toBe("account_summary");
  });

  it("escalates open-ended work", () => {
    const crm = freshCrm();
    const decision = classifyRequest(crm, "What should I do before Friday?");
    expect(decision.path).toBe("agent");
  });

  it("logs the path, reason, and cost for a skill", async () => {
    const result = await handleMessage("Account summary for Brightwell Logistics");
    expect(result.decision.path).toBe("skill");
    expect(result.cost.estimatedCostUsd).toBe(0);
    expect(result.toolCalls).toHaveLength(0);
    expect(result.reply).toMatch(/Brightwell Logistics/);
    expect(result.logLine).toMatch(/route_decision/);
    expect(result.logLine).toMatch(/account_summary/);
  });

  it("logs a higher cost when the agent path runs", async () => {
    const skill = await handleMessage("Show the pipeline");
    const agent = await handleMessage("Compare Brightwell Logistics and Northstar Freight and recommend who to call first");
    expect(agent.decision.path).toBe("agent");
    expect(agent.toolCalls.length).toBeGreaterThanOrEqual(2);
    expect(agent.cost.estimatedCostUsd).toBeGreaterThan(skill.cost.estimatedCostUsd);
    expect(agent.mode).toBe("stub");
    expect(agent.reply).toMatch(/Agent path/);
  });
});
