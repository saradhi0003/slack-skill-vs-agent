import type { CrmStore } from "../db/crm.js";
import { runAccountSummarySkill } from "./account-summary.js";
import { runPipelineSkill } from "./pipeline.js";

export function runAccountBriefSkill(crm: CrmStore, text: string): string {
  return [
    runAccountSummarySkill(crm, text),
    "",
    "—",
    "",
    runPipelineSkill(crm, text),
  ].join("\n");
}
