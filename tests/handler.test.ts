import { describe, expect, it } from "vitest";
import { handleChatBody } from "../src/demo/handler.js";
import { normalizeMessage } from "../src/text.js";
import { freshCrm } from "./helpers.js";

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

  it("strips Slack mentions and caps length", () => {
    expect(normalizeMessage("<@U123> pipeline")).toBe("pipeline");
    expect(normalizeMessage("x".repeat(800)).length).toBe(500);
  });
});
