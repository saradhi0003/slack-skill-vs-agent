import type { CrmStore } from "../db/crm";
import type { SkillName } from "../types";
import { runAccountBriefSkill } from "./account-brief";
import { runAccountSummarySkill } from "./account-summary";
import { runHelpSkill } from "./help";
import { runPipelineSkill } from "./pipeline";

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
