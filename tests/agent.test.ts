import { beforeEach, describe, expect, it } from "vitest";
import { runStubAgent } from "../src/agent/stub-agent.js";
import { classifyRequest } from "../src/router/classify.js";
import { executeTool } from "../src/agent/tools.js";
import { freshCrm } from "./helpers.js";

describe("stub agent", () => {
  beforeEach(() => {
    freshCrm();
  });

  it("uses several tools for a comparison", () => {
    const crm = freshCrm();
    const text = "Compare Brightwell Logistics and Northstar Freight and recommend who to call first";
    const decision = classifyRequest(crm, text);
    const run = runStubAgent(crm, text, decision);
    expect(run.toolCalls.length).toBeGreaterThanOrEqual(2);
    expect(run.toolCalls.map((call) => call.name)).toContain("compare_accounts");
    expect(run.reply).toMatch(/Call/);
  });

  it("drafts a follow-up without sending it", () => {
    const crm = freshCrm();
    const drafted = executeTool(crm, "draft_followup", {
      accountName: "Meridian Health Partners",
      purpose: "restart renewal",
    });
    expect(drafted.result).toMatchObject({ sent: false });
    expect(String((drafted.result as { draft: string }).draft)).toContain("owen.patel@meridianhp.example.test");
  });
});
