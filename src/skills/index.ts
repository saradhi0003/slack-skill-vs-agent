import type { CrmStore } from "../db/crm.js";
import type { SkillName } from "../types.js";
import { runAccountBriefSkill } from "./account-brief.js";
import { runAccountSummarySkill } from "./account-summary.js";
import { runHelpSkill } from "./help.js";
import { runPipelineSkill } from "./pipeline.js";

export function runSkill(crm: CrmStore, skill: SkillName, text: string): string {
  switch (skill) {
    case "help":
      return runHelpSkill();
    case "account_summary":
      return runAccountSummarySkill(crm, text);
    case "pipeline":
      return runPipelineSkill(crm, text);
    case "account_brief":
      return runAccountBriefSkill(crm, text);
  }
}
