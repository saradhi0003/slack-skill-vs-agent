import { describe, expect, it } from "vitest";
import { allowDemoRequest, handleChatBody, resetDemoLimitForTests } from "../src/demo/handler";
import { normalizeMessage } from "../src/text";
import { freshCrm } from "./helpers";

describe("demo handler", () => {
  it("rejects an empty message", async () => {
    freshCrm();
    const result = await handleChatBody({ message: "   " });
    expect(result.status).toBe(400);
  });

  it("routes a typed demo message", async () => {
    freshCrm();
    const result = await handleChatBody({ message: "Show the pipeline" });
    expect(result.status).toBe(200);
    expect(result.payload).toMatchObject({ decision: { path: "skill", skill: "pipeline" } });
  });

  it("keeps the demo on the stub agent even if a live key is configured", async () => {
    freshCrm();
    process.env.STUB_MODE = "false";
    process.env.ANTHROPIC_API_KEY = "test-key-not-used";
    const result = await handleChatBody({
      message: "Compare Brightwell Logistics and Northstar Freight and recommend who to call first",
    });
    expect(result.status).toBe(200);
    expect(result.payload).toMatchObject({ mode: "stub", decision: { path: "agent" } });
    delete process.env.ANTHROPIC_API_KEY;
    process.env.STUB_MODE = "true";
  });

  it("caps demo traffic without trusting a client address header", () => {
    resetDemoLimitForTests();
    for (let i = 0; i < 60; i += 1) {
      expect(allowDemoRequest()).toBe(true);
    }
    expect(allowDemoRequest()).toBe(false);
    resetDemoLimitForTests();
  });

  it("strips Slack mentions and caps length", () => {
    expect(normalizeMessage("<@U123> pipeline")).toBe("pipeline");
    expect(normalizeMessage("x".repeat(800)).length).toBe(500);
  });
});
