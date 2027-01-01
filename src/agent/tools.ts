import type { CrmStore } from "../db/crm.js";
import { formatUsd } from "../money.js";
import type { ToolCall } from "../types.js";

export const AGENT_TOOLS = [
  {
    name: "lookup_account",
    description: "Fetch one synthetic CRM account, its contacts, and open deals.",
    input_schema: {
      type: "object",
      properties: { name: { type: "string" } },
      required: ["name"],
    },
  },
  {
    name: "list_pipeline",
    description: "List open deals, optionally filtered to one account.",
    input_schema: {
      type: "object",
      properties: { accountName: { type: "string" } },
    },
  },
  {
    name: "list_stalled_deals",
    description: "List stalled open deals ranked by amount.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "compare_accounts",
    description: "Compare two accounts on health, ARR, renewal, and open pipeline.",
    input_schema: {
      type: "object",
      properties: {
        left: { type: "string" },
        right: { type: "string" },
      },
      required: ["left", "right"],
    },
  },
  {
    name: "draft_followup",
    description: "Draft a follow-up note for an account. Does not send email.",
    input_schema: {
      type: "object",
      properties: {
        accountName: { type: "string" },
        purpose: { type: "string" },
      },
      required: ["accountName"],
    },
  },
] as const;

export function executeTool(
  crm: CrmStore,
  name: string,
  input: Record<string, unknown>,
): { result: unknown; call: ToolCall } {
  switch (name) {
    case "lookup_account": {
      const accountName = String(input.name ?? "");
      const account = crm.getAccountByName(accountName) ?? crm.findAccountsInText(accountName)[0];
      if (!account) {
        const result = { error: `No account named ${accountName}` };
        return { result, call: { name, input, outputSummary: result.error } };
      }
      const result = {
        account,
        contacts: crm.contactsFor(account.id),
        openDeals: crm.openDeals(account.id),
      };
      return {
        result,
        call: { name, input, outputSummary: `${account.name} · ${account.health} · ${result.openDeals.length} open deals` },
      };
    }
    case "list_pipeline": {
      const accountName = input.accountName ? String(input.accountName) : undefined;
      const account = accountName
        ? crm.getAccountByName(accountName) ?? crm.findAccountsInText(accountName)[0]
        : undefined;
      const deals = crm.openDeals(account?.id);
      return {
        result: { deals },
        call: { name, input, outputSummary: `${deals.length} open deals` },
      };
    }
    case "list_stalled_deals": {
      const deals = crm.stalledDeals();
      return {
        result: { deals },
        call: { name, input, outputSummary: `${deals.length} stalled deals` },
      };
    }
    case "compare_accounts": {
      const left = crm.getAccountByName(String(input.left ?? "")) ?? crm.findAccountsInText(String(input.left ?? ""))[0];
      const right = crm.getAccountByName(String(input.right ?? "")) ?? crm.findAccountsInText(String(input.right ?? ""))[0];
      if (!left || !right) {
        const result = { error: "Both accounts must exist in the synthetic CRM." };
        return { result, call: { name, input, outputSummary: result.error } };
      }
      const leftOpen = crm.openDeals(left.id);
      const rightOpen = crm.openDeals(right.id);
      const result = {
        left: { ...left, openPipelineUsd: leftOpen.reduce((sum, deal) => sum + deal.amountUsd, 0) },
        right: { ...right, openPipelineUsd: rightOpen.reduce((sum, deal) => sum + deal.amountUsd, 0) },
      };
      return {
        result,
        call: {
          name,
          input,
          outputSummary: `${left.name} vs ${right.name}`,
        },
      };
    }
    case "draft_followup": {
      const accountName = String(input.accountName ?? "");
      const account = crm.getAccountByName(accountName) ?? crm.findAccountsInText(accountName)[0];
      if (!account) {
        const result = { error: `No account named ${accountName}` };
        return { result, call: { name, input, outputSummary: result.error } };
      }
      const contact = crm.contactsFor(account.id)[0];
      const open = crm.openDeals(account.id)[0];
      const purpose = String(input.purpose ?? "follow up on the open work");
      const draft = [
        `To: ${contact?.email ?? "team@example.test"}`,
        `Subject: ${account.name} — ${purpose}`,
        "",
        `Hi ${contact?.name.split(" ")[0] ?? "there"},`,
        "",
        `Checking in on ${account.name}. ${open ? `The open item is ${open.name} (${open.stage}, ${formatUsd(open.amountUsd)}). Next step on our side: ${open.nextStep}` : account.notes}`,
        "",
        "Would a short call this week help?",
        "",
        `— ${account.owner}`,
      ].join("\n");
      return {
        result: { draft, sent: false },
        call: { name, input, outputSummary: `Draft for ${account.name} (not sent)` },
      };
    }
    default: {
      const result = { error: `Unknown tool ${name}` };
      return { result, call: { name, input, outputSummary: result.error } };
    }
  }
}
