import type { CrmStore } from "../db/crm";
import { runAccountSummarySkill } from "./account-summary";
import { runPipelineSkill } from "./pipeline";

export function runAccountBriefSkill(crm: CrmStore, text: string): string {
  return [
    runAccountSummarySkill(crm, text),
    "",
    "—",
    "",
    runPipelineSkill(crm, text),
  ].join("\n");
}
