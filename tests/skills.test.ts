import { beforeEach, describe, expect, it } from "vitest";
import { runAccountSummarySkill } from "../src/skills/account-summary.js";
import { runPipelineSkill } from "../src/skills/pipeline.js";
import { runAccountBriefSkill } from "../src/skills/account-brief.js";
import { freshCrm } from "./helpers.js";

describe("skill recipes", () => {
  beforeEach(() => {
    freshCrm();
  });

  it("formats an account summary from SQLite", () => {
    const crm = freshCrm();
    const reply = runAccountSummarySkill(crm, "Account summary for Brightwell Logistics");
    expect(reply).toContain("Brightwell Logistics");
    expect(reply).toContain("Dana Cho");
    expect(reply).toContain("dana.cho@brightwell.example.test");
    expect(reply).toContain("Warehouse telemetry expansion");
  });

  it("groups the open pipeline by stage", () => {
    const crm = freshCrm();
    const reply = runPipelineSkill(crm, "Show the pipeline");
    expect(reply).toContain("Discovery");
    expect(reply).toContain("Proposal");
    expect(reply).toContain("Negotiation");
    expect(reply).not.toContain("Newsroom seats");
  });

  it("filters pipeline to one account", () => {
    const crm = freshCrm();
    const reply = runPipelineSkill(crm, "pipeline for Meridian Health Partners");
    expect(reply).toContain("Meridian Health Partners");
    expect(reply).toContain("Clinic analytics pilot");
    expect(reply).not.toContain("Brightwell Logistics");
  });

  it("builds a brief from both recipes", () => {
    const crm = freshCrm();
    const reply = runAccountBriefSkill(crm, "account brief for Cedar & Oak Retail");
    expect(reply).toContain("Account summary · Cedar & Oak Retail");
    expect(reply).toContain("Pipeline · Cedar & Oak Retail");
  });

  it("lists known accounts when the name does not match", () => {
    const crm = freshCrm();
    const reply = runAccountSummarySkill(crm, "Account summary for Not A Real Co");
    expect(reply).toMatch(/could not match/i);
    expect(reply).toContain("Brightwell Logistics");
  });
});
