import type { CrmStore } from "../db/crm.js";
import { formatUsd } from "../money.js";
import type { RouteDecision, ToolCall } from "../types.js";
import { executeTool } from "./tools.js";

export interface AgentRun {
  reply: string;
  toolCalls: ToolCall[];
  inputTokens: number;
  outputTokens: number;
}

function accountNames(crm: CrmStore, text: string): string[] {
  return crm.findAccountsInText(text).map((account) => account.name);
}

export function runStubAgent(crm: CrmStore, text: string, decision: RouteDecision): AgentRun {
  const toolCalls: ToolCall[] = [];
  const names = accountNames(crm, text);
  const sections: string[] = [
    "*Agent path* · stub mode (no model call)",
    `Why this escalated: ${decision.reason}`,
    "",
  ];

  const run = (name: string, input: Record<string, unknown>) => {
    const executed = executeTool(crm, name, input);
    toolCalls.push(executed.call);
    return executed.result as Record<string, unknown>;
  };

  if (decision.signals.includes("comparison") || names.length >= 2) {
    const left = names[0] ?? crm.listAccounts()[0]?.name;
    const right = names[1] ?? crm.listAccounts()[1]?.name;
    if (left && right) {
      const compared = run("compare_accounts", { left, right });
      const leftAcc = compared.left as { name: string; health: string; arrUsd: number; renewalDate: string; openPipelineUsd: number };
      const rightAcc = compared.right as { name: string; health: string; arrUsd: number; renewalDate: string; openPipelineUsd: number };
      run("lookup_account", { name: left });
      run("lookup_account", { name: right });
      const leftScore = (leftAcc.health === "at_risk" ? 3 : leftAcc.health === "watch" ? 2 : 1) + leftAcc.openPipelineUsd / 100000;
      const rightScore = (rightAcc.health === "at_risk" ? 3 : rightAcc.health === "watch" ? 2 : 1) + rightAcc.openPipelineUsd / 100000;
      const first = leftScore >= rightScore ? leftAcc : rightAcc;
      sections.push(
        `*Comparison*`,
        `• ${leftAcc.name}: ${leftAcc.health.replace("_", " ")}, ARR ${formatUsd(leftAcc.arrUsd)}, renewal ${leftAcc.renewalDate}, open pipeline ${formatUsd(leftAcc.openPipelineUsd)}`,
        `• ${rightAcc.name}: ${rightAcc.health.replace("_", " ")}, ARR ${formatUsd(rightAcc.arrUsd)}, renewal ${rightAcc.renewalDate}, open pipeline ${formatUsd(rightAcc.openPipelineUsd)}`,
        "",
        `Call *${first.name}* first. Health and open pipeline put it ahead of the other account.`,
      );
    }
  }

  if (decision.signals.includes("risk_analysis") || /\bstalled|at risk|riskiest\b/i.test(text)) {
    const stalled = run("list_stalled_deals", {}) as { deals: Array<{ name: string; amountUsd: number; accountId: string; nextStep: string; closeDate: string }> };
    const ranked = stalled.deals ?? [];
    sections.push("", "*Stalled deals*");
    for (const deal of ranked) {
      const account = crm.listAccounts().find((item) => item.id === deal.accountId);
      sections.push(`• ${deal.name} (${account?.name ?? deal.accountId}) — ${formatUsd(deal.amountUsd)}, close ${deal.closeDate}. ${deal.nextStep}`);
    }
    const top = ranked[0];
    if (top && (decision.signals.includes("drafting") || /\bdraft|follow/i.test(text))) {
      const account = crm.listAccounts().find((item) => item.id === top.accountId);
      if (account) {
        const drafted = run("draft_followup", { accountName: account.name, purpose: `restart ${top.name}` }) as { draft: string };
        sections.push("", "*Draft follow-up (not sent)*", "```", drafted.draft, "```");
      }
    }
  }

  if (decision.signals.includes("investigation")) {
    const lost = crm.dealsFor().filter((deal) => deal.stage === "Closed Lost");
    run("list_pipeline", {});
    sections.push("", "*Closed-lost review*");
    if (!lost.length) {
      sections.push("No closed-lost deals in the synthetic CRM.");
    } else {
      for (const deal of lost) {
        const account = crm.listAccounts().find((item) => item.id === deal.accountId);
        sections.push(`• ${deal.name} (${account?.name}) — ${formatUsd(deal.amountUsd)} on ${deal.closeDate}. ${deal.nextStep}`);
      }
    }
  }

  const alreadyCompared = toolCalls.some((call) => call.name === "compare_accounts");
  if (
    !alreadyCompared
    && (decision.signals.includes("planning") || decision.signals.includes("recommendation") || decision.signals.includes("open_ended"))
  ) {
    if (!toolCalls.some((call) => call.name === "list_stalled_deals")) {
      run("list_stalled_deals", {});
    }
    run("list_pipeline", names[0] ? { accountName: names[0] } : {});
    const stalled = crm.stalledDeals();
    const focus = stalled[0];
    const focusAccount = focus ? crm.listAccounts().find((item) => item.id === focus.accountId) : undefined;
    sections.push(
      "",
      "*Suggested focus*",
      focus && focusAccount
        ? `Start with ${focusAccount.name}. ${focus.name} is stalled at ${formatUsd(focus.amountUsd)}. Next step: ${focus.nextStep}`
        : "No stalled deals. Work the nearest close dates in Negotiation.",
    );
    if (focusAccount && (decision.signals.includes("drafting") || decision.signals.includes("planning"))) {
      const drafted = run("draft_followup", { accountName: focusAccount.name, purpose: "QBR prep" }) as { draft: string };
      if (!sections.includes("*Draft follow-up (not sent)*")) {
        sections.push("", "*Draft follow-up (not sent)*", "```", drafted.draft, "```");
      }
    }
  }

  if (decision.signals.includes("drafting") && !toolCalls.some((call) => call.name === "draft_followup")) {
    const stalledTop = crm.stalledDeals()[0];
    const stalledAccount = stalledTop
      ? crm.listAccounts().find((item) => item.id === stalledTop.accountId)?.name
      : undefined;
    const target = names[0] ?? stalledAccount;
    if (target) {
      run("lookup_account", { name: target });
      const drafted = run("draft_followup", { accountName: target, purpose: "follow up" }) as { draft: string };
      sections.push("", `*Draft for ${target} (not sent)*`, "```", drafted.draft, "```");
    }
  }

  if (toolCalls.length === 0) {
    run("list_pipeline", {});
    sections.push("I pulled the open pipeline because the request needed a starting set of records.");
  }

  sections.push("", `Tools used: ${toolCalls.map((call) => call.name).join(", ")}`);

  const reply = sections.join("\n");
  return {
    reply,
    toolCalls,
    inputTokens: 900 + toolCalls.length * 220,
    outputTokens: Math.max(180, Math.round(reply.length / 4)),
  };
}
