import type { CrmStore } from "../db/crm.js";
import { formatUsd } from "../money.js";
import { resolveAccount } from "./account-summary.js";

const STAGE_ORDER = ["Discovery", "Proposal", "Negotiation"] as const;

export function runPipelineSkill(crm: CrmStore, text: string): string {
  const account = resolveAccount(crm, text);
  const deals = crm.openDeals(account?.id);
  const title = account ? `Pipeline · ${account.name}` : "Pipeline · all accounts";
  const total = deals.reduce((sum, deal) => sum + deal.amountUsd, 0);

  const sections = STAGE_ORDER.map((stage) => {
    const rows = deals.filter((deal) => deal.stage === stage);
    if (!rows.length) return `*${stage}*\n• none`;
    const lines = rows.map((deal) => {
      const accountName = crm.listAccounts().find((item) => item.id === deal.accountId)?.name ?? deal.accountId;
      const stalled = deal.stalled ? " · stalled" : "";
      return `• ${deal.name} (${accountName}) — ${formatUsd(deal.amountUsd)}, close ${deal.closeDate}${stalled}`;
    });
    return `*${stage}*\n${lines.join("\n")}`;
  });

  return [
    `*${title}*`,
    `${deals.length} open deals · ${formatUsd(total)}`,
    "",
    ...sections,
  ].join("\n");
}
